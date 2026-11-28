/**
 * Shop page copy, taken verbatim from the Shop PDF reference (02 Shop.pdf).
 *
 * Values in [SQUARE BRACKETS] are unconfirmed placeholders from the design.
 */

import { images, illustrations, type StaticImage } from "@/lib/content/images"
import { PRICE_PLACEHOLDER } from "@/lib/format"

/** Reserved `?category=` value for the static "Coming soon" filter (not a DB category). */
export const COMING_SOON_FILTER = "coming-soon"

export type ShopSort = "featured" | "newest" | "price-asc" | "price-desc"

export const shopContent = {
  breadcrumb: [{ label: "Home", href: "/" }, { label: "Shop" }],

  title: {
    eyebrow: "The launch collection",
    title: "Shop all",
    accent: "candles",
    description:
      "Hand-poured pillar candles made from raw Western Ghats beeswax, cold-pressed coconut oil and a 100% natural cotton wick. No fragrance, no additives.",
  },

  banner: {
    image: images.general.hivesMeadow,
    title: "Own your atmosphere",
    subtitle: "Five sizes · two diameters · three heights",
  },

  filters: {
    allLabel: "All",
    comingSoonLabel: "Coming soon",
    /*
     * Category chips shown in the design. Real chips come from active Category
     * records; these labels are only shown (disabled) while the database has
     * no categories, so the design's filter row stays visible.
     */
    designCategoryLabels: ["2-inch pillars", "2.5-inch pillars", "Gift sets"],
  },

  sort: {
    label: "Sort",
    options: [
      { value: "featured", label: "Featured" },
      { value: "newest", label: "Newest" },
      { value: "price-asc", label: "Price: low to high" },
      { value: "price-desc", label: "Price: high to low" },
    ] satisfies { value: ShopSort; label: string }[],
  },

  /*
   * DESIGN PLACEHOLDERS — the six product cards drawn in the Shop PDF.
   * Shown (unlinked, quick-add disabled) only while the catalogue has no ACTIVE
   * products; they are not products and are never counted, filtered or sorted.
   */
  placeholderProducts: [
    { name: "Pillar · 2 × 3 in", subtitle: "Ø 2 in · H 3 in · Approx. [X] hrs burn", price: PRICE_PLACEHOLDER, badge: "Bestseller", image: images.products.pillar2x3GreenTube },
    { name: "Pillar · 2 × 4 in", subtitle: "Ø 2 in · H 4 in · Approx. [X] hrs burn", price: PRICE_PLACEHOLDER, badge: null, image: images.products.pillarLitLivingRoom },
    { name: "Pillar · 2 × 6 in", subtitle: "Ø 2 in · H 6 in · Approx. [X] hrs burn", price: PRICE_PLACEHOLDER, badge: "Tall", image: images.products.teaLightsInTins },
    { name: "Pillar · 2 × 3 in", subtitle: "Ø 2 in · H 3 in · Approx. [X] hrs burn", price: PRICE_PLACEHOLDER, badge: "Bestseller", image: images.products.tapersBrassHolders },
    { name: "Pillar · 2.5 × 6 in", subtitle: "Ø 2.5 in · H 6 in · Approx. [X] hrs burn", price: PRICE_PLACEHOLDER, badge: "Statement", image: images.products.pillarsLivingRoom },
    { name: "The Gift Tube", subtitle: "Any pillar in a forest-green gift tube", price: PRICE_PLACEHOLDER, badge: "Gifting", image: images.products.giftTubeCreamRibbon },
  ] satisfies { name: string; subtitle: string; price: string; badge: string | null; image: StaticImage }[],

  /* Static "Coming soon" tiles. "Notify me" is disabled until sign-ups exist. */
  comingSoon: {
    eyebrow: "COMING SOON",
    cta: "Notify me",
    illustration: illustrations.hillsComingSoonCard,
    items: [
      { title: "3 × 3 and 3 × 6 pillars", body: "Wider pillars from the same raw Western Ghats beeswax." },
      { title: "Jar candles", body: "Our beeswax, poured into reusable jars." },
      { title: "Multi-wick candles", body: "A larger, fuller glow for bigger rooms." },
    ],
  },

  emptyState: {
    title: "Nothing here yet.",
    body: "There are no candles in this collection right now.",
    cta: "View all candles",
  },

  sizeGuide: {
    eyebrow: "Size guide",
    title: "Find",
    accent: "your size",
    description: [
      "Our launch candles come in two diameters and three heights.",
      "Every size is written as diameter × height, in inches.",
    ],
    columns: ["Size", "Diameter", "Height"],
    /* Dimensions as printed in the design's size table (inches). */
    sizes: [
      { diameter: 2, height: 3 },
      { diameter: 2, height: 4 },
      { diameter: 2, height: 6 },
      { diameter: 2.5, height: 3 },
      { diameter: 2.5, height: 6 },
    ],
    scaleNote: "Shown to scale",
  },

  promiseBand: [
    { icon: "hexagon", label: "Raw Western Ghats beeswax" },
    { icon: "droplet", label: "Cold-pressed coconut oil" },
    { icon: "sprout", label: "100% natural cotton wick" },
    { icon: "ban", label: "No fragrance, no additives" },
  ] as const,
}
