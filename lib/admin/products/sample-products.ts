import { images } from "@/lib/content/images"
import type { Availability, ProductDetail, ProductRow, RecentChange, RestockQueue } from "@/lib/admin/products/types"

/*
 * Admin Products SAMPLE DATA (Stage 3B) — copied from "Admin — Products &
 * availability.pdf" and "Admin — Add edit product.pdf" (both marked "Sample
 * data"). Nothing is live, fetched or saved; the backend replaces it later.
 *
 * Approved adjustments:
 *   - "In stock" is labelled "Available" everywhere (no stock counts).
 *   - Coming-soon "Waitlist: N" lines and "taking waitlist" are static sample
 *     text only (no coming-soon waitlist workflow).
 *   - "Waiting for restock" rows show the request state: Pending in the sample.
 *     Switching a product to Available in the browser shows "Ready to notify —
 *     sending not connected"; nothing is sent and nothing reports "Sent".
 *   - Unconfirmed claims ("…the store updates straight away", "Gift sets that
 *     include it are paused too") are shown as placeholders to confirm.
 *   - Margin keeps the design's "₹[x] ([x]%)" placeholder (formula unconfirmed).
 *   - Edit images use the project's own product photos (the PDF's photos are
 *     not in the project), labelled as samples.
 *   - Only "Pillar candle 2.5 × 6 in" has full edit data in the design, so only
 *     it opens an edit page.
 */

export const availabilityLabel: Record<Availability, string> = {
  available: "Available",
  "out-of-stock": "Out of stock",
  "coming-soon": "Coming soon",
}

export const availabilityOrder: Availability[] = ["available", "out-of-stock", "coming-soon"]

export const productsPage = {
  breadcrumb: "Catalogue / Products",
  title: "Products",
  addProduct: "+ Add product",
  cards: {
    all: { label: "All", note: "products" },
    available: { label: "Available", note: "on sale" },
    "out-of-stock": { label: "Out of stock", note: "showing “Notify me”" },
    "coming-soon": { label: "Coming soon", note: "taking waitlist" },
  },
  listTitle: "All products",
  // PDF: "Switch a product to Out of stock and the store updates straight away." (unconfirmed)
  listSubtitle: "[Store update wording — to be confirmed]",
  previewNote: "Availability changes here are a preview in this browser only — nothing is saved or sent.",
  filters: [
    { key: "all", label: "All" },
    { key: "available", label: "Available" },
    { key: "out-of-stock", label: "Out of stock" },
    { key: "coming-soon", label: "Coming soon" },
  ] as const,
  outOfStockCard: {
    title: "What “Out of stock” does",
    bullets: [
      "The Shop and product page show “Out of stock”.",
      "Add to cart is replaced by “Notify me”.",
      // PDF: "Gift sets that include it are paused too." (no approved rule)
      "[Gift-set behaviour — to be confirmed]",
      "Switch back to Available and everyone waiting gets an email.",
    ],
  },
  recentTitle: "Recent changes",
  waitingTitle: "Waiting for restock",
  seeWaitlists: "See waitlists ›",
  requestState: {
    pending: "Pending",
    ready: "Ready to notify — sending not connected",
  },
  noResults: "No sample products match this filter.",
}

