/**
 * "Help, FAQ & care" page copy, taken from the approved PDF reference
 * (12 Help, FAQ & care.pdf). Text is used exactly as designed; values in
 * [SQUARE BRACKETS] are unconfirmed placeholders and stay visible (D9).
 *
 * FAQ answers (approved D2): only the first answer is in the Help design.
 * The others use copy that already appears in the approved PDFs (source noted
 * beside each), or TO_BE_CONFIRMED where no approved copy exists.
 *
 * Not built: search (no search backend) and policy pages — shown disabled,
 * "Coming soon". The "Burn times to be confirmed…" design note is not rendered
 * (approved D6).
 */

export const TO_BE_CONFIRMED = "[To be confirmed by BeeHills.]"

export type HelpTab = { id: string; label: string }

export const helpContent = {
  metaTitle: "Help, FAQ & care",
  metaDescription: "Answers about our ingredients, sizes, burn care, shipping and returns.",
  breadcrumb: [{ label: "Home", href: "/" }, { label: "Help" }],

  title: "How can we",
  accent: "help?",
  search: { placeholder: "Search ingredients, sizes, shipping…", button: "Search", label: "Search help" },

  /** In-page navigation (approved D4): each tab jumps to its section. */
  tabs: [
    { id: "faq", label: "FAQ" },
    { id: "burn-care", label: "Burn & care" },
    { id: "sizes", label: "Sizes" },
    { id: "shipping", label: "Shipping & returns" },
    { id: "policies", label: "Policies" },
  ] satisfies HelpTab[],

  faq: {
    eyebrow: "FAQ",
    title: "Everything you might want to know before your first burn.",
    items: [
      {
        // Help PDF.
        question: "What are your candles made of?",
        answer:
          "Three ingredients: raw beeswax from the Western Ghats, natural cold-pressed coconut oil and a 100% natural cotton wick.",
      },
      {
        // Our Process PDF, step 01.
        question: "Where does the beeswax come from?",
        answer:
          "Beehills sources raw beeswax directly from local beekeepers in the Western Ghats — and only from the Western Ghats.",
      },
      {
        // Our Process PDF, "What we leave out".
        question: "Do the candles have any fragrance?",
        answer: "No fragrance and no additives — only the natural character of beeswax.",
      },
      {
        // Our Process PDF, page introduction.
        question: "How are the candles made?",
        answer:
          "Every Beehills candle is made the same unhurried way: raw beeswax, filtered by hand, poured by hand and finished by hand.",
        link: { label: "See our process  →", href: "/process" },
      },
      { question: "Why does my candle look slightly different from the photos?", answer: TO_BE_CONFIRMED },
      {
        // Help PDF, Sizes table (sizes marked "Available").
        question: "What sizes are available?",
        answer: "2 × 3, 2 × 4, 2 × 6, 2.5 × 3 and 2.5 × 6 in.",
        link: { label: "See the size table below.", href: "#sizes" },
      },
      // Burn times are unconfirmed in the design ("[X] hrs").
      { question: "How long does a candle burn?", answer: TO_BE_CONFIRMED },
      {
        // Help PDF, Shipping card.
        question: "Do you ship across India?",
        answer: "We ship across India.",
      },
    ] as { question: string; answer: string; link?: { label: string; href: string } }[],
  },

  burnCare: {
    title: "Burn &",
    accent: "care",
    items: [
      { number: "01", title: "Trim the wick", body: "Trim the cotton wick to about [5 mm] before every burn." },
      { number: "02", title: "Let the first burn reach the edge", body: "Burn until the melted pool reaches the edges, so it burns evenly after." },
      { number: "03", title: "Use a heat-safe base", body: "Place the candle on a heat-resistant plate or holder." },
      { number: "04", title: "Keep away from drafts", body: "A still spot keeps the flame steady and the wax even." },
      { number: "05", title: "Never leave it unattended", body: "Keep away from children, pets and anything that can catch fire." },
      { number: "06", title: "Store cool and dry", body: "Out of direct sunlight. A soft white bloom is natural to beeswax and wipes away with a soft cloth." },
    ],
  },

  sizes: {
    title: "Sizes",
    accent: "(diameter × height)",
    columns: ["Size", "Diameter", "Height", "Approx. burn time", "Status"],
    rows: [
      { size: "2 × 3", diameter: "2 in", height: "3 in", burn: "[X] hrs", available: true },
      { size: "2 × 4", diameter: "2 in", height: "4 in", burn: "[X] hrs", available: true },
      { size: "2 × 6", diameter: "2 in", height: "6 in", burn: "[X] hrs", available: true },
      { size: "2.5 × 3", diameter: "2.5 in", height: "3 in", burn: "[X] hrs", available: true },
      { size: "2.5 × 6", diameter: "2.5 in", height: "6 in", burn: "[X] hrs", available: true },
      { size: "3 × 3", diameter: "3 in", height: "3 in", burn: "—", available: false },
      { size: "3 × 6", diameter: "3 in", height: "6 in", burn: "—", available: false },
      { size: "Jar candle", diameter: "—", height: "—", burn: "—", available: false },
      { size: "Multi-wick", diameter: "—", height: "—", burn: "—", available: false },
    ],
    available: "Available",
    comingSoon: "Coming soon",
  },

  shipping: {
    title: "Shipping",
    points: [
      "We ship across India.",
      "Dispatch within [X] working days; delivery in [X–Y] days.",
      "Free shipping above [₹ AMOUNT]; otherwise [₹ CHARGE].",
      "Every candle is packed by hand in our forest-green tube.",
    ],
  },
  returns: {
    title: "Returns & refunds",
    points: [
      "[Return window and conditions — to confirm with Beehills]",
      "Damaged in transit? Send a photo within [X] days and we’ll replace it.",
      "Refunds go back to the original payment method in [X] days.",
    ],
  },

  /** Policy pages are not designed or written yet — cards are disabled. */
  policies: ["Privacy policy", "Terms of service", "Shipping policy", "Refund policy"],

  cta: { title: "Still have a question?", action: { label: "Contact us  →", href: "/contact" } },
}
