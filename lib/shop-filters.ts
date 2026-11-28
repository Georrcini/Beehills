/**
 * Shop URL state: `/shop?category=<slug>&sort=<sort>`.
 *
 *   category — an active Category slug, or COMING_SOON_FILTER for the static
 *              "Coming soon" tiles. Absent = all products.
 *   sort     — one of ShopSort; absent = "featured".
 *
 * Pure helpers only (no data access) so the same rules apply to links, the
 * sort control and the server-rendered grid.
 */
import type { ShopProduct } from "@/lib/data/products"
import { shopContent, type ShopSort } from "@/lib/content/shop"

export type ShopSearchParams = Record<string, string | string[] | undefined>

export const DEFAULT_SORT: ShopSort = "featured"

const SORT_VALUES = new Set<string>(shopContent.sort.options.map((option) => option.value))

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

export function parseShopParams(params: ShopSearchParams): { category: string | null; sort: ShopSort } {
  const category = firstValue(params.category)?.trim() || null
  const sort = firstValue(params.sort)
  return {
    category,
    sort: sort && SORT_VALUES.has(sort) ? (sort as ShopSort) : DEFAULT_SORT,
  }
}

/** Builds a Shop URL, omitting defaults so "All · Featured" stays plain `/shop`. */
export function shopHref({ category, sort }: { category: string | null; sort: ShopSort }): string {
  const query = new URLSearchParams()
  if (category) query.set("category", category)
  if (sort !== DEFAULT_SORT) query.set("sort", sort)
  const search = query.toString()
  return search ? `/shop?${search}` : "/shop"
}

/* Products without an active variant have no price and always sort last. */
function byPrice(direction: 1 | -1) {
  return (a: ShopProduct, b: ShopProduct) => {
    if (a.fromPrice === null) return b.fromPrice === null ? 0 : 1
    if (b.fromPrice === null) return -1
    return (a.fromPrice - b.fromPrice) * direction
  }
}

/**
 * "featured" keeps the catalogue order (earliest-created first — the schema
 * has no featured flag). Price sorting compares stored integers, so it is
 * correct whatever the stored unit turns out to be.
 */
export function sortProducts(products: ShopProduct[], sort: ShopSort): ShopProduct[] {
  const sorted = [...products]
  switch (sort) {
    case "newest":
      return sorted.sort((a, b) => b.createdAt - a.createdAt)
    case "price-asc":
      return sorted.sort(byPrice(1))
    case "price-desc":
      return sorted.sort(byPrice(-1))
    default:
      return sorted
  }
}
