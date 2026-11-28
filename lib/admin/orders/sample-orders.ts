import type { OrderDetail, OrderListRow, OrderTab } from "@/lib/admin/orders/types"

/*
 * Admin Orders SAMPLE DATA (Stage 3A) — copied from "Admin — Orders.pdf" and
 * "Admin — Order detail.pdf", which both mark the screens "Sample data".
 * Nothing here is live, fetched or calculated; the backend replaces it later.
 *
 * Approved adjustments (final launch business rules):
 *   - The three Cash-on-delivery sample rows (#BH-1085, #BH-1080, #BH-1079) are
 *     removed (COD is disabled at launch). No row is relabelled, and no
 *     replacement payment value is invented. Seven rows remain.
 *   - Tab counts and "Showing…" are derived from these seven rows (the PDF's
 *     186 / 9 / 14 / … are not used).
 *   - #BH-1083: the list says Shipped / ₹1,640, the detail says Packed / ₹1,421.
 *     Neither is chosen: status and total are `null` → shown as pending
 *     designer confirmation.
 *   - Activity "Order confirmed — all items in stock" → "Order confirmed"
 *     (no inventory claims).
 *   - Tracking: the "Updates automatically from the courier · last checked …"
 *     line is not shown (no courier integration exists).
 *   - Shipping (₹80) and GST (12%) are sample values only, not business rules.
 */

export const ordersPage = {
  breadcrumb: "Sales / Orders",
  title: "Orders",
  exportCsv: "Export CSV",
  manualOrder: "+ Manual order",
  tabs: [
    { key: "all", label: "All" },
    { key: "new", label: "New" },
    { key: "shipped", label: "Shipped" },
    { key: "delivered", label: "Delivered" },
    { key: "return-requested", label: "Return requested" },
    { key: "returned", label: "Returned" },
    { key: "cancelled", label: "Cancelled" },
  ] satisfies { key: OrderTab; label: string }[],
  filters: {
    search: { label: "Search", placeholder: "Order #, customer name, phone, email" },
    date: { label: "Date", value: "Last 30 days" },
    payment: { label: "Payment", all: "All methods" },
    paymentStatus: { label: "Payment status", all: "Any" },
    type: { label: "Type", value: "All orders" },
  },
  columns: ["Order", "Date", "Customer", "Items", "Gift note", "Payment", "Total", "Status", "Open"],
  pendingConfirmation: "[To confirm]",
  noResults: "No sample orders match these filters.",
}

export const orderRows: OrderListRow[] = [
  { number: "#BH-1086", slug: "BH-1086", day: "Today", time: "10:52 pm", customer: "Priya R.", city: "Chennai, TN", items: "2 × 3 pillar × 2", hasGiftNote: false, paymentMethod: "UPI", paymentStatus: "Paid", total: "₹798", status: "new", hasDetail: false },
  { number: "#BH-1084", slug: "BH-1084", day: "Today", time: "2:10 pm", customer: "Meera S.", city: "Bengaluru, KA", items: "2.5 × 6 pillar", moreItems: 1, hasGiftNote: false, paymentMethod: "Card", paymentStatus: "Paid", total: "₹1,089", status: "new", hasDetail: false },
  { number: "#BH-1083", slug: "BH-1083", day: "Today", time: "11:05 am", customer: "Rahul V.", city: "Kochi, KL", items: "The Trio gift set", hasGiftNote: true, paymentMethod: "UPI", paymentStatus: "Paid", total: null, status: null, statusNote: { kind: "add-tracking" }, hasDetail: true, searchExtra: ["rahul.v@example.com", "+91 98xxx xxx21"] },
  { number: "#BH-1082", slug: "BH-1082", day: "20 Nov", time: "6:40 pm", customer: "Lakshmi N.", city: "Madurai, TN", items: "2 × 6 pillar × 3", hasGiftNote: false, paymentMethod: "UPI", paymentStatus: "Paid", total: "₹1,470", status: "shipped", statusNote: { kind: "courier" }, hasDetail: false },
  { number: "#BH-1081", slug: "BH-1081", day: "20 Nov", time: "9:15 am", customer: "Farhan A.", city: "Hyderabad, TS", items: "The Collection gift set", moreItems: 2, hasGiftNote: true, paymentMethod: "RuPay card", paymentStatus: "Paid", total: "₹3,840", status: "shipped", statusNote: { kind: "courier" }, hasDetail: false },
  { number: "#BH-1078", slug: "BH-1078", day: "18 Nov", time: "9:48 am", customer: "Sneha T.", city: "Pune, MH", items: "2 × 3 pillar", hasGiftNote: false, paymentMethod: "UPI", paymentStatus: "Refunded", total: "₹399", status: "cancelled", hasDetail: false },
  { number: "#BH-1077", slug: "BH-1077", day: "17 Nov", time: "7:12 pm", customer: "Karthik B.", city: "Trichy, TN", items: "The Duo gift set", hasGiftNote: true, paymentMethod: "UPI", paymentStatus: "Paid", total: "₹1,150", status: "delivered", statusNote: { kind: "invoice" }, hasDetail: false },
]

