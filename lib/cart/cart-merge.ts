/**
 * Guest-cart merge at sign-in (Stage 6), independent of Next.js like
 * lib/cart/cart-core.ts: the caller passes the database, the verified user id
 * (from the Auth.js session, never from the browser) and the guest cookie.
 *
 * POLICY (approved D2/D3). For each guest line, with E = the user's quantity of
 * the same variant (0 if none), G = the guest quantity, A = onHand − reserved
 * and cap = min(10, A):
 *   - sellable (variant + product ACTIVE, InventoryBalance row, A > 0):
 *       new quantity = max(E, min(E + G, cap)) — the user's own quantity is
 *       never lowered; guest units are added only within the limits. If not
 *       all G units fit, the line counts as "adjusted".
 *   - unavailable (inactive variant/product, no InventoryBalance row) or out
 *     of stock (A ≤ 0): moved as-is (min(G, 10)) when the user has no line
 *     for it, otherwise the user's line is kept; it then shows the cart's
 *     existing "No longer available" / "Currently out of stock" state. Counts
 *     as "unavailable". Nothing is silently discarded.
 * Stock is only read — never reserved or deducted.
 *
 * CONCURRENCY (verified on PostgreSQL 18, read committed, through the
 * project's Prisma 7 + Neon adapter — documentation/stage6/concurrency-*.log):
 *   1. `SELECT … FOR UPDATE` on the guest cart claims it. A second merge of the
 *      same guest cart (double submit, header recovery, another tab) waits on
 *      the row lock and, once the first commits and has deleted the cart, gets
 *      no row → "nothing to merge". A plain read would not wait.
 *   2. The guest lines are then locked too (cart row → lines), so a concurrent
 *      guest add-to-cart either finishes first and is included, or waits and
 *      then finds its cart gone (no write). If it already held a line lock, the
 *      database reports a deadlock (40P01 → P2034) and aborts one side.
 *   3. User lines are written with an atomic upsert
 *      (INSERT … ON CONFLICT DO UPDATE SET quantity = quantity + G) in variant
 *      order, then corrected while still locked; the user cart is touched last
 *      — the same lock order as add-to-cart — so a simultaneous add on the
 *      account composes with the merge instead of being overwritten.
 *   4. Two first-time requests can race to create the user's ACTIVE cart; the
 *      partial unique index rejects the second (P2002).
 *   Only deadlocks / write conflicts (P2034, or P2010 from a raw FOR UPDATE
 *   with a 40P01/40001 cause) and P2002 (unique race on the user's cart) are
 *   retried — the whole transaction, at most MAX_MERGE_ATTEMPTS times. Any other error is rethrown. A failed transaction rolls back
 *   completely: the guest cart and its lines are untouched.
 *
 * The guest cart is deleted (lines cascade) only inside the committing
 * transaction (approved D5); an expired guest cart is marked ABANDONED, as
 * add-to-cart does, and nothing is merged from it.
 */
import type { Prisma, PrismaClient } from "@/app/generated/prisma/client"
import { hashGuestToken, isGuestToken } from "@/lib/cart/guest-token"

type CartDb = Pick<PrismaClient, "$transaction">

export const MAX_MERGE_ATTEMPTS = 3

export type MergeSummary = { lines: number; adjusted: number; unavailable: number }

export type MergeOutcome =
  | ({ status: "merged" } & MergeSummary)
  | { status: "nothing" } // no ACTIVE guest cart (never existed, or already merged)
  | { status: "expired" }
  | { status: "user_inactive" } // unknown, deleted or non-ACTIVE user: nothing changes

type MergeParams = {
  userId: string
  guestTokenHash: string
  maxLineQuantity: number
  now?: Date
}

type PrismaLikeError = {
  code?: unknown
  meta?: { driverAdapterError?: { cause?: { kind?: unknown; originalCode?: unknown } } }
}

