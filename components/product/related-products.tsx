import { cn } from "cn"

import { ProductCard, type ProductCardProps } from "@/components/shop/product-card"
import { productContent } from "@/lib/content/product"

/*
 * Row of four product cards. Hidden when there are none.
 *   Product page — "You may also like" (default cards)
 *   Cart         — "Complete the glow" (compact cards, italic accent)
 */
type RelatedProductsProps = {
  items: (ProductCardProps & { id: string })[]
  title?: React.ReactNode
  cardSize?: "default" | "compact"
  className?: string
  listClassName?: string
}

export function RelatedProducts({
  items,
  title = productContent.related.title,
  cardSize = "default",
  className = "pt-[123px]",
  listClassName = "mt-[33px]",
}: RelatedProductsProps) {
  if (items.length === 0) return null

  return (
    <section className={cn("container-site", className)} aria-labelledby="related-title">
      <h2 id="related-title" className="font-heading text-[44px] leading-[1.1] text-forest">
        {title}
      </h2>
      <ul className={cn("grid grid-cols-4 gap-4", listClassName)}>
        {items.map(({ id, ...card }) => (
          <li key={id}>
            <ProductCard labelAlign="end" size={cardSize} {...card} />
          </li>
        ))}
      </ul>
    </section>
  )
}
