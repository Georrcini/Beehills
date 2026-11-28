/**
 * Contact page copy, taken from the approved PDF reference (11 Contact.pdf).
 * Values in [SQUARE BRACKETS] are unconfirmed business details and stay
 * visible (approved D9) — nothing here is a real number, address or account.
 *
 * Not built (approved D5): the message form has no backend, so it is shown as
 * designed but disabled and labelled "Coming soon". The WhatsApp and Instagram
 * cards are not links until the real number / profile are confirmed (see
 * siteContent.social). The "Map embed goes here" design note is not rendered
 * (approved D6); the map area shows the extracted hills illustration and pin.
 */
import { illustrations } from "@/lib/content/images"
import { siteContent } from "@/lib/content/site-content"

export const contactContent = {
  metaTitle: "Contact",
  metaDescription: "Questions about a candle, an order or a gift? Write to Beehills.",
  breadcrumb: [{ label: "Home", href: "/" }, { label: "Contact" }],

  hero: {
    eyebrow: "Contact",
    title: "We’d love to",
    accent: "hear from you.",
    description: "Questions about a candle, an order or a gift? Write to us and a real person from Beehills will reply.",
  },

  channels: [
    { eyebrow: "WHATSAPP", value: "[+91 NUMBER]", body: "Fastest for orders and quick questions.", featured: true },
    { eyebrow: "EMAIL", value: siteContent.contact.email, body: "We reply within [1–2] working days.", featured: false },
    { eyebrow: "GIFTING", value: "Bulk & corporate", body: "Weddings, festivals and teams.", featured: false, href: "/gifting#corporate" },
    { eyebrow: "INSTAGRAM", value: "@beehills", body: "Behind the scenes from the hills.", featured: false },
  ] as { eyebrow: string; value: string; body: string; featured: boolean; href?: string }[],

  form: {
    title: "Send us a message",
    fields: {
      name: { label: "Name", placeholder: "Your name" },
      email: { label: "Email", placeholder: "you@example.com" },
      phone: { label: "Phone (optional)", placeholder: "+91" },
      topic: { label: "Topic", placeholder: "A question about a candle" },
      order: { label: "Order number (if any)", placeholder: "#1001" },
      message: { label: "Message", placeholder: "How can we help?" },
    },
    submit: "Send message",
  },

  workshop: {
    eyebrow: "OUR WORKSHOP",
    title: "Handcrafted in the Western Ghats",
    addressLines: ["[Business address]", "[City], [State] [PIN], India"],
    // Opening hours not yet confirmed by BeeHills — visible placeholder (D9).
    hours: "[Opening hours]",
    map: illustrations.hillsContactMap,
    pin: illustrations.mapPin,
  },

  cta: {
    title: "Looking for a quick answer?",
    text: "Ingredients, sizes, burn care, shipping and returns.",
    action: { label: "Visit help & FAQ  →", href: "/help" },
  },
}
