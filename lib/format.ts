/**
 * Price formatting for the storefront — the single place that knows how
 * ProductVariant.price (an Int) maps to rupees.
 *
 * UNIT STATUS: NOT CONFIRMED.
 * - The init migration header (prisma/migrations/20261111000000_init) says
 *   "Monetary amounts are stored as integer paise (INR)".
 * - No product-entry code exists yet and the database holds no variants, so
 *   that note cannot be checked against real data.
 *
 * Until the owner confirms the unit, `PRICE_UNIT_CONFIRMED` stays false and
 * every storefront price renders the design placeholder instead of a number
 * that might be wrong by ×100. Stored values are never converted or altered.
 *
 * Once confirmed: set MINOR_UNITS_PER_RUPEE (100 for paise, 1 for rupees) and
 * PRICE_UNIT_CONFIRMED = true. Nothing else needs to change.
 */
const PRICE_UNIT_CONFIRMED = false
const MINOR_UNITS_PER_RUPEE = 100

/** Design placeholder shown wherever a price is not (yet) displayable. */
export const PRICE_PLACEHOLDER = "[₹ PRICE]"

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

/**
 * Label for a stored amount, or the placeholder when unknown/unconfirmed.
 * `placeholder` lets a design label its own slot (e.g. the cart's "[₹ TOTAL]").
 */
export function formatPrice(
  storedAmount: number | null | undefined,
  placeholder: string = PRICE_PLACEHOLDER
): string {
  if (!PRICE_UNIT_CONFIRMED || storedAmount == null) return placeholder
  return inrFormatter.format(storedAmount / MINOR_UNITS_PER_RUPEE)
}
