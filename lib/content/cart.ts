/**
 * Cart page copy, taken from the Cart PDF reference (07 Cart.pdf).
 *
 * Values in [SQUARE BRACKETS] are unconfirmed design placeholders. Not built
 * (approved for Stage 5): the gift-note card (no database field), coupon
 * redemption and checkout — both shown disabled as "Coming soon".
 */
import { siteContent } from "@/lib/content/site-content"

export const cartContent = {
  breadcrumb: [{ label: "Home", href: "/" }, { label: "Cart" }],
  title: "Your cart",
  continueShopping: { label: "← Continue shopping", href: "/shop" },
  remove: "Remove",

  line: {
    unavailable: "No longer available",
    outOfStock: "Currently out of stock",
    limited: (limit: number) => `Only ${limit} available`,
    imagePlaceholder: (title: string) => `${title} — photo coming soon`,
  },

  messages: {
    not_found: "This item is no longer in your cart.",
    unavailable: "This item is no longer available. You can remove it from your cart.",
    out_of_stock: "This size is currently out of stock. You can remove it from your cart.",
    limit: (limit: number) => `Only ${limit} available — the quantity was not changed.`,
    invalid: "Please choose a quantity between 1 and 10.",
    error: "Something went wrong and your cart was not changed. Please try again.",
    previewUpdate: "Design preview — the quantity is not saved.",
    previewRemove: "Design preview — nothing was removed.",
  },

  summary: {
    title: "Order summary",
    subtotal: (count: number) => `Subtotal (${count} ${count === 1 ? "item" : "items"})`,
    shipping: "Shipping",
    shippingValue: "Calculated at checkout",
    discountPlaceholder: "Discount code",
    discountComingSoon: "Discount code · Coming soon",
    apply: "Apply",
    total: "Total",
    totalPlaceholder: "[₹ TOTAL]",
    taxNote: "Inclusive of all taxes",
    checkout: "Checkout securely",
    checkoutLabel: "Checkout securely",
    assurances: [
      "Raw Western Ghats beeswax, coconut oil, cotton wick",
      "Fully handcrafted, packed by hand",
      "Ships across India in [X–Y] working days",
    ],
  },

  empty: {
    title: "Your cart is empty.",
    body: "Browse the shop to find your candles.",
    cta: { label: "Continue shopping", href: "/shop" },
  },

  suggestions: { title: "Complete the", accent: "glow" },

  /**
   * Shown once on /cart after signing in when guest-cart items were adjusted
   * or are unavailable (approved Stage 6 copy, D4). The query value only
   * selects this fixed message.
   */
  mergeNotice: {
    param: "merge",
    value: "updated",
    href: "/cart?merge=updated",
    text: "Some items from your earlier visit were updated to match what's available.",
  },

  /** Header badge, read by screen readers after "Cart". */
  countLabel: (count: number) => `${count} ${count === 1 ? "item" : "items"}`,

  comingSoon: siteContent.comingSoon,
}
