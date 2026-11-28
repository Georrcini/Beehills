"use server"

import { refresh } from "next/cache"

import { auth } from "@/auth"
import { addItemToCart, type AddToCartFailure } from "@/lib/cart/cart-core"
import { completeGuestCartMerge } from "@/lib/cart/cart-merge"
import { removeCartLine, updateCartLine, type UpdateCartLineOutcome } from "@/lib/cart/cart-mutations"
import { cartConfig } from "@/lib/cart/config"
import { clearGuestToken, persistGuestToken, readGuestCookie, resolveCartOwner } from "@/lib/cart/owner"
import { prisma } from "@/lib/prisma"
import { addToCartSchema, removeCartItemSchema, updateCartItemSchema } from "@/schemas/cart.schema"

export type AddToCartResult =
  | { ok: true; lineQuantity: number }
  | AddToCartFailure
  | { ok: false; code: "invalid" | "error" }

export type UpdateCartItemResult = UpdateCartLineOutcome | { ok: false; code: "invalid" | "error" }

export type RemoveCartItemResult = { ok: true } | { ok: false; code: "not_found" | "invalid" | "error" }

/** Only what the browser needs: no ids, tokens or hashes. */
export type MergeGuestCartResult = { ok: boolean; notice: boolean }

/**
 * Adds a variant to the current customer's cart (signed-in or guest).
 * Input is untrusted: it is re-validated here and every availability and
 * stock rule is enforced on the server (see lib/cart/cart-core.ts).
 */
export async function addToCart(input: unknown): Promise<AddToCartResult> {
  const parsed = addToCartSchema.safeParse(input)
  if (!parsed.success) return { ok: false, code: "invalid" }

  try {
    const { owner, guestToken } = await resolveCartOwner()
    const outcome = await addItemToCart(prisma, {
      owner,
      variantId: parsed.data.variantId,
      quantity: parsed.data.quantity,
      maxLineQuantity: cartConfig.maxLineQuantity,
      guestCartDays: cartConfig.guestCartDays,
    })

    if (!outcome.ok) return outcome
    if (guestToken) await persistGuestToken(guestToken)
    refresh() // header cart count
    return { ok: true, lineQuantity: outcome.lineQuantity }
  } catch (error) {
    console.error("addToCart failed:", error instanceof Error ? error.message : error)
    return { ok: false, code: "error" }
  }
}

/**
 * Sets the quantity of one line in the current customer's cart. Ownership,
 * availability and stock (≤ min(10, onHand − reserved)) are checked on the
 * server; see lib/cart/cart-mutations.ts.
 */
export async function updateCartItem(input: unknown): Promise<UpdateCartItemResult> {
  const parsed = updateCartItemSchema.safeParse(input)
  if (!parsed.success) return { ok: false, code: "invalid" }

  try {
    const { owner, guestToken } = await resolveCartOwner()
    const outcome = await updateCartLine(prisma, {
      owner,
      itemId: parsed.data.itemId,
      quantity: parsed.data.quantity,
      maxLineQuantity: cartConfig.maxLineQuantity,
      guestCartDays: cartConfig.guestCartDays,
    })

    if (outcome.ok && guestToken) await persistGuestToken(guestToken)
    // Refresh on failure too: the page then shows the line's current state.
    refresh()
    return outcome
  } catch (error) {
    console.error("updateCartItem failed:", error instanceof Error ? error.message : error)
    return { ok: false, code: "error" }
  }
}

/** Removes one line from the current customer's cart (ownership checked on the server). */
export async function removeCartItem(input: unknown): Promise<RemoveCartItemResult> {
  const parsed = removeCartItemSchema.safeParse(input)
  if (!parsed.success) return { ok: false, code: "invalid" }

  try {
    const { owner, guestToken } = await resolveCartOwner()
    const outcome = await removeCartLine(prisma, {
      owner,
      itemId: parsed.data.itemId,
      guestCartDays: cartConfig.guestCartDays,
    })

    if (outcome.ok && guestToken) await persistGuestToken(guestToken)
    refresh()
    return outcome
  } catch (error) {
    console.error("removeCartItem failed:", error instanceof Error ? error.message : error)
    return { ok: false, code: "error" }
  }
}

/**
 * Merges this browser's guest cart into the signed-in customer's cart
 * (Stage 6). Called by the login form right after a successful sign-in — as a
 * second request, so the new session cookie is sent and verified here — and by
 * the header recovery component when a session and a guest cookie coexist.
 *
 * Takes no input: the user comes from the verified Auth.js session and the
 * guest cart from the HTTP-only cookie. Safe to call repeatedly or in
 * parallel (see lib/cart/cart-merge.ts). The guest cookie is cleared only after
 * the merge transaction has committed (or there was nothing left to merge).
 */
export async function mergeGuestCart(): Promise<MergeGuestCartResult> {
  try {
    const session = await auth()
    const result = await completeGuestCartMerge({
      db: prisma,
      userId: session?.user?.id ?? null,
      guestToken: await readGuestCookie(),
      clearGuestCookie: clearGuestToken,
      maxLineQuantity: cartConfig.maxLineQuantity,
      onError: (code) => console.error("mergeGuestCart failed:", code),
    })

    const ok = result.status !== "failed" && result.status !== "user_inactive" && result.status !== "no_session"
    if (result.status === "merged") refresh() // header count + cart page
    return { ok, notice: result.notice }
  } catch (error) {
    console.error("mergeGuestCart failed:", error instanceof Error ? error.name : "unknown")
    return { ok: false, notice: false }
  }
}
