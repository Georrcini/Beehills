/**
 * Central storefront copy and business details.
 *
 * Values in [SQUARE BRACKETS] are unconfirmed placeholders carried over from the
 * Figma references. Replace them here once BeeHills confirms the real values —
 * no component should hard-code these strings.
 */

export const siteContent = {
  brand: {
    name: "BeeHills",
    /** Footer brand blurb (Footer version B). */
    blurb: "Beeswax candles from the Western Ghats. Own your atmosphere.",
  },

  announcement: "Launch offer: free shipping across India above [₹ AMOUNT]  ✦",

  newsletter: {
    eyebrow: "Join the hive",
    titleLead: "First word of every ",
    titleAccent: "new batch.",
    placeholder: "Enter your email",
    submitLabel: "Subscribe  →",
    helper: "Harvest notes and early access. No noise, unsubscribe anytime.",
    /** Shown because newsletter sign-up has no backend yet. */
    unavailableNote: "Sign-up opens soon.",
  },

  /** Curved text around the footer seal (Footer version B). */
  sealText: "RAW BEESWAX · HANDCRAFTED · WESTERN GHATS · ",

  contact: {
    whatsappLabel: "WhatsApp [+91 NUMBER]",
    email: "[hello@beehills.in]",
    address: "[Business address], [City]",
    // Opening hours not yet confirmed by BeeHills — visible placeholder.
    hours: "[Opening hours]",
  },

  /**
   * Social profiles. `href: null` until the real profile URLs are confirmed —
   * the icons render as non-interactive until then.
   */
  social: [
    { id: "instagram", label: "Instagram", href: null, icon: "/brand/icons/instagram.svg" },
    { id: "whatsapp", label: "WhatsApp", href: null, icon: "/brand/icons/whatsapp.svg" },
    { id: "youtube", label: "YouTube", href: null, icon: "/brand/icons/youtube.svg" },
  ],

  paymentMethods: ["UPI", "RuPay", "VISA", "Mastercard", "COD"],

  copyright: "© 2026 Beehills. All rights reserved.",
  designCredit: "Designed by Jerfin Design",
  backToTop: "Back to top ↑",

  /** Label used wherever a designed feature has no backend yet. */
  comingSoon: "Coming soon",
} as const;

export type SocialLink = (typeof siteContent.social)[number];
