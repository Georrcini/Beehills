/**
 * "Our story" page copy, taken from the approved PDF reference
 * (05 Our Story.pdf). Text is used exactly as designed.
 *
 * - Hero: the photo embedded in the PDF (candles and a gift). The design's
 *   caption describes a different photo, so it is not rendered (approved D7).
 * - Founder note, name: placeholders in the design — kept visible (D9).
 * - "The hands behind every candle": no photos in the reference → labelled
 *   placeholders (approved D3).
 * - "Notify me when they launch": no sign-up backend → disabled, "Coming soon".
 */
import { images } from "@/lib/content/images"

export const storyContent = {
  metaTitle: "Our story",
  metaDescription:
    "The Western Ghats are our home, our heritage and our source of inspiration. Beehills sources beeswax directly from local beekeepers.",
  breadcrumb: [{ label: "Home", href: "/" }, { label: "Our Story" }],

  hero: {
    eyebrow: "Our story",
    title: "Our home, our heritage,",
    accent: "our source of inspiration.",
    image: images.story.hero,
  },

  westernGhats: {
    eyebrow: "The Western Ghats",
    statement: "One of the world’s most remarkable mountain landscapes — ancient, biodiverse and",
    accent: "full of flowering plants.",
    paragraphs: [
      "The Western Ghats are celebrated for their ancient geological history, rich biodiversity and diverse flowering plants. They are our home, our heritage and our source of inspiration.",
      "From this extraordinary region, Beehills sources beeswax directly from local beekeepers. Each candle is handcrafted, preserving the natural character of beeswax without added fragrance or unnecessary additives.",
    ],
  },

  tagline: {
    eyebrow: "OUR TAGLINE",
    title: "Own Your Atmosphere",
    accent: "with eco-friendly products, handcrafted in the Western Ghats.",
  },

  values: {
    title: "What we",
    accent: "stand for",
    items: [
      { icon: "mountain", title: "Rooted in the Western Ghats", body: "Our beeswax comes only from this region." },
      { icon: "people", title: "Direct from beekeepers", body: "We source straight from local beekeepers." },
      { icon: "hand", title: "Fully handcrafted", body: "Filtered, poured and finished by hand." },
      { icon: "none", title: "Nothing added", body: "No fragrance, no additives, no machine polishing." },
    ],
  },

  founder: {
    eyebrow: "A note from our founder",
    quote: "“[Founder’s note — why Beehills began, what the Western Ghats mean to them, and the promise behind every candle. In their own words.]”",
    name: "[Founder name]",
    role: "Founder, Beehills",
    image: images.story.founderPortrait,
  },

  hands: {
    title: "The hands behind",
    accent: "every candle",
    note: "Real people, named with their consent.",
    items: [
      { title: "Local beekeepers", body: "Who care for the hives across the Western Ghats.", photoLabel: "Photo coming soon: a beekeeper beside the hives" },
      { title: "Our makers", body: "Who filter, pour and finish every candle by hand.", photoLabel: "Photo coming soon: a candle maker in the workshop" },
      { title: "From hive to workshop", body: "Raw beeswax, bought directly from the people who gather it.", photoLabel: "Photo coming soon: raw beeswax being handed over" },
    ],
  },

  growing: {
    title: "Growing",
    accent: "from the hive",
    intro: "Our launch pillars are only the beginning. Coming next, made the same way:",
    badge: "Coming soon",
    items: ["3 × 3 pillars", "3 × 6 pillars", "Jar candles", "Multi-wick candles"],
    notify: "Notify me when they launch",
  },
}
