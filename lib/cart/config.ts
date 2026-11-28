/**
 * Cart settings — the single source for limits used by the client (quantity
 * stepper) and the server (addToCart validation).
 */
export const cartConfig = {
  /** Approved maximum units of one variant in a cart line. Stock can lower it. */
  maxLineQuantity: 10,
  /** Approved guest-cart lifetime; also the guest cookie's max age. */
  guestCartDays: 30,
  /** HTTP-only cookie holding the raw guest token (only its SHA-256 hash is stored). */
  guestCookieName: "bh_cart",
} as const
