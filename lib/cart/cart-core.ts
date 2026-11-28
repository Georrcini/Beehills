/**
 * Add-to-cart business rules, independent of Next.js (no cookies, no session).
 *
 * The caller resolves the cart owner and passes a Prisma client. Everything
 * else happens in one interactive transaction:
 *
 *   1. The variant and its product must both be ACTIVE.
 *   2. The variant must have an InventoryBalance row (no row = unavailable).
 *      Available = onHandQuantity − reservedQuantity. Nothing is reserved or
 *      deducted here — stock is only read.
 *   3. The owner's ACTIVE cart is reused, or created (guest carts expire after
 *      the configured lifetime, rolled forward on every add; user carts have
 *      no expiry). An expired guest cart is marked ABANDONED and replaced.
 *   4. The line is upserted on the (cartId, variantId) unique key with an
 *      atomic increment, then checked against min(max line quantity, available
 *      stock). Over the limit → the transaction is rolled back, nothing changes.
 *
 * Two first-time requests for the same owner can race to create the cart; the
 * partial unique index (one ACTIVE cart per user / guest token) rejects the
 * second with P2002, and the whole transaction is retried once so it reuses
 * the cart that won.
 *
 * Runtime imports are deliberately avoided (type-only imports are erased) so
 * this module can be exercised directly by an isolated test harness.
 */
import type { Prisma, PrismaClient } from "@/app/generated/prisma/client"

export type CartOwner = { kind: "user"; userId: string } | { kind: "guest"; tokenHash: string }

export type AddToCartFailure =
  | { ok: false; code: "unavailable" }
  | { ok: false; code: "out_of_stock" }
  | { ok: false; code: "limit"; remaining: number; limit: number }

export type AddToCartOutcome = { ok: true; lineQuantity: number; cartId: string } | AddToCartFailure

type CartDb = Pick<PrismaClient, "$transaction">

type AddItemParams = {
  owner: CartOwner
  variantId: string
  quantity: number
  maxLineQuantity: number
  guestCartDays: number
  now?: Date
}

class LimitExceeded extends Error {
  readonly remaining: number
  readonly limit: number

  constructor(remaining: number, limit: number) {
    super("Cart line limit exceeded")
    this.remaining = remaining
    this.limit = limit
  }
}

const isUniqueViolation = (error: unknown) =>
  typeof error === "object" && error !== null && (error as { code?: unknown }).code === "P2002"

export async function addItemToCart(db: CartDb, params: AddItemParams): Promise<AddToCartOutcome> {
  try {
    return await runAddItem(db, params)
  } catch (error) {
    if (isUniqueViolation(error)) return runAddItem(db, params) // lost the cart-creation race
    throw error
  }
}

async function runAddItem(db: CartDb, params: AddItemParams): Promise<AddToCartOutcome> {
  const { owner, variantId, quantity, maxLineQuantity, guestCartDays } = params
  const now = params.now ?? new Date()

  try {
    return await db.$transaction(async (tx: Prisma.TransactionClient) => {
      const variant = await tx.productVariant.findUnique({
        where: { id: variantId },
        select: {
          id: true,
          status: true,
          product: { select: { status: true } },
          inventoryBalance: { select: { onHandQuantity: true, reservedQuantity: true } },
        },
      })

      if (!variant || variant.status !== "ACTIVE" || variant.product.status !== "ACTIVE") {
        return { ok: false, code: "unavailable" } as const
      }
      if (!variant.inventoryBalance) return { ok: false, code: "out_of_stock" } as const

      const available = variant.inventoryBalance.onHandQuantity - variant.inventoryBalance.reservedQuantity
      const limit = Math.min(maxLineQuantity, available)
      if (limit < 1) return { ok: false, code: "out_of_stock" } as const

      const ownerWhere =
        owner.kind === "user" ? { userId: owner.userId } : { guestTokenHash: owner.tokenHash }
      const guestExpiry =
        owner.kind === "guest" ? new Date(now.getTime() + guestCartDays * 24 * 60 * 60 * 1000) : null

      let cart = await tx.cart.findFirst({
        where: { ...ownerWhere, status: "ACTIVE" },
        select: { id: true, expiresAt: true },
      })

      // An expired guest cart is retired (its items lapse with it) so the
      // one-ACTIVE-cart-per-token rule allows a fresh cart for the same token.
      if (cart?.expiresAt && cart.expiresAt <= now) {
        await tx.cart.update({ where: { id: cart.id }, data: { status: "ABANDONED" }, select: { id: true } })
        cart = null
      }

      cart ??= await tx.cart.create({
        data: { ...ownerWhere, status: "ACTIVE", expiresAt: guestExpiry },
        select: { id: true, expiresAt: true },
      })

      const line = await tx.cartItem.upsert({
        where: { cartId_variantId: { cartId: cart.id, variantId } },
        create: { cartId: cart.id, variantId, quantity },
        update: { quantity: { increment: quantity } },
        select: { quantity: true },
      })

      if (line.quantity > limit) {
        throw new LimitExceeded(Math.max(0, limit - (line.quantity - quantity)), limit)
      }

      // Touch the cart (updatedAt) and roll the guest expiry forward.
      await tx.cart.update({
        where: { id: cart.id },
        data: owner.kind === "guest" ? { expiresAt: guestExpiry } : { updatedAt: now },
        select: { id: true },
      })

      return { ok: true, lineQuantity: line.quantity, cartId: cart.id } as const
    })
  } catch (error) {
    if (error instanceof LimitExceeded) {
      return { ok: false, code: "limit", remaining: error.remaining, limit: error.limit }
    }
    throw error
  }
}
