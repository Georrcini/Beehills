/**
 * Turns stored cart lines into what the cart page and header show.
 *
 * Pure (no Prisma, no Next.js) so it can be tested in isolation. Rules:
 *
 *   unavailable  product or size no longer ACTIVE, or no InventoryBalance row
 *                → "No longer available"
 *   out of stock available (onHand − reserved) is 0 or less
 *                → "Currently out of stock"
 *   limited      stored quantity is above min(max line quantity, available)
 *                → "Only N available"; the stepper is capped at N
 *   available    everything else
 *
 * Unavailable and out-of-stock lines count as 0 units and add nothing to the
 * subtotal. A limited line counts only the units that are available. Stored
 * quantities are never changed here — reading the cart never writes.
 */
export type CartLineIssue =
  | { kind: "unavailable" }
  | { kind: "out_of_stock" }
  | { kind: "limited"; limit: number }

export type CartLineSource = {
  id: string
  quantity: number
  variant: {
    id: string
    name: string
    price: number
    active: boolean
    /** onHand − reserved, or null when there is no InventoryBalance row. */
    available: number | null
  }
  product: {
    name: string
    slug: string
    active: boolean
    isCandle: boolean
    image: { src: string; alt: string } | null
  }
}

export type CartLineView = {
  id: string
  variantId: string
  /** "Pillar Candle · 2 × 3 in" — product name and selected size only. */
  title: string
  /** Product page link, or null when the product is no longer on sale. */
  href: string | null
  image: { src: string; alt: string } | null
  /** Stored quantity. */
  quantity: number
  /** Highest quantity the stepper allows (0 when the line cannot be bought). */
  maxQuantity: number
  /** Units counted in the cart total and header count. */
  countedUnits: number
  unitPrice: number
  /** Price of the counted units, in the stored unit. */
  lineAmount: number
  issue: CartLineIssue | null
}

export type CartView = {
  lines: CartLineView[]
  /** Total available units (header badge and "Your cart (N)"). */
  itemCount: number
  /** Sum of available lines, in the stored price unit (never converted). */
  subtotal: number
  hasIssues: boolean
}

/** Candle sizes are stored as "2 × 3"; the design shows them in inches. */
export function sizeLabel(variantName: string, isCandle: boolean): string {
  const name = variantName.trim()
  return isCandle && !/\bin\.?$/i.test(name) ? `${name} in` : name
}

export function buildCartView(sources: CartLineSource[], maxLineQuantity: number): CartView {
  const lines = sources.map((source): CartLineView => {
    const { variant, product } = source
    const sellable = variant.active && product.active && variant.available !== null
    const limit = sellable ? Math.max(0, Math.min(maxLineQuantity, variant.available ?? 0)) : 0

    let issue: CartLineIssue | null = null
    if (!sellable) issue = { kind: "unavailable" }
    else if (limit < 1) issue = { kind: "out_of_stock" }
    else if (source.quantity > limit) issue = { kind: "limited", limit }

    const countedUnits = issue === null ? source.quantity : issue.kind === "limited" ? issue.limit : 0

    return {
      id: source.id,
      variantId: variant.id,
      title: `${product.name} · ${sizeLabel(variant.name, product.isCandle)}`,
      href: product.active ? `/shop/${product.slug}` : null,
      image: product.image,
      quantity: source.quantity,
      maxQuantity: limit,
      countedUnits,
      unitPrice: variant.price,
      lineAmount: variant.price * countedUnits,
      issue,
    }
  })

  return {
    lines,
    itemCount: lines.reduce((sum, line) => sum + line.countedUnits, 0),
    subtotal: lines.reduce((sum, line) => sum + line.lineAmount, 0),
    hasIssues: lines.some((line) => line.issue !== null),
  }
}
