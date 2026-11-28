/*
 * Admin Products (Stage 3B) — frontend-only types for the SAMPLE data in
 * sample-products.ts. They describe what the designs show, not a database
 * model; the real model is defined by the backend later.
 *
 * Availability is set by hand (approved): there are no stock quantities,
 * warehouses, stock movements, automatic deduction or inventory valuation.
 */

export type Availability = "available" | "out-of-stock" | "coming-soon"

/**
 * Restock-notification request state (approved workflow). In this stage only
 * "pending" occurs in the sample data; "sent" and "failed" are set by the
 * backend after a product becomes Available and emails are processed.
 */
export type RestockRequestState = "pending" | "sent" | "failed"

export type ProductRow = {
  /** URL segment for the edit page. */
  id: string
  name: string
  /** Second line under the name (PDF), e.g. "Pillar · launch size" or "Waitlist: 52". */
  detail: string
  /** Square thumbnail label (the PDF uses text tiles, not photos, in the list). */
  thumb: string
  /** Display price from the PDF; "[₹]" where the design has no price yet. */
  price: string
  availability: Availability
  /** Only products with full sample data in "Admin — Add edit product.pdf" open an edit page. */
  hasDetail: boolean
}

export type RecentChange = { product: string; to: Availability; when: string }

export type RestockQueue = { productId: string; product: string; people: number; state: RestockRequestState }

export type ProductImage = { src: string; width: number; height: number; alt: string }

export type ProductDetail = {
  id: string
  name: string
  productType: "single" | "gift-set" | null
  shortLine: string
  description: string
  category: string
  collections: string
  tags: string
  images: ProductImage[]
  price: string
  compareAt: string
  cost: string
  gstRate: string
  hsn: string
  availability: Availability | null
  sku: string
  maxPerOrder: string
  status: string
  flags: { showInShop: boolean; featureOnHomepage: boolean; markNew: boolean; giftingBulk: boolean }
  publishOn: string
  performance: { unitsSold: string; revenue: string; returns: string; pageViews: string } | null
  diameter: string
  height: string
  burnTime: string
  shippingWeight: string
  shipsInBox: string
  ingredients: { label: string; checked: boolean }[]
  careNote: string
  seo: { url: string; title: string; description: string }
}
