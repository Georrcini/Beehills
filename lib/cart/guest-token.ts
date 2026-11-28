/**
 * Guest cart token helpers, free of Next.js imports so the cart rules can be
 * tested in isolation. The raw token lives only in the HTTP-only cookie; the
 * database stores its SHA-256 hash (Cart.guestTokenHash).
 */
import { createHash } from "node:crypto"

/** base64url of 32 random bytes. */
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/

export const isGuestToken = (value: string | undefined | null): value is string =>
  typeof value === "string" && TOKEN_PATTERN.test(value)

export const hashGuestToken = (token: string) => createHash("sha256").update(token).digest("hex")
