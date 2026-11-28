/*
 * Admin dashboard SAMPLE DATA (Admin — Dashboard.pdf), Admin Stage 2.
 *
 * Every value below is copied from the designer's PDF (which itself marks the
 * screen "Sample data"). None of it is live, fetched or calculated from the
 * store, and it must be replaced by real data when each module is built.
 *
 * Removed under the final launch business rules (Stage 2), not invented over:
 *   - COD: the "Cash on delivery" card (remittance, collected today, refused at
 *     door), the "How customers paid" split (UPI / COD / Cards) and the two
 *     COD-paid sample orders (#1085, #1082) in Today's dispatch. No replacement
 *     payment percentages are shown.
 *   - The "Waitlists" card (stock waitlists / restock notifications).
 * "2 products out of stock" stays as a manual product-availability alert
 * (Available / Out of stock is set by hand in the future Products module),
 * not an inventory calculation.
 */

export const header = {
  date: "Saturday, 21 November",
  sampleTag: "Sample data",
  greeting: "Good evening,",
  adminName: "[Admin name]",
  searchPlaceholder: "Search orders, customers",
  searchShortcut: "⌘K",
  primaryAction: "Process 12 orders",
}

export const priorities = {
  title: "5 things need you today",
  note: "Next courier pickup at 2:30 PM — pack before then.",
  /** Two rows exactly as laid out in the PDF. `link` items carry the PDF's arrow. */
  rows: [
    [
      { count: "3", label: "late dispatches", tone: "honey", link: true },
      { count: "9", label: "new orders to accept", tone: "forest", link: false },
      { count: "2", label: "products out of stock", tone: "forest", link: false },
    ],
    [
      { count: "3", label: "returns to review", tone: "forest", link: false },
      { count: "4", label: "enquiries · 2 corporate", tone: "forest", link: false },
    ],
  ],
} as const

export const kpis = [
  { label: "Revenue", period: "7 days", value: "₹48.6k", delta: "12%", direction: "up", note: "vs previous 7 days", highlight: false },
  { label: "Orders", period: "7 days", value: "64", delta: "8", direction: "up", note: "vs previous 7 days", highlight: false },
  { label: "Open returns", period: "now", value: "3", delta: "1", direction: "down", note: "fewer than last week", highlight: false },
  { label: "Avg. order value", period: "7 days", value: "₹1,142", delta: "6%", direction: "up", note: "vs previous 7 days", highlight: true },
] as const

export const pipeline = {
  title: "Order pipeline",
  subtitle: "Every order from checkout to doorstep",
  /** Only the 7-day figures exist in the PDF; the other periods stay disabled. */
  periods: [
    { label: "7 days", available: true },
    { label: "30 days", available: false },
    { label: "Quarter", available: false },
  ],
  stages: [
    { label: "New", count: "9", note: "To accept", tone: "honey", alert: false },
    { label: "Confirmed", count: "12", note: "3 late to dispatch", tone: "neutral", alert: true },
    { label: "Packed", count: "4", note: "Ready for pickup", tone: "neutral", alert: false },
    { label: "Shipped", count: "18", note: "In transit", tone: "neutral", alert: false },
    { label: "Delivered", count: "150", note: "Done", tone: "forest", alert: false },
  ],
} as const

export type DispatchStatus = "new" | "late" | "packed" | "shipped"

export type DispatchOrder = {
  id: string
  placed: string
  customer: string
  items: string
  payment: string
  status: DispatchStatus
  statusLabel: string
  nextStep: string
  nextStepStyle: "primary" | "outline"
}

export const dispatch = {
  title: "Today’s dispatch",
  subtitle: "Pack and hand over before the next pickup",
  pickupLabel: "Courier pickup",
  pickups: [
    { time: "11:00 AM", state: "past" },
    { time: "2:30 PM · next", state: "next" },
    { time: "5:00 PM", state: "later" },
  ],
  filters: [
    { key: "all", label: "All" },
    { key: "new", label: "New" },
    { key: "late", label: "Late" },
    { key: "packed", label: "Packed" },
    { key: "shipped", label: "Shipped" },
  ],
  columns: { order: "Order", customer: "Customer & items", payment: "Payment", status: "Status", next: "Next step" },
  /** The PDF's rows without the two COD-paid orders (#1085, #1082). */
  orders: [
    { id: "#1086", placed: "10 min ago", customer: "Priya R.", items: "2 × 3 in pillar ×2 · Chennai", payment: "UPI", status: "new", statusLabel: "New", nextStep: "Accept", nextStepStyle: "primary" },
    { id: "#1084", placed: "2:10 pm", customer: "Meera S.", items: "2.5 × 6 in pillar · Bengaluru", payment: "Card", status: "late", statusLabel: "Late · processing", nextStep: "Mark packed", nextStepStyle: "primary" },
    { id: "#1083", placed: "11:05 am", customer: "Rahul V.", items: "The Trio · gift note · Kochi", payment: "UPI", status: "packed", statusLabel: "Packed", nextStep: "Print label", nextStepStyle: "outline" },
  ] satisfies DispatchOrder[],
  viewAll: "View all 12 orders awaiting dispatch →",
}

export const revenue = {
  title: "Revenue",
  subtitle: "Last 14 days, by day",
  total: "₹48,600",
  delta: "12% vs previous 7 days",
  /** Bar heights as a fraction of the chart, measured from the PDF (no ₹ values exist for single days). */
  bars: [0.419, 0.577, 0.486, 0.658, 0.517, 0.775, 0.639, 0.718, 0.536, 0.804, 0.878, 0.696, 0.856, 1],
  axis: { start: "8 Nov", middle: "14 Nov", middleIndex: 6, end: "Today" },
  legend: { previous: "Previous days", today: "Today" },
}

export const bestSellers = {
  title: "Best sellers",
  subtitle: "Units sold, last 7 days",
  link: "Reports",
  items: [
    { name: "2 × 3 in pillar", units: "38" },
    { name: "The Duo gift set", units: "21" },
    { name: "2 × 6 in pillar", units: "19" },
    { name: "2.5 × 6 in pillar", units: "14" },
  ],
}
