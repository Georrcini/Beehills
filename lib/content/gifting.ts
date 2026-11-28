/**
 * Gifting page copy, taken from the approved PDF reference (06 Gifting.pdf).
 *
 * - Photos: the reference has none, so all five slots are labelled
 *   placeholders (approved D3).
 * - Gift sets (approved D8): shown as designed with "[₹ PRICE]"; there are no
 *   gift-set products in the catalogue, so "Add to cart" and "Add a note" are
 *   disabled and labelled "Coming soon". Nothing is written to the database.
 * - The "Set contents and prices to confirm with Beehills" design note is not
 *   rendered (approved D6).
 * - Corporate enquiry form (approved D5): shown as designed but disabled —
 *   no backend, nothing is sent.
 */
import { PRICE_PLACEHOLDER } from "@/lib/format"

export const giftingContent = {
  metaTitle: "Gifting",
  metaDescription:
    "Handcrafted beeswax candles from the Western Ghats, packed by hand in forest-green tubes with a hand-written note.",
  breadcrumb: [{ label: "Home", href: "/" }, { label: "Gifting" }],

  hero: {
    eyebrow: "Gifting",
    title: "Gifts that carry",
    accent: "the hills.",
    text: "Handcrafted beeswax candles from the Western Ghats, packed by hand in our forest-green tubes with a hand-written note. For weddings, festivals, new homes and teams.",
    primaryCta: { label: "Shop gift sets  →", href: "#gift-sets" },
    secondaryCta: { label: "Corporate & bulk orders", href: "#corporate" },
    photoLabel: "Photo coming soon: a candle in its forest-green gift tube with lid",
  },

  sets: {
    title: "Gift",
    accent: "sets",
    addToCart: "Add to cart",
    addNote: "Add a note",
    items: [
      {
        name: "The Duo",
        badge: "Most gifted",
        price: PRICE_PLACEHOLDER,
        body: "Two pillars: 2 × 3 and 2 × 6 in, in one forest-green gift tube.",
        photoLabel: "Photo coming soon: a closed gift tube",
      },
      {
        name: "The Trio",
        badge: "Festive",
        price: PRICE_PLACEHOLDER,
        body: "Three pillars: 2 × 3, 2 × 4 and 2 × 6 in, with a hand-written note.",
        photoLabel: "Photo coming soon: an open tube with a pillar",
      },
      {
        name: "The Collection",
        badge: "Grand gift",
        price: PRICE_PLACEHOLDER,
        body: "All five launch sizes, from 2 × 3 to 2.5 × 6 in, boxed together.",
        photoLabel: "Photo coming soon: all five pillars in a box",
      },
    ],
  },

  occasions: {
    title: "For every",
    accent: "occasion",
    items: [
      { number: "01", title: "Weddings & return gifts", body: "Handcrafted favours your guests will actually use." },
      { number: "02", title: "Festivals", body: "Diwali, Christmas and every evening worth lighting." },
      { number: "03", title: "Housewarming", body: "A natural glow for a new home." },
      { number: "04", title: "Corporate gifting", body: "Bulk sets with notes for clients and teams." },
    ],
  },

  packed: {
    title: "Packed by hand,",
    accent: "with your words.",
    steps: [
      { title: "Choose your set", body: "Pick a gift set or any pillar size." },
      { title: "Add a note", body: "We write your message by hand on our card." },
      { title: "Packed by hand", body: "In our forest-green tube, ready to give." },
      { title: "Delivered across India", body: "To you, or straight to them." },
    ],
    note: { eyebrow: "A NOTE FOR YOU", message: "“[Your message, written by hand on our card.]”", from: "— [From]" },
  },

  corporate: {
    eyebrow: "Corporate & bulk",
    title: "Gifting for teams,",
    accent: "weddings and events",
    text: "Tell us the occasion, quantity and date. We’ll come back with set options, a hand-written note plan and a delivery timeline.",
    photoLabel: "Photo coming soon: a stack of green gift tubes with ribbons",
    form: {
      title: "Corporate & bulk enquiry",
      fields: {
        name: { label: "Your name", placeholder: "Full name" },
        company: { label: "Company", placeholder: "Company or event" },
        email: { label: "Email", placeholder: "you@company.com" },
        phone: { label: "Phone / WhatsApp", placeholder: "+91" },
        quantity: { label: "Quantity", placeholder: "e.g. 50" },
        occasion: { label: "Occasion", placeholder: "Corporate gifting" },
        message: { label: "Message", placeholder: "Delivery date, city, branding or note ideas" },
      },
      submit: "Send enquiry",
    },
  },
}
