/**
 * Product detail copy, taken from the Product PDF reference
 * (03 Product — Pillar Candle.pdf).
 *
 * Values in [SQUARE BRACKETS] are unconfirmed placeholders. Policy and care
 * text is never invented: sections without copy in the design show
 * TO_BE_CONFIRMED.
 *
 * APPLICABILITY. Candle-specific content (ingredients, hot-dip finish, burn
 * care, size guide) is shown only for candle products. A product counts as a
 * candle when it belongs to one of `candleCategorySlugs` — the schema has no
 * product-type field, so categories decide. The list is empty until BeeHills
 * creates its categories; until then every product renders the universal
 * sections only.
 */
import { images } from "@/lib/content/images"
import { siteContent } from "@/lib/content/site-content"

const TO_BE_CONFIRMED = "[To be confirmed by BeeHills.]"

export type ProductKind = "candle" | "other"

export const productContent = {
  /** Category slugs whose products are candles. Fill in once categories exist. */
  candleCategorySlugs: [] as string[],

  breadcrumbShop: { label: "Shop", href: "/shop" },

  /* Candle-only: brand origin badge above the name. */
  originBadge: "Handcrafted in the Western Ghats",

  rating: {
    noReviews: "No reviews yet",
    /** e.g. "4.8 · 12 reviews" */
    summary: (average: number, count: number) =>
      `${average.toFixed(1)} · ${count} ${count === 1 ? "review" : "reviews"}`,
  },

  priceNote: "Inclusive of all taxes",

  variants: {
    candleLabel: { lead: "Size", detail: "diameter × height (in)" },
    otherLabel: { lead: "Option", detail: null },
    sizeGuideLink: "Size guide",
    unavailableSuffix: "unavailable",
  },

  purchase: {
    addToCart: "Add to cart",
    adding: "Adding…",
    buyNow: "Buy it now",
    soldOut: "Currently unavailable",
    messages: {
      added: (lineQuantity: number) =>
        `Added to cart. You now have ${lineQuantity} of this size in your cart.`,
      unavailable: "This product option is no longer available.",
      out_of_stock: "This size is currently out of stock.",
      limit: (remaining: number, limit: number) =>
        remaining > 0
          ? `Only ${remaining} more can be added — the limit for this size is ${limit}.`
          : `You already have the maximum of ${limit} for this size in your cart.`,
      invalid: "Please choose a size and a quantity of at least 1.",
      error: "Something went wrong and nothing was added. Please try again.",
      preview: "Design preview — nothing was added to a cart.",
    },
  },

  /*
   * Delivery lines. `candleOnly` lines describe candle packaging; the others
   * apply to every product. Unknown values stay as design placeholders.
   */
  delivery: [
    { icon: "truck", text: "Ships across India in [X–Y] working days", candleOnly: false },
    { icon: "package", text: "Packed by hand in a forest-green gift tube", candleOnly: true },
    { icon: "returns", text: "[Returns policy — to confirm]", candleOnly: false },
  ] as const,

  /* Candle-only: composition card. */
  whatsInside: {
    title: "What’s inside",
    rows: [
      { label: "Raw beeswax", value: "Sourced only from the Western Ghats" },
      { label: "Coconut oil", value: "Natural, cold-pressed" },
      { label: "Wick", value: "100% natural cotton" },
    ],
  },

  details: [
    {
      id: "how-its-made",
      title: "How it’s made",
      body: "The raw beeswax is melted and filtered several times through cotton cloth, blended with cold-pressed coconut oil and poured by hand. Each finished candle is hot-dipped in molten wax for a natural shine — no machine polishing.",
      candleOnly: true,
    },
    { id: "burn-care", title: "Burn & care", body: TO_BE_CONFIRMED, candleOnly: true },
    { id: "shipping-returns", title: "Shipping & returns", body: TO_BE_CONFIRMED, candleOnly: false },
  ],

  /* Candle-only: green ingredients panel. */
  ingredients: {
    title: "Three ingredients.",
    accent: "Nothing else.",
    image: images.general.honeycombCloseup,
    insideLabel: "WHAT’S INSIDE",
    inside: ["Raw Western Ghats beeswax", "Cold-pressed coconut oil", "100% natural cotton wick"],
    neverLabel: "WHAT WE NEVER ADD",
    never: ["No fragrance", "No additives", "No machine polishing"],
  },

  /* Candle-only: hot-dip finish story. */
  handFinish: {
    eyebrow: "The finish",
    title: "Finished by hand,",
    accent: "not by machine.",
    body: [
      "Using the hot method, each fully formed candle is dipped",
      "into molten wax to create its natural shine. No machine is",
      "used to polish it.",
    ],
    cta: { label: "See our process  →", href: "/process" },
    image: images.general.hotDipCopperPot,
  },

  reviews: {
    title: "Reviews",
    noReviews: "No reviews yet",
    /** e.g. "4.8 average · 12 reviews" */
    summary: (average: number, count: number) =>
      `${average.toFixed(1)} average · ${count} ${count === 1 ? "review" : "reviews"}`,
    writeReview: "Write a review",
    /*
     * Empty state. As approved: the design's "Connected to the Shopify reviews
     * app" line is replaced with "Customer reviews", and "Verified" is dropped
     * from the first line (no purchase-verification claim).
     */
    emptyTitle: "Reviews appear here after launch",
    emptyBody: "Customer reviews",
    verifiedPurchase: "Verified purchase",
    anonymousName: "BeeHills customer",
  },

  related: {
    title: "You may also like",
  },

  comingSoon: siteContent.comingSoon,
}

export const isCandle = (kind: ProductKind) => kind === "candle"

export function productKindFor(categorySlugs: readonly string[]): ProductKind {
  return categorySlugs.some((slug) => productContent.candleCategorySlugs.includes(slug)) ? "candle" : "other"
}
