/**
 * "Our process" page copy, taken from the approved PDF reference
 * (04 Our Process.pdf). Text is used exactly as designed.
 *
 * Photos: the hero and the six step photos are the images embedded in the PDF.
 * The three ingredient photos have no image in the reference (approved D3), so
 * they render as labelled placeholders. Designer-only "Photo: …" captions are
 * not rendered (Stage 1 convention).
 */
import { images } from "@/lib/content/images"

export const processContent = {
  metaTitle: "Our process",
  metaDescription:
    "Every Beehills candle is made the same unhurried way: raw beeswax, filtered by hand, poured by hand and finished by hand.",
  breadcrumb: [{ label: "Home", href: "/" }, { label: "Our Process" }],

  hero: {
    eyebrow: "Our process",
    title: "From the Western Ghats",
    accent: "to your home",
    description:
      "Every Beehills candle is made the same unhurried way: raw beeswax, filtered by hand, poured by hand and finished by hand.",
    image: images.process.hero,
  },

  stats: [
    { value: "1", label: "region", body: "Sourced only from the Western Ghats" },
    { value: "3", label: "ingredients", body: "Raw beeswax, cold-pressed coconut oil, cotton wick" },
    { value: "0", label: "fragrance or additives", body: "Just the natural character of beeswax" },
    { value: "100%", label: "handcrafted", body: "No machine is used to polish a candle" },
  ],

  steps: [
    {
      number: "Step 01",
      title: "Sourced directly from local beekeepers",
      body: "Beehills sources raw beeswax directly from local beekeepers in the Western Ghats — and only from the Western Ghats.",
      tag: "Raw beeswax",
      image: images.process.step01,
    },
    {
      number: "Step 02",
      title: "Melted and filtered through cotton",
      body: "The natural beeswax is melted and filtered several times using cotton cloth to remove impurities, keeping its natural colour and character.",
      tag: "Filtered several times",
      image: images.process.step02,
    },
    {
      number: "Step 03",
      title: "Blended with cold-pressed coconut oil",
      body: "We add natural coconut oil, extracted by the cold-press method. It is the only thing we add to the wax.",
      tag: "Cold-pressed",
      image: images.process.step03,
    },
    {
      number: "Step 04",
      title: "Poured by hand around a cotton wick",
      body: "Each candle is poured by hand around a 100% natural cotton wick, one small batch at a time.",
      tag: "100% cotton wick",
      image: images.process.step04,
    },
    {
      number: "Step 05",
      title: "Hot-dipped for a natural shine",
      body: "Using the hot method, each fully formed candle is dipped into molten wax to create a shiny finish. No machine is used to polish it.",
      tag: "Hand finished",
      image: images.process.step05,
    },
    {
      number: "Step 06",
      title: "Packed by hand, sent across India",
      body: "Finished candles are packed by hand in our forest-green tubes and sent to homes across India.",
      tag: "Ships nationwide",
      image: images.process.step06,
    },
  ],

  ingredients: {
    title: "Three",
    accent: "honest",
    titleEnd: "ingredients",
    note: "That is the whole recipe.",
    items: [
      {
        name: "Raw beeswax",
        body: "From local beekeepers in the Western Ghats, melted and filtered several times through cotton cloth.",
        photoLabel: "Photo coming soon: raw honeycomb",
      },
      {
        name: "Coconut oil",
        body: "Natural coconut oil, extracted by the cold-press method.",
        photoLabel: "Photo coming soon: coconut oil in a glass bottle",
      },
      {
        name: "Cotton wick",
        body: "A 100% natural cotton wick for a clean, steady flame.",
        photoLabel: "Photo coming soon: cotton wick spool",
      },
    ],
  },

  leaveOut: {
    title: "What we leave out",
    accent: "matters as much.",
    items: [
      { title: "No fragrance", body: "Only the natural character of beeswax." },
      { title: "No additives", body: "Nothing beyond our three ingredients." },
      { title: "No machine polishing", body: "Every candle is finished by hand." },
    ],
  },

  closing: {
    title: "See it, then",
    accent: "light it.",
    primaryCta: { label: "Shop candles  →", href: "/shop" },
    secondaryCta: { label: "Read our story", href: "/story" },
  },
}
