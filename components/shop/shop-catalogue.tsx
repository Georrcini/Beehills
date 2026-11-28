import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { ComingSoonCard } from "@/components/shop/coming-soon-card"
import { ProductCard } from "@/components/shop/product-card"
import { ShopFilters } from "@/components/shop/shop-filters"
import { getShopCatalogue, getShopCategories } from "@/lib/data/products"
import { COMING_SOON_FILTER, shopContent } from "@/lib/content/shop"
import { formatPrice } from "@/lib/format"
import { DEFAULT_SORT, parseShopParams, shopHref, sortProducts, type ShopSearchParams } from "@/lib/shop-filters"

/*
 * The URL-dependent part of the Shop page (filters, count, grid). Rendered
 * behind <Suspense> so the rest of the page stays in the static shell.
 *
 *   /shop                         active products + coming-soon tiles
 *   /shop?category=<slug>         products in that active category
 *   /shop?category=coming-soon    coming-soon tiles only
 *   &sort=newest|price-asc|price-desc
 *
 * While the catalogue has no ACTIVE products, the unfiltered view shows the
 * design's six preview cards (see shopContent.placeholderProducts); they are
 * not counted, filtered or sorted.
 */
export async function ShopCatalogue({ searchParams }: { searchParams: Promise<ShopSearchParams> }) {
  const { category, sort } = parseShopParams(await searchParams)
  const [products, categories] = await Promise.all([getShopCatalogue(), getShopCategories()])
  const { comingSoon, placeholderProducts, emptyState } = shopContent

  const isComingSoonView = category === COMING_SOON_FILTER
  const visibleProducts = isComingSoonView
    ? []
    : sortProducts(
        category ? products.filter((product) => product.categorySlugs.includes(category)) : products,
        sort
      )
  const showPlaceholders = products.length === 0 && category === null
  const showComingSoon = category === null || isComingSoonView
  const isEmpty = !showPlaceholders && !showComingSoon && visibleProducts.length === 0
  const itemCount = showPlaceholders
    ? null
    : visibleProducts.length + (showComingSoon ? comingSoon.items.length : 0)

  return (
    <>
      <ShopFilters categories={categories} category={category} sort={sort} itemCount={itemCount} />

      <h2 className="sr-only">Products</h2>
      {isEmpty ? (
        <div className="mt-7 flex flex-col items-center rounded-card bg-surface px-10 py-24 text-center">
          <p className="font-heading text-[30px] text-forest">{emptyState.title}</p>
          <p className="mt-2 text-[15.5px] text-ink-muted">{emptyState.body}</p>
          <Link
            href={shopHref({ category: null, sort: DEFAULT_SORT })}
            scroll={false}
            className={buttonVariants({ variant: "outline", className: "mt-6 h-12 px-6" })}
          >
            {emptyState.cta}
          </Link>
        </div>
      ) : (
        <ul className="mt-7 grid grid-cols-3 gap-5">
          {visibleProducts.map((product) => (
            <li key={product.id}>
              <ProductCard
                size="lg"
                name={product.name}
                href={product.href}
                image={product.image}
                priceLabel={formatPrice(product.fromPrice)}
              />
            </li>
          ))}
          {showPlaceholders &&
            placeholderProducts.map((product, index) => (
              <li key={`${product.name}-${index}`} data-placeholder="design-preview">
                <ProductCard
                  size="lg"
                  name={product.name}
                  subtitle={product.subtitle}
                  priceLabel={product.price}
                  badge={product.badge}
                  image={product.image}
                />
              </li>
            ))}
          {showComingSoon &&
            comingSoon.items.map((item) => (
              <li key={item.title}>
                <ComingSoonCard title={item.title} body={item.body} />
              </li>
            ))}
        </ul>
      )}
    </>
  )
}

/* Fallback with the catalogue's footprint so the page does not jump when it streams in. */
export function ShopCatalogueFallback() {
  return (
    <div aria-busy className="animate-pulse">
      <div className="mt-12 flex h-[42px] items-center gap-2.5">
        {[57, 125, 137, 97, 127].map((width) => (
          <span key={width} className="h-[42px] rounded-full bg-placeholder-2" style={{ width }} />
        ))}
      </div>
      <div className="mt-7 grid grid-cols-3 gap-5">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="aspect-[440/540] rounded-card bg-placeholder-2" />
        ))}
      </div>
      <span className="sr-only">Loading products…</span>
    </div>
  )
}