const bh1083: OrderDetail = {
  slug: "BH-1083",
  number: "#BH-1083",
  paymentPill: "Paid · UPI",
  placed: "Placed 21 Nov 2026, 11:05 am · from website · contains a gift note",
  progress: [
    { label: "Placed", when: "21 Nov, 11:05 am", done: true },
    { label: "Confirmed", when: "21 Nov, 11:40 am", done: true },
    { label: "Packed", when: "21 Nov, 4:15 pm", done: true },
    // Disputed between the PDFs (list: Shipped, detail: Packed) — not chosen.
    { label: "Shipped", when: null, done: false },
    { label: "Delivered", when: "Pending", done: false },
  ],
  nextStep: { action: "Mark as shipped", notify: ["Notify customer by email", "and WhatsApp"] },
  items: [
    { name: "The Trio — gift set", detail: "2 × 3, 2 × 4 and 2 × 6 in pillars · green tube", sku: "BH-SET-TRIO", qty: "1", price: "₹1,490", lineTotal: "₹1,490" },
    { name: "Hand-written note card", sku: "BH-NOTE", qty: "1", price: "₹0", lineTotal: "₹0" },
  ],
  totals: {
    subtotal: "₹1,490",
    shippingLabel: "Shipping (Standard)",
    shipping: "₹80",
    discountCode: "HIVE10",
    discount: "−₹149",
    gstLabel: "GST included (12%)",
    gst: "₹152",
  },
  giftNote: {
    meta: "Recipient: Anjali V. · Ship directly to recipient · Hide prices on slip",
    text: "“Happy housewarming, Anju! May your new home always glow. — Rahul”",
    checkLabel: "Note written and placed in the tube",
  },
  shipment: {
    courier: "[Courier partner]",
    trackingPlaceholder: "e.g. 1234567890",
    weight: "620",
    boxSize: "Medium — 3 tubes",
    tracking: [
      { label: "Label created", detail: "[Courier partner] · AWB [number]", done: true },
      { label: "Picked up from workshop", detail: "Pickup booked for 22 Nov, 11:00 am", done: false },
      { label: "In transit", detail: "Updates as it moves between hubs", done: false },
      { label: "Out for delivery", detail: "Kochi", done: false },
      { label: "Delivered", detail: "Proof of delivery saved here", done: false },
    ],
  },
  activity: [
    { text: "Marked as packed — gift note written", when: "21 Nov, 4:15 pm" },
    { text: "Order confirmed", when: "21 Nov, 11:40 am" },
    { text: "Payment captured via UPI", when: "21 Nov, 11:05 am" },
    { text: "Discount code HIVE10 applied", when: "21 Nov, 11:04 am" },
    { text: "Order placed on website", when: "21 Nov, 11:04 am" },
  ],
  customer: { name: "Rahul V.", email: "rahul.v@example.com", phone: "+91 98xxx xxx21", summary: "Registered · 4 orders · ₹4,980 spent" },
  shipTo: {
    title: "Ship to (gift recipient)",
    lines: ["Anjali V.", "12, Palm Grove Road, Kadavanthra", "Kochi, Kerala 682020", "+91 94xxx xxx08"],
    billingTitle: "Billing address",
    billing: "Same as customer’s saved address",
  },
  payment: { method: "UPI", gatewayRef: "pay_xxxxxx81", status: "Captured", refunded: "₹0" },
}

/** Only #BH-1083 has detail data in the designs. */
export const orderDetails: OrderDetail[] = [bh1083]

export function getOrderDetail(slug: string): OrderDetail | undefined {
  return orderDetails.find((order) => order.slug === slug)
}

export const orderDetailCopy = {
  breadcrumb: "Orders",
  pendingStatus: "[To confirm]",
  pendingTotal: "[Total to confirm]",
  pendingNote: "Pending designer confirmation — the Orders and Order detail designs disagree.",
  actions: ["Print invoice (GST)", "Packing slip", "Cancel order", "Refund"],
  nextStepLabel: "Next step:",
  itemsTitle: "Items",
  itemColumns: ["Product", "SKU", "Qty", "Price", "Line total"],
  subtotal: "Subtotal",
  discount: "Discount",
  totalPaid: "Total paid",
  giftTitle: "Gift note to hand-write",
  shipmentTitle: "Shipment",
  shipmentFields: { courier: "Courier", tracking: "Tracking / AWB no.", weight: "Package weight (g)", box: "Box size" },
  shipmentActions: { generate: "Generate label & book pickup", saveManual: "Save tracking manually" },
  trackingTitle: "Tracking",
  trackingActions: ["Copy tracking link", "Send update on WhatsApp"],
  reportProblem: "Report delivery problem",
  activityTitle: "Activity & internal notes",
  noteLabel: "Add a private note (customers never see this)",
  notePlaceholder: "e.g. Customer asked for delivery after 5 pm",
  saveNote: "Save note",
  customerTitle: "Customer",
  profile: "Profile →",
  whatsapp: "WhatsApp",
  edit: "Edit",
  paymentTitle: "Payment",
  paymentRows: { method: "Method", gatewayRef: "Gateway ref.", status: "Status", refunded: "Refunded" },
  cancellationTitle: "Cancellation rule",
  // The PDF's rule text is not confirmed policy (approved: placeholder).
  cancellationPlaceholder: "[Cancellation policy wording — to be confirmed]",
  viewPolicy: "View policy →",
  notFound: {
    title: "Order not found",
    text: "There is no sample order with this number. In this preview only #BH-1083 has order details.",
    back: "Back to orders",
  },
}
