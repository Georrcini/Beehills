/**
 * DEVELOPMENT-ONLY DESIGN PREVIEW FIXTURE — NOT PRODUCT DATA.
 *
 * Sample data that reproduces the Product PDF (03 Product — Pillar Candle) so
 * the product detail layout and its interactions can be reviewed while the
 * catalogue is empty. It is:
 *   - never written to any database,
 *   - only imported (dynamically) by app/(site)/dev/product-preview, which
 *     returns 404 unless NODE_ENV is "development",
 *   - never used by the real /shop/[slug] queries.
 *
 * IDs are prefixed "preview-" and the cart is not called in preview mode.
 */
import type { ProductDetailViewProps } from "@/components/product/product-detail-view"
import { images } from "@/lib/content/images"
import { PRICE_PLACEHOLDER } from "@/lib/format"

/** Scenarios selectable with ?scenario=… on the preview page. */
export type PreviewScenario = "design" | "stock-issues" | "no-images" | "non-candle"

export const previewScenarios: PreviewScenario[] = ["design", "stock-issues", "no-images", "non-candle"]

const variants = [
  { id: "preview-2x3", name: "2 × 3", price: 0 },
  { id: "preview-2x4", name: "2 × 4", price: 0 },
  { id: "preview-2x6", name: "2 × 6", price: 0 },
  { id: "preview-25x3", name: "2.5 × 3", price: 0 },
  { id: "preview-25x6", name: "2.5 × 6", price: 0 },
]

const galleryImages = [
  images.products.pillar2x3GreenTube,
  images.products.pillar2x6TallLit,
  images.products.giftTubeHoneycombTop,
  images.products.pillar25x3HoneycombPlate,
].map((image, index) => ({ id: `preview-image-${index + 1}`, src: image.src, alt: image.alt, variantId: null }))

export function buildProductPreview(scenario: PreviewScenario): ProductDetailViewProps {
  if (process.env.NODE_ENV !== "development") {
    throw new Error("The product design preview is only available in development.")
  }

  // Sample stock: 2 × 6 is limited to 3 units to exercise the quantity cap.
  const availability: ProductDetailViewProps["availability"] =
    scenario === "stock-issues"
      ? {
          "preview-2x3": 12,
          "preview-2x4": 8,
          "preview-2x6": 3,
          "preview-25x3": 0, // out of stock
          "preview-25x6": null, // no InventoryBalance record
        }
      : { "preview-2x3": 12, "preview-2x4": 8, "preview-2x6": 3, "preview-25x3": 6, "preview-25x6": 10 }

  return {
    preview: true,
    product: {
      id: "preview-product",
      slug: "preview-pillar-candle",
      name: "Pillar Candle",
      description:
        "Hand-poured from raw Western Ghats beeswax and cold-pressed coconut oil around a 100% natural cotton wick, then hot-dipped by hand for a natural shine. No fragrance, no additives.",
      kind: scenario === "non-candle" ? "other" : "candle",
      categorySlugs: [],
      images: scenario === "no-images" ? [] : galleryImages,
      variants,
    },
    availability,
    reviews: [],
    reviewSummary: { average: null, count: 0 },
    related: [
      { id: "preview-related-1", name: "Pillar · 2 × 4 in", subtitle: "Ø 2 in · H 4 in", priceLabel: PRICE_PLACEHOLDER, image: images.products.pillarGreenTubeLinen },
      { id: "preview-related-2", name: "Pillar · 2 × 6 in", subtitle: "Ø 2 in · H 6 in", priceLabel: PRICE_PLACEHOLDER, badge: "Tall", image: images.products.pillar2x6TallLit },
      { id: "preview-related-3", name: "Pillar · 2.5 × 6 in", subtitle: "Ø 2.5 in · H 6 in", priceLabel: PRICE_PLACEHOLDER, badge: "Statement", image: images.products.pillar25x3HoneycombPlate },
      { id: "preview-related-4", name: "The Gift Tube", subtitle: "Any pillar, gift-wrapped", priceLabel: PRICE_PLACEHOLDER, badge: "Gifting", image: images.products.giftTubeHoneycombTop },
    ],
  }
}
