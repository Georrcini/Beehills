/*
 * Admin Orders (Stage 3A) — frontend-only types for the SAMPLE data in
 * sample-orders.ts. They describe what the designs show, not a database model;
 * the real model is defined by the backend later.
 */

/** Statuses that have a designed pill colour (Admin — Orders.pdf / Order detail.pdf). */
export type OrderStatus = "new" | "shipped" | "delivered" | "return-requested" | "cancelled"

/** Status tabs on the Orders page ("Returned" has a tab but no designed pill colour). */
export type OrderTab = "all" | OrderStatus | "returned"

export type PaymentStatus = "Paid" | "Refunded"

/** The small line under a row's status pill. */
export type OrderStatusNote =
  | { kind: "add-tracking" }
  | { kind: "courier" }
  | { kind: "invoice" }

export type OrderListRow = {
  /** Displayed order number, e.g. "#BH-1086". */
  number: string
  /** URL segment for the detail page, e.g. "BH-1083". */
  slug: string
  day: string
  time: string
  customer: string
  city: string
  items: string
  /** "+N more" chip. */
  moreItems?: number
  hasGiftNote: boolean
  paymentMethod: string
  paymentStatus: PaymentStatus
  /** `null` = the PDFs disagree; shown as pending designer confirmation. */
  total: string | null
  /** `null` = the PDFs disagree; shown as pending designer confirmation. */
  status: OrderStatus | null
  statusNote?: OrderStatusNote
  /** Only orders with full sample detail (from Order detail.pdf) open a detail page. */
  hasDetail: boolean
  /** Extra searchable text that exists in the sample data (phone, email). */
  searchExtra?: string[]
}

export type ProgressStep = {
  label: string
  /** Time text, "Pending", or `null` when pending designer confirmation. */
  when: string | null
  done: boolean
}

export type OrderItem = { name: string; detail?: string; sku: string; qty: string; price: string; lineTotal: string }

export type TrackingStep = { label: string; detail: string; done: boolean }

export type ActivityEntry = { text: string; when: string }

export type OrderDetail = {
  slug: string
  number: string
  paymentPill: string
  placed: string
  progress: ProgressStep[]
  nextStep: { action: string; notify: string[] }
  items: OrderItem[]
  totals: {
    subtotal: string
    shippingLabel: string
    shipping: string
    discountCode: string
    discount: string
    gstLabel: string
    gst: string
  }
  giftNote: { meta: string; text: string; checkLabel: string }
  shipment: {
    courier: string
    trackingPlaceholder: string
    weight: string
    boxSize: string
    tracking: TrackingStep[]
  }
  activity: ActivityEntry[]
  customer: { name: string; email: string; phone: string; summary: string }
  shipTo: { title: string; lines: string[]; billingTitle: string; billing: string }
  payment: { method: string; gatewayRef: string; status: string; refunded: string }
}
