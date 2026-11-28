/**
 * Read-only cart queries for the cart page and header count.
 *
 * The cart belongs to the current session or guest cookie, so these reads are
 * per-request (not cached) and must render inside <Suspense>. They never
 * write: an expired guest cart simply reads as empty (the next add retires it)
 * and no guest token is created by viewing a page. Query and mapping live in
 * lib/cart/cart-read.ts; the header badge uses the same read as the page
 * heading, so the two counts always match.
 */
import { readCart, type CartPageData } from "@/lib/cart/cart-read"
import { cartConfig } from "@/lib/cart/config"
import { readCartOwner, readCartSession } from "@/lib/cart/owner"
import { prisma } from "@/lib/prisma"

export type { CartPageData }

export async function getCart(): Promise<CartPageData> {
  return readCart(prisma, await readCartOwner(), cartConfig.maxLineQuantity)
}

/**
 * Header badge data: total available units (unavailable lines excluded) — the
 * same read as the cart page heading — plus whether a
 * guest cart is waiting to be merged into the signed-in account (Stage 6).
 */
export async function getHeaderCart(): Promise<{ count: number; mergePending: boolean }> {
  const { owner, mergePending } = await readCartSession()
  const cart = await readCart(prisma, owner, cartConfig.maxLineQuantity)
  return { count: cart.itemCount, mergePending }
}