/**
 * Retry only what is safe to retry: P2034 (deadlock / write conflict), P2002
 * (lost the race to create the user's cart), and a raw query (the FOR UPDATE
 * statements) failing with a deadlock / serialization failure — Prisma reports
 * that as P2010 with the adapter's TransactionWriteConflict (40P01 / 40001),
 * verified on PostgreSQL.
 */
const isRetryable = (error: unknown) => {
  if (typeof error !== "object" || error === null) return false
  const { code, meta } = error as PrismaLikeError
  if (code === "P2034" || code === "P2002") return true
  const cause = meta?.driverAdapterError?.cause
  return (
    code === "P2010" &&
    (cause?.kind === "TransactionWriteConflict" || cause?.originalCode === "40P01" || cause?.originalCode === "40001")
  )
}

export async function mergeGuestCartIntoUser(db: CartDb, params: MergeParams): Promise<MergeOutcome> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await runMerge(db, params)
    } catch (error) {
      if (attempt >= MAX_MERGE_ATTEMPTS || !isRetryable(error)) throw error
    }
  }
}

type LockedRow = { id: string; expiresAt: Date | null }

async function runMerge(db: CartDb, params: MergeParams): Promise<MergeOutcome> {
  const { userId, guestTokenHash, maxLineQuantity } = params
  const now = params.now ?? new Date()

  return db.$transaction(
    async (tx: Prisma.TransactionClient) => {
      const user = await tx.user.findUnique({ where: { id: userId }, select: { status: true } })
      if (!user || user.status !== "ACTIVE") return { status: "user_inactive" } as const

      // 1. Claim: lock the guest cart row (waits for any other merge of it).
      const [guestCart] = await tx.$queryRaw<LockedRow[]>`
        SELECT "id", "expiresAt" FROM "carts"
        WHERE "guestTokenHash" = ${guestTokenHash} AND "status" = 'ACTIVE'
        FOR UPDATE`
      if (!guestCart) return { status: "nothing" } as const

      if (guestCart.expiresAt && guestCart.expiresAt <= now) {
        await tx.cart.update({ where: { id: guestCart.id }, data: { status: "ABANDONED" }, select: { id: true } })
        return { status: "expired" } as const
      }

      // 2. Lock the guest lines (cart row → lines, see header).
      await tx.$queryRaw`SELECT "id" FROM "cart_items" WHERE "cartId" = ${guestCart.id} FOR UPDATE`

      const guestLines = await tx.cartItem.findMany({
        where: { cartId: guestCart.id },
        orderBy: { variantId: "asc" },
        select: {
          variantId: true,
          quantity: true,
          variant: {
            select: {
              status: true,
              product: { select: { status: true } },
              inventoryBalance: { select: { onHandQuantity: true, reservedQuantity: true } },
            },
          },
        },
      })

      if (guestLines.length === 0) {
        await tx.cart.delete({ where: { id: guestCart.id }, select: { id: true } })
        return { status: "merged", lines: 0, adjusted: 0, unavailable: 0 } as const
      }

      // 3. The user's ACTIVE cart (user carts have no expiry).
      const userCart =
        (await tx.cart.findFirst({ where: { userId, status: "ACTIVE" }, select: { id: true } })) ??
        (await tx.cart.create({ data: { userId, status: "ACTIVE", expiresAt: null }, select: { id: true } }))

      const summary: MergeSummary = { lines: guestLines.length, adjusted: 0, unavailable: 0 }

      for (const line of guestLines) {
        const { variant } = line
        const balance = variant.inventoryBalance
        const available = balance ? balance.onHandQuantity - balance.reservedQuantity : 0
        const sellable =
          variant.status === "ACTIVE" && variant.product.status === "ACTIVE" && balance !== null && available > 0
        const added = Math.min(line.quantity, maxLineQuantity)

        // Atomic add; the row stays locked until commit, so the correction
        // below works on the value this transaction produced.
        const merged = await tx.cartItem.upsert({
          where: { cartId_variantId: { cartId: userCart.id, variantId: line.variantId } },
          create: { cartId: userCart.id, variantId: line.variantId, quantity: added },
          update: { quantity: { increment: added } },
          select: { quantity: true },
        })
        const existing = merged.quantity - added

        let target: number
        if (sellable) {
          const cap = Math.min(maxLineQuantity, available)
          target = Math.max(existing, Math.min(existing + line.quantity, cap))
          if (target < existing + line.quantity) summary.adjusted++
        } else {
          target = existing > 0 ? existing : added
          summary.unavailable++
        }

        if (target !== merged.quantity) {
          await tx.cartItem.update({
            where: { cartId_variantId: { cartId: userCart.id, variantId: line.variantId } },
            data: { quantity: target },
            select: { quantity: true },
          })
        }
      }

      await tx.cart.update({ where: { id: userCart.id }, data: { updatedAt: now }, select: { id: true } })

      // 4. Only now, inside the committing transaction, remove the guest cart.
      await tx.cart.delete({ where: { id: guestCart.id }, select: { id: true } })

      return { status: "merged", ...summary } as const
    },
    { maxWait: 5000, timeout: 15000 }
  )
}

