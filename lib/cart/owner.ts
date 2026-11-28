/**
 * Who owns the cart for the current request.
 *
 *   Signed-in customer → their user id (Auth.js session, unchanged auth API).
 *   Guest              → a random 32-byte token kept in an HTTP-only cookie;
 *                        only its SHA-256 hash is stored (Cart.guestTokenHash),
 *                        matching how verification tokens are stored.
 *
 * At sign-in the guest cart is merged into the account (lib/cart/cart-merge.ts,
 * mergeGuestCart server action); afterwards the guest cookie is cleared.
 */
import { randomBytes } from "node:crypto"
import { cookies } from "next/headers"
import { connection } from "next/server"

import { auth } from "@/auth"
import { cartConfig } from "@/lib/cart/config"
import type { CartOwner } from "@/lib/cart/cart-core"
import { hashGuestToken, isGuestToken } from "@/lib/cart/guest-token"

export { hashGuestToken }

export type ResolvedCartOwner = {
  owner: CartOwner
  /** Raw guest token to (re)write to the cookie after a successful change. */
  guestToken: string | null
}

export async function resolveCartOwner(): Promise<ResolvedCartOwner> {
  const session = await auth()
  if (session?.user?.id) {
    return { owner: { kind: "user", userId: session.user.id }, guestToken: null }
  }

  const existing = (await cookies()).get(cartConfig.guestCookieName)?.value
  const token = isGuestToken(existing) ? existing : randomBytes(32).toString("base64url")
  return { owner: { kind: "guest", tokenHash: hashGuestToken(token) }, guestToken: token }
}

/**
 * Read-only variant for rendering the cart and header count: never creates a
 * guest token. Returns null when there is no session and no valid guest cookie.
 */
export async function readCartOwner(): Promise<CartOwner | null> {
  return (await readCartSession()).owner
}

/**
 * Like readCartOwner, plus whether a guest cart still waits to be merged: a
 * signed-in session AND a guest cookie in the same request (an interrupted
 * login, a sign-in from another tab, or a failed earlier merge). The header
 * then mounts the recovery component (components/cart/guest-cart-merge.tsx).
 */
export async function readCartSession(): Promise<{ owner: CartOwner | null; mergePending: boolean }> {
  // The cart is per request. Waiting for the connection first keeps Auth.js's
  // use of crypto.getRandomValues() out of prerendering (Cache Components).
  await connection()
  const cookieStore = await cookies()
  const session = await auth()
  const token = cookieStore.get(cartConfig.guestCookieName)?.value

  if (session?.user?.id) {
    return { owner: { kind: "user", userId: session.user.id }, mergePending: token !== undefined }
  }
  return { owner: isGuestToken(token) ? { kind: "guest", tokenHash: hashGuestToken(token) } : null, mergePending: false }
}

/** Raw guest cookie value (Server Functions only — passed straight to the merge, never returned). */
export async function readGuestCookie(): Promise<string | undefined> {
  return (await cookies()).get(cartConfig.guestCookieName)?.value
}

/** Deletes the guest cart cookie with the attributes it was set with. */
export async function clearGuestToken() {
  ;(await cookies()).delete({
    name: cartConfig.guestCookieName,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  })
}

/** Writes (or refreshes, for a rolling lifetime) the guest cart cookie. */
export async function persistGuestToken(token: string) {
  ;(await cookies()).set(cartConfig.guestCookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: cartConfig.guestCartDays * 24 * 60 * 60,
  })
}