export const productRows: ProductRow[] = [
  { id: "pillar-candle-2x3", name: "Pillar candle 2 × 3 in", detail: "Pillar · launch size", thumb: "2×3", price: "₹399", availability: "available", hasDetail: false },
  { id: "pillar-candle-2x4", name: "Pillar candle 2 × 4 in", detail: "Pillar · launch size", thumb: "2×4", price: "₹449", availability: "out-of-stock", hasDetail: false },
  { id: "pillar-candle-2x6", name: "Pillar candle 2 × 6 in", detail: "Pillar · launch size", thumb: "2×6", price: "₹549", availability: "available", hasDetail: false },
  { id: "pillar-candle-2-5x3", name: "Pillar candle 2.5 × 3 in", detail: "Pillar · launch size", thumb: "2.5×3", price: "₹499", availability: "available", hasDetail: false },
  { id: "pillar-candle-2-5x6", name: "Pillar candle 2.5 × 6 in", detail: "Pillar · launch size", thumb: "2.5×6", price: "₹690", availability: "out-of-stock", hasDetail: true },
  { id: "the-duo-gift-set", name: "The Duo — gift set", detail: "2 × 3 + 2 × 6 in · green tube", thumb: "duo", price: "₹1,150", availability: "available", hasDetail: false },
  { id: "the-trio-gift-set", name: "The Trio — gift set", detail: "2 × 3, 2 × 4, 2 × 6 in · note", thumb: "trio", price: "₹1,490", availability: "available", hasDetail: false },
  { id: "the-collection", name: "The Collection", detail: "All five launch sizes, boxed", thumb: "all", price: "₹2,890", availability: "available", hasDetail: false },
  { id: "pillar-candle-3x3", name: "Pillar candle 3 × 3 in", detail: "Waitlist: 52", thumb: "3×3", price: "[₹]", availability: "coming-soon", hasDetail: false },
  { id: "pillar-candle-3x6", name: "Pillar candle 3 × 6 in", detail: "Waitlist: 37", thumb: "3×6", price: "[₹]", availability: "coming-soon", hasDetail: false },
  { id: "jar-candle", name: "Jar candle", detail: "Waitlist: 88", thumb: "jar", price: "[₹]", availability: "coming-soon", hasDetail: false },
  { id: "multi-wick-candle", name: "Multi-wick candle", detail: "Waitlist: 41", thumb: "mw", price: "[₹]", availability: "coming-soon", hasDetail: false },
]

export const recentChanges: RecentChange[] = [
  { product: "2.5 × 6 in pillar", to: "out-of-stock", when: "Today, 9:40 am" },
  { product: "2 × 4 in pillar", to: "out-of-stock", when: "Yesterday" },
  { product: "2 × 3 in pillar", to: "available", when: "18 Nov" },
  { product: "Jar candle", to: "coming-soon", when: "12 Nov" },
]

/** Restock-notification requests from the storefront "Notify me" button (sample counts). */
export const restockQueue: RestockQueue[] = [
  { productId: "pillar-candle-2-5x6", product: "2.5 × 6 in pillar", people: 14, state: "pending" },
  { productId: "pillar-candle-2x4", product: "2 × 4 in pillar", people: 9, state: "pending" },
]

const pillar25x6: ProductDetail = {
  id: "pillar-candle-2-5x6",
  name: "Pillar candle 2.5 × 6 in",
  productType: "single",
  shortLine: "Raw Western Ghats beeswax, hand-poured and hot-dipped.",
  description:
    "Handcrafted from raw beeswax sourced directly from local beekeepers in the Western Ghats, blended with cold-pressed coconut oil and poured around a 100% cotton wick. No fragrance, no additives, no machine polishing.",
  category: "Pillar candles",
  collections: "Launch sizes, Best sellers",
  tags: "tall, 2.5 inch, gifting",
  images: [
    { ...pick(images.products.pillarGreenTubeLinen) },
    { ...pick(images.products.pillar25x3HoneycombPlate) },
    { ...pick(images.products.giftTubeCreamRibbon) },
  ],
  price: "690",
  compareAt: "",
  cost: "210",
  gstRate: "12%",
  hsn: "[HSN]",
  availability: "out-of-stock",
  sku: "BH-P-25×6",
  maxPerOrder: "10",
  status: "Active — on sale",
  flags: { showInShop: true, featureOnHomepage: true, markNew: false, giftingBulk: true },
  publishOn: "",
  performance: { unitsSold: "14", revenue: "₹9,660", returns: "0", pageViews: "1,240" },
  diameter: "2.5",
  height: "6",
  burnTime: "[X]",
  shippingWeight: "420",
  shipsInBox: "Small — 1 tube",
  ingredients: [
    { label: "Raw beeswax — Western Ghats", checked: true },
    { label: "Cold-pressed coconut oil", checked: true },
    { label: "100% cotton wick", checked: true },
    { label: "Show “No fragrance · No additives · Hand finished” badges", checked: true },
  ],
  careNote: "Trim the wick to about [5 mm] before every burn. Let the first burn reach the edges.",
  seo: {
    url: "beehills.in/products/pillar-candle-2-5×6",
    title: "Beeswax Pillar Candle 2.5 × 6 in — Beehills",
    description: "Handmade raw beeswax pillar candle from the Western Ghats. No fragrance, no additives.",
  },
}

