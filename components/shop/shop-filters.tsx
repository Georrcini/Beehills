import Link from "next/link"

import { chipVariants } from "@/components/ui/chip"
import { SortSelect } from "@/components/shop/sort-select"
import type { ShopCategory } from "@/lib/data/products"
import { COMING_SOON_FILTER, shopContent, type ShopSort } from "@/lib/content/shop"
import { siteContent } from "@/lib/content/site-content"
import { shopHref } from "@/lib/shop-filters"

/*
 * Filter chips (URL-driven links) + item count + sort control.
 *
 * Category chips come from active Category records. While the database has
 * none, the design's chip labels are shown disabled ("coming soon") so the
 * row keeps its designed shape without inventing categories.
 */
type ShopFiltersProps = {
  categories: ShopCategory[]
  category: string | null
  sort: ShopSort
  /** null hides the count (e.g. while design preview cards are shown). */
  itemCount: number | null
}

export function ShopFilters({ categories, category, sort, itemCount }: ShopFiltersProps) {
  const { filters } = shopContent
  const comingSoonNote = siteContent.comingSoon.toLowerCase()

  const chipLink = (label: string, value: string | null) => {
    const active = category === value
    return (
      <li key={value ?? "all"}>
        <Link
          href={shopHref({ category: value, sort })}
          scroll={false}
          aria-current={active ? "true" : undefined}
          className={chipVariants({ variant: "filter", active })}
        >
          {label}
        </Link>
      </li>
    )
  }

  return (
    <div className="mt-12 flex items-center justify-between gap-6">
      <nav aria-label="Filter products by category">
        <ul className="flex flex-wrap items-center gap-2.5">
          {chipLink(filters.allLabel, null)}
          {categories.length > 0
            ? categories.map((entry) => chipLink(entry.name, entry.slug))
            : filters.designCategoryLabels.map((label) => (
                <li key={label}>
                  <span
                    className={chipVariants({ variant: "filter", className: "cursor-not-allowed hover:bg-transparent" })}
                    title={`${label} — ${comingSoonNote}`}
                  >
                    {label}
                    <span className="sr-only"> ({comingSoonNote})</span>
                  </span>
                </li>
              ))}
          {chipLink(filters.comingSoonLabel, COMING_SOON_FILTER)}
        </ul>
      </nav>

      <div className="flex shrink-0 items-center gap-4">
        {itemCount !== null && (
          <p className="text-[13.5px] text-ink-muted" aria-live="polite">
            {itemCount} {itemCount === 1 ? "item" : "items"}
          </p>
        )}
        <SortSelect category={category} sort={sort} />
      </div>
    </div>
  )
}
