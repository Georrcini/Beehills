/**
 * Storefront navigation (header + Footer version B).
 *
 * A link either has an `href`, or is marked `unavailable` because its
 * destination page has not been designed/built yet. Unavailable links are
 * rendered as muted, non-interactive text labelled "Coming soon".
 */

export type NavLink =
  | { label: string; href: string; unavailable?: false }
  | { label: string; href?: undefined; unavailable: true };

export type HeaderNavLink = {
  label: string;
  href: string;
  /** Top-level route segment used to highlight the active link. */
  segment: string;
};

export const headerNav: HeaderNavLink[] = [
  { label: "Shop", href: "/shop", segment: "shop" },
  { label: "Our Process", href: "/process", segment: "process" },
  { label: "Story", href: "/story", segment: "story" },
  { label: "Gifting", href: "/gifting", segment: "gifting" },
];

export type FooterColumn = {
  title: string;
  links: NavLink[];
};

export const footerColumns: FooterColumn[] = [
  {
    title: "Shop",
    links: [
      { label: "All candles", href: "/shop" },
      // Category slugs are confirmed against the database in Stage 3.
      { label: "2-inch pillars", href: "/shop?category=2-inch-pillars" },
      { label: "2.5-inch pillars", href: "/shop?category=2-5-inch-pillars" },
      { label: "Gift sets", href: "/gifting" },
      { label: "Coming soon", href: "/shop#coming-soon" },
    ],
  },
  {
    title: "BeeHills",
    links: [
      { label: "Our story", href: "/story" },
      { label: "Our process", href: "/process" },
      { label: "The Western Ghats", href: "/story#western-ghats" },
      { label: "Corporate gifting", href: "/gifting#corporate" },
      { label: "My account", href: "/login" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "Shipping & delivery", href: "/help#shipping" },
      { label: "Returns & refunds", href: "/help#shipping" },
      { label: "Track your order", unavailable: true },
      { label: "Burn & care guide", href: "/help#burn-care" },
      { label: "FAQ", href: "/help#faq" },
    ],
  },
];

export const policyLinks: NavLink[] = [
  { label: "Privacy", unavailable: true },
  { label: "Terms", unavailable: true },
  { label: "Shipping policy", unavailable: true },
  { label: "Refund policy", unavailable: true },
];
