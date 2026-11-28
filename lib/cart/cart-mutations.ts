/**
 * Update-quantity and remove rules for an existing cart line, independent of
 * Next.js (no cookies, no session) like lib/cart/cart-core.ts.
 *
 * Each call runs in one transaction and:
 *   - only touches a line in the owner's own ACTIVE, unexpired cart
 *     (another customer's line, or a line in an expired guest cart, is
 *     reported as not_found and nothing changes);
 *   - for updates, re-checks the variant and product are ACTIVE, an
 *     InventoryBalance row exists, and quantity ≤ min(max line quantity,
 *     onHand − reserved). Stock is only read — never reserved or deducted;
 *   - rolls a guest cart's expiry forward (user carts have no expiry).
 *
 * Removing never needs a stock check, so unavailable lines can always be
 * removed.
 */
import type { Prisma, PrismaClient } from "@/app/generated/prisma/client"
import type { CartOwner } from "@/lib/cart/cart-core"

type CartDb = Pick<PrismaClient, "$transaction">

type BaseParams = {
  owner: CartOwner
  itemId: string
  guestCartDays: number
  now?: Date
}

export type UpdateCartLineOutcome =
  | { ok: true; quantity: number }
  | { ok: false; code: "not_found" }
  | { ok: false; code: "unavailable" }
  | { ok: false; code: "out_of_stock" }
  | { ok: false; code: "limit"; limit: number }

export type RemoveCartLineOutcome = { ok: true } | { ok: false; code: "not_found" }

const ownerWhere = (owner: CartOwner) =>
  owner.kind === "user" ? { userId: owner.userId } : { guestTokenHash: owner.tokenHash }

/** The owner's ACTIVE cart id, or null when there is none or it has expired. */
async function findOpenCart(tx: Prisma.TransactionClient, owner: CartOwner, now: Date) {
  const cart = await tx.cart.findFirst({
    where: { ...ownerWhere(owner), status: "ACTIVE" },
    select: { id: true, expiresAt: true },
  })
  if (!cart || (cart.expiresAt && cart.expiresAt <= now)) return null
  return cart.id
}

async function touchCart(
  tx: Prisma.TransactionClient,
  cartId: string,
  owner: CartOwner,
  guestCartDays: number,
  now: Date
) {
  await tx.cart.update({
    where: { id: cartId },
    data:
      owner.kind === "guest"
        ? { expiresAt: new Date(now.getTime() + guestCartDays * 24 * 60 * 60 * 1000) }
        : { updatedAt: now },
    select: { id: true },
  })
}

export async function updateCartLine(
  db: CartDb,
  params: BaseParams & { quantity: number; maxLineQuantity: number }
): Promise<UpdateCartLineOutcome> {
  const { owner, itemId, quantity, maxLineQuantity, guestCartDays } = params
  const now = params.now ?? new Date()

  return db.$transaction(async (tx: Prisma.TransactionClient): Promise<UpdateCartLineOutcome> => {
    const cartId = await findOpenCart(tx, owner, now)
    if (!cartId) return { ok: false, code: "not_found" }

    const item = await tx.cartItem.findFirst({
      where: { id: itemId, cartId },
      select: {
        id: true,
        variant: {
          select: {
            status: true,
            product: { select: { status: true } },
            inventoryBalance: { select: { onHandQuantity: true, reservedQuantity: true } },
          },
        },
      },
    })
    if (!item) return { ok: false, code: "not_found" }

    const { variant } = item
    if (variant.status !== "ACTIVE" || variant.product.status !== "ACTIVE" || !variant.inventoryBalance) {
      return { ok: false, code: "unavailable" }
    }

    const available = variant.inventoryBalance.onHandQuantity - variant.inventoryBalance.reservedQuantity
    const limit = Math.min(maxLineQuantity, available)
    if (limit < 1) return { ok: false, code: "out_of_stock" }
    if (quantity > limit) return { ok: false, code: "limit", limit }

    const updated = await tx.cartItem.update({
      where: { id: item.id },
      data: { quantity },
      select: { quantity: true },
    })
    await touchCart(tx, cartId, owner, guestCartDays, now)
    return { ok: true, quantity: updated.quantity }
  })
}

export async function removeCartLine(db: CartDb, params: BaseParams): Promise<RemoveCartLineOutcome> {
  const { owner, itemId, guestCartDays } = params
  const now = params.now ?? new Date()

  return db.$transaction(async (tx: Prisma.TransactionClient): Promise<RemoveCartLineOutcome> => {
    const cartId = await findOpenCart(tx, owner, now)
    if (!cartId) return { ok: false, code: "not_found" }

    const { count } = await tx.cartItem.deleteMany({ where: { id: itemId, cartId } })
    if (count === 0) return { ok: false, code: "not_found" }

    await touchCart(tx, cartId, owner, guestCartDays, now)
    return { ok: true }
  })
}