// ---------------------------------------------------------------------------
// Request flow around the merge (used by the mergeGuestCart server action).
// ---------------------------------------------------------------------------

export type MergeFlowStatus =
  | "no_session"
  | "no_cookie"
  | "invalid_cookie"
  | "nothing"
  | "expired"
  | "merged"
  | "user_inactive"
  | "failed"

export type MergeFlowResult = { status: MergeFlowStatus; notice: boolean }

type MergeFlowDeps = {
  db: CartDb
  /** From the verified Auth.js session only. */
  userId: string | null
  /** Raw guest cookie value, if any. */
  guestToken: string | undefined
  /** Deletes the guest cookie. Only called after a committed (or no-op) merge. */
  clearGuestCookie: () => void | Promise<void>
  maxLineQuantity: number
  now?: Date
  /** Error reporter; receives no token, hash or id. */
  onError?: (code: string) => void
}

/**
 * Decides when to merge and when to clear the cookie:
 *   - no session                → nothing happens (the guest cart stays the guest's);
 *   - no cookie                 → nothing to do;
 *   - malformed cookie          → cleared (it can never match a cart);
 *   - merged / nothing / expired → cookie cleared after the transaction committed;
 *   - user not ACTIVE           → nothing changes, cookie kept;
 *   - transaction failed        → rolled back, cookie kept so a later attempt can retry.
 * `notice` is true when any item was adjusted or is unavailable (approved D4).
 */
export async function completeGuestCartMerge(deps: MergeFlowDeps): Promise<MergeFlowResult> {
  if (!deps.userId) return { status: "no_session", notice: false }
  if (!deps.guestToken) return { status: "no_cookie", notice: false }
  if (!isGuestToken(deps.guestToken)) {
    await deps.clearGuestCookie()
    return { status: "invalid_cookie", notice: false }
  }

  let outcome: MergeOutcome
  try {
    outcome = await mergeGuestCartIntoUser(deps.db, {
      userId: deps.userId,
      guestTokenHash: hashGuestToken(deps.guestToken),
      maxLineQuantity: deps.maxLineQuantity,
      now: deps.now,
    })
  } catch (error) {
    const code = typeof error === "object" && error !== null ? (error as { code?: unknown }).code : undefined
    deps.onError?.(typeof code === "string" ? code : "unknown")
    return { status: "failed", notice: false }
  }

  if (outcome.status === "user_inactive") return { status: "user_inactive", notice: false }

  await deps.clearGuestCookie()
  const notice = outcome.status === "merged" && outcome.adjusted + outcome.unavailable > 0
  return { status: outcome.status, notice }
}
