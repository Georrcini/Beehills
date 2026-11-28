/**
 * 404 page copy, taken from the approved PDF reference
 * (13 404 — Page not found.pdf). Text is used exactly as designed.
 */
import { illustrations } from "@/lib/content/images"

export const notFoundContent = {
  metaTitle: "Page not found",
  code: { before: "4", middle: "0", after: "4" },
  title: "This path got lost",
  accent: "in the hills.",
  text: "The page you’re looking for has moved or doesn’t exist. Let’s get you back to the candles.",
  actions: {
    home: { label: "Back to home", href: "/" },
    shop: { label: "Shop candles  →", href: "/shop" },
    help: { label: "Get help", href: "/help" },
  },
  hills: illustrations.hills404,
}
