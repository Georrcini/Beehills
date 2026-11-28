/**
 * DEVELOPMENT-ONLY DESIGN PREVIEW FIXTURE — NOT CART DATA.
 *
 * Sample lines that reproduce the Cart PDF (07 Cart) so the cart layout and
 * its states can be reviewed while the catalogue is empty. It is:
 *   - never written to any database,
 *   - only imported (dynamically) by app/(site)/dev/cart-preview, which
 *     returns 404 unless NODE_ENV is "development",
 *   - built with the same buildCartView() rules as the real cart.
 *
 * IDs are prefixed "preview-" and the row controls send no requests in
 * preview mode.
 */
import type { CartViewProps } from "@/components/cart/cart-view"
import { buildCartView, type CartLineSource } from "@/lib/cart/cart-view"
import { cartConfig } from "@/lib/cart/config"
import { images } from "@/lib/content/images"
import { PRICE_PLACEHOLDER } from "@/lib/format"

export type CartPreviewScenario = "design" | "empty" | "stock-issues"

export const cartPreviewScenarios: CartPreviewScenario[] = ["design", "empty", "stock-issues"]

const line = (
  id: string,
  productName: string,
  variantName: string,
  quantity: number,
  available: number | null,
  image: { src: string; alt: string } | null,
  options: { isCandle?: boolean; variantActive?: boolean; productActive?: boolean } = {}
): CartLineSource => ({
  id: `preview-line-${id}`,
  quantity,
  variant: {
    id: `preview-variant-${id}`,
    name: variantName,
    price: 0,
    active: options.variantActive ?? true,
    available,
  },
  product: {
    name: productName,
    slug: `preview-${id}`,
    active: options.productActive ?? true,
    isCandle: options.isCandle ?? true,
    image: image ? { src: image.src, alt: image.alt } : null,
  },
})

const { products } = images

const suggestions: CartViewProps["suggestions"] = [
  { id: "preview-s1", name: "Pillar · 2 × 4 in", image: products.pillarGreenTubeLinen },
  { id: "preview-s2", name: "Pillar · 2.5 × 6 in", image: products.pillarsLivingRoom },
  { id: "preview-s3", name: "The Duo gift set", image: products.giftTubeCreamRibbon },
  { id: "preview-s4", name: "The Collection", image: products.tapersBrassHolders },
].map(({ image, ...card }) => ({ ...card, image: { src: image.src, alt: image.alt }, priceLabel: PRICE_PLACEHOLDER }))

export function buildCartPreview(scenario: CartPreviewScenario): Omit<CartViewProps, "preview"> {
  if (process.env.NODE_ENV !== "development") {
    throw new Error("The cart design preview is only available in development.")
  }

  const sources: CartLineSource[] =
    scenario === "empty"
      ? []
      : scenario === "stock-issues"
        ? [
            line("ok", "Pillar Candle", "2 × 3", 2, 12, products.pillar2x3GreenTube),
            // Stored 5 but only 3 available → "Only 3 available", stepper capped.
            line("limited", "Pillar Candle", "2 × 6", 5, 3, products.pillar2x6TallLit),
            // Size no longer sold.
            line("inactive", "Pillar Candle", "2.5 × 3", 1, 9, products.pillar25x3HoneycombPlate, { variantActive: false }),
            // No InventoryBalance record → unavailable.
            line("no-record", "Pillar Candle", "2.5 × 6", 1, null, null),
            // Record exists but nothing available (onHand − reserved = 0).
            line("sold-out", "The Gift Tube", "Pillar 2.5 × 3", 1, 0, products.giftTubeHoneycombTop, { isCandle: false }),
          ]
        : [
            line("2x3", "Pillar Candle", "2 × 3", 1, 12, products.pillar2x3GreenTube),
            line("2x6", "Pillar Candle", "2 × 6", 1, 3, products.pillar2x6TallLit),
            line("gift-tube", "The Gift Tube", "Pillar 2.5 × 3", 1, 6, products.giftTubeHoneycombTop, { isCandle: false }),
          ]

  return { cart: buildCartView(sources, cartConfig.maxLineQuantity), suggestions }
}