/** The empty form for /admin/products/new (no design exists; approved: same form, empty). */
export const emptyProduct: ProductDetail = {
  id: "new",
  name: "",
  productType: null,
  shortLine: "",
  description: "",
  category: "",
  collections: "",
  tags: "",
  images: [],
  price: "",
  compareAt: "",
  cost: "",
  gstRate: "",
  hsn: "",
  availability: null,
  sku: "",
  maxPerOrder: "",
  status: "",
  flags: { showInShop: false, featureOnHomepage: false, markNew: false, giftingBulk: false },
  publishOn: "",
  performance: null,
  diameter: "",
  height: "",
  burnTime: "",
  shippingWeight: "",
  shipsInBox: "",
  ingredients: pillar25x6.ingredients.map((item) => ({ ...item, checked: false })),
  careNote: "",
  seo: { url: "", title: "", description: "" },
}

export const productDetails: ProductDetail[] = [pillar25x6]

export function getProductDetail(id: string): ProductDetail | undefined {
  return productDetails.find((product) => product.id === id)
}

/** Restock requests waiting for a product (sample). */
export function waitingFor(productId: string): number {
  return restockQueue.find((entry) => entry.productId === productId)?.people ?? 0
}

function pick(image: { src: string; width: number; height: number; alt: string }) {
  return { src: image.src, width: image.width, height: image.height, alt: image.alt }
}

/** Form copy (Admin — Add edit product.pdf). */
export const productFormCopy = {
  breadcrumbEdit: "Products / Edit ·",
  breadcrumbNew: "Products / New ·",
  newTitle: "[New product]",
  actions: { preview: "Preview on store", duplicate: "Duplicate", save: "Save changes", archive: "Archive product" },
  basic: {
    title: "Basic details",
    productType: "Product type",
    single: "Single product",
    giftSet: "Gift set",
    name: "Product name",
    shortLine: "Short line (shown under the name)",
    description: "Description",
    category: "Category",
    collections: "Collections",
    tags: "Tags",
  },
  images: {
    title: "Images",
    hint: "Drag to reorder · first image is the cover",
    upload: "+ Upload",
    alt: "Alt text for selected image",
    sampleNote: "Sample photos from the project",
  },
  pricing: {
    title: "Pricing & tax",
    price: "Price (₹, incl. GST)",
    compareAt: "Compare-at price (₹)",
    compareAtPlaceholder: "Optional",
    cost: "Cost per item (₹)",
    gst: "GST rate",
    hsn: "HSN code",
    marginLabel: "Margin:",
    marginValue: "₹[x] ([x]%)",
    marginNote: ", worked out from price and cost.",
  },
  availability: {
    title: "Availability",
    subtitle: "No stock counts — just tell the store whether customers can buy it right now.",
    outOfStockNote: (people: number) => `Shown as “Out of stock” on the store with a “Notify me” button. ${people} people are waiting.`,
    availableNote: (people: number) => `${people} people are waiting · Ready to notify — sending not connected.`,
    comingSoonNote: "[Coming soon note — to be confirmed]",
    sku: "SKU",
    maxPerOrder: "Max per order",
    emailWaitlist: "Email the waitlist when it’s back in stock",
  },
  status: {
    title: "Status",
    showInShop: "Show in Shop",
    featureOnHomepage: "Feature on homepage",
    markNew: "Mark as “New”",
    giftingBulk: "Available for gifting / bulk orders",
    publishOn: "Publish on",
  },
  performance: { title: "Performance (30 days)", unitsSold: "Units sold", revenue: "Revenue", returns: "Returns", pageViews: "Page views" },
  size: {
    title: "Size, burn time & shipping",
    diameter: "Diameter (in)",
    height: "Height (in)",
    burnTime: "Approx. burn time (hrs)",
    weight: "Shipping weight (g)",
    box: "Ships in box",
  },
  ingredients: { title: "Ingredients & care (shown on product page)", careNote: "Care note" },
  seo: { title: "Search engine listing", url: "URL", pageTitle: "Page title", description: "Meta description" },
  select: "Select…",
  notFound: {
    title: "Product not found",
    text: "There is no sample product with this ID. In this preview only Pillar candle 2.5 × 6 in has full product details.",
    back: "Back to products",
  },
}
