/**
 * Homepage copy, taken verbatim from the homepage PDF reference.
 *
 * Values in [SQUARE BRACKETS] are unconfirmed placeholders from the design.
 * Where the design shows a heading but no body copy (most FAQ / "Why beeswax"
 * answers), the answer is an explicit placeholder rather than invented text.
 */

import { images, type StaticImage } from "@/lib/content/images"

const ANSWER_PENDING = "[Answer to be confirmed by BeeHills.]"

export const homeContent = {
  hero: {
    wordmark: "BeeHills",
    tagline: "Pure beeswax from the Western Ghats, made by hand.",
    cta: { label: "Shop candles  →", href: "/shop" },
    image: images.general.hivesMeadow,
    tag: "Filmed in the Western Ghats",
  },

  intro: {
    /* Line breaks match the PDF; the final clause is the italic accent. */
    lines: ["Wax the bees made in the hills,", "gathered by hand, filtered slowly and", "poured into candles"],
    accentLines: ["you can trace back to the", "hillside."],
    categories: [
      { label: "Pillar candles", image: images.products.pillarGreenTubeLinen, href: "/shop" },
      // No taper or tea-light products/categories exist yet.
      { label: "Tapers", image: images.products.tapersBrassHolders, href: null },
      { label: "Tea lights", image: images.products.teaLightsInTins, href: null },
      { label: "Gift sets", image: images.products.giftTubeCreamRibbon, href: "/gifting" },
    ] satisfies { label: string; image: StaticImage; href: string | null }[],
  },

  signature: {
    eyebrow: "The first collection",
    title: "Signature candles",
    cta: { label: "View all  →", href: "/shop" },
    /**
     * DESIGN PLACEHOLDERS — shown only while the catalogue has no active
     * products. As soon as products exist in the database, real product data
     * replaces these cards automatically.
     */
    placeholderProducts: [
      { name: "Pillar · 2 × 3 in", subtitle: "Approx. [X] hrs burn", price: "[₹ PRICE]", badge: "Bestseller", image: images.products.pillar2x3GreenTube },
      { name: "Pillar · 2 × 6 in", subtitle: "Approx. [X] hrs burn", price: "[₹ PRICE]", badge: "Tall", image: images.products.pillar2x6TallLit },
      { name: "Pillar · 2.5 × 3 in", subtitle: "Approx. [X] hrs burn", price: "[₹ PRICE]", badge: "Wide", image: images.products.pillar25x3HoneycombPlate },
      { name: "The Gift Tube", subtitle: "Any pillar, gift-wrapped", price: "[₹ PRICE]", badge: "Gifting", image: images.products.giftTubeHoneycombTop },
    ],
  },

  lightPanel: {
    title: "Light from",
    accent: "the hills",
    points: [
      { number: "01", title: "One ingredient", body: "Pure beeswax. No paraffin, no blends." },
      { number: "02", title: "Mountain origin", body: "Gathered in the Western Ghats. [Exact region]" },
      { number: "03", title: "Hand-poured", body: "Small batches over a cotton wick." },
      { number: "04", title: "Slow and golden", body: "Natural colour and a faint honey note." },
    ],
    primaryCta: { label: "See how it’s made", href: "/process" },
    secondaryCta: { label: "Shop now", href: "/shop" },
  },

  trustBand: [
    { icon: "hexagon", label: "100% natural beeswax" },
    { icon: "mountain", label: "From the Western Ghats" },
    { icon: "droplet", label: "Hand-poured" },
    { icon: "sprout", label: "Cotton wick" },
    { icon: "package", label: "Recyclable tube" },
  ] as const,

  hiveToHome: {
    title: "From hive",
    accent: "to home",
    description: "Every step filmed where it happens. Nothing staged, from the hillside to your home.",
    centre: { label: "A candle you can trace", image: images.products.pillarLitLivingRoom },
    steps: [
      { title: "Gathered in the hills", body: "Beekeepers lift the frames by hand. [Region, season]", image: images.homepage.hiveToHomeBeekeeperFrame },
      { title: "Rendered and filtered", body: "Comb melted gently, filtered [N] times.", image: images.homepage.hiveToHomeRendering },
      { title: "Poured by hand", body: "Small batches over a cotton wick.", image: images.homepage.hiveToHomePouring },
      { title: "Cured and packed", body: "Rested [N] days, packed in recyclable tubes.", image: images.homepage.hiveToHomeCuredShelves },
    ],
  },

  whyBeeswax: {
    eyebrow: "Why beeswax",
    titleLines: ["A candle made by nature first.", "BeeHills keeps it simple: one", "ingredient, one cotton wick, and"],
    accent: "time.",
    image: images.homepage.whyBeeswaxHoneycomb,
    items: [
      { question: "100% natural beeswax", answer: "No paraffin or blends, just wax the bees made. [Confirm wax grade and any testing.]" },
      { question: "Sourced in the Western Ghats", answer: ANSWER_PENDING },
      { question: "Cotton wick", answer: ANSWER_PENDING },
      { question: "Long, steady burn", answer: ANSWER_PENDING },
      { question: "Packed to be reused", answer: ANSWER_PENDING },
    ],
    disclaimer: "All claims to be verified by BeeHills before launch. No health or air-purifying claims without evidence.",
  },

  testimonial: {
    /** The design's dummy review — clearly marked; replace with a real, consented review. */
    isPlaceholder: true,
    quoteLines: [
      "“The first candle I’ve bought where I know exactly",
      "where the wax came from. It burns slow, smells",
      "faintly of honey and looks beautiful on the table.”",
    ],
    attribution: "[Customer name] · [City]  —  dummy review, replace after launch",
    /* Order as placed in the PDF: left, centre (highlighted), right. */
    avatars: [images.homepage.storyFilmCandleMaker, images.homepage.storyFilmBeekeeper, images.homepage.storyFilmFounder],
  },

  giftSet: {
    eyebrow: "The gift set",
    titleLines: ["Everything for a slow"],
    titleLead: "evening,",
    accent: "in one tube.",
    description: ["A pillar, a pair of tapers and tea lights, wrapped with a hand-written note.", "For weddings, festivals and teams."],
    items: [
      { name: "Pillar candle", price: "[₹ PRICE]", image: images.products.pillarGreenTubeLinen },
      { name: "Hill tapers", price: "[₹ PRICE]", image: images.products.tapersBrassHolders },
      { name: "Tea lights", price: "[₹ PRICE]", image: images.products.teaLightsInTins },
      { name: "Gift tube", price: "[₹ PRICE]", image: images.products.giftTubeCreamRibbon },
    ],
    addSetLabel: "Add set to cart · [₹ PRICE]",
    corporateCta: { label: "Bulk & corporate gifting", href: "/gifting#corporate" },
    image: images.homepage.giftSetBox,
  },

  realStories: {
    title: "Real stories",
    accent: "from the hills",
    description: ["Short films with the beekeepers and", "makers, in their own words."],
    cta: "Watch all stories  →",
    stories: [
      { name: "[Name]", role: "Beekeeper, Western Ghats", image: images.homepage.storyFilmBeekeeper },
      { name: "[Name]", role: "Candle maker", image: images.homepage.storyFilmCandleMaker },
      { name: "[Name]", role: "Founder, BeeHills", image: images.homepage.storyFilmFounder },
    ],
  },

  faq: {
    eyebrow: "FAQ",
    titleLines: ["Everything you might", "want to know before", "your first burn."],
    whatsappCta: "Ask us on WhatsApp",
    items: [
      { question: "Is it really 100% beeswax?", answer: "Yes. [Confirm wax grade and any testing or certification.]" },
      { question: "How long does a candle burn?", answer: ANSWER_PENDING },
      { question: "How should I burn it the first time?", answer: ANSWER_PENDING },
      { question: "Will it melt during summer shipping?", answer: ANSWER_PENDING },
      { question: "Do you ship across India? What about returns?", answer: ANSWER_PENDING },
    ],
  },

  instagram: {
    titleLines: ["Follow the season", "on Instagram"],
    handle: "@beehills",
    images: [
      images.homepage.instagramHivesMistyHills,
      images.homepage.hiveToHomePouring,
      images.products.pillarsLivingRoom,
      images.homepage.hiveToHomeBeekeeperFrame,
      images.products.pillarGreenTubeLinen,
    ],
  },
} as const
