import { MountainIcon } from "lucide-react"

import { StarRating } from "@/components/ui/star-rating"
import { SelectedPrice } from "@/components/product/product-selection"
import { productContent, type ProductKind } from "@/lib/content/product"
import type { ProductVariantData, ReviewSummary } from "@/lib/data/product-detail"

/* Origin badge (candles), name, rating line, price + tax note, description. */
export function ProductSummary({
  name,
  description,
  kind,
  variants,
  reviewSummary,
}: {
  name: string
  description: string | null
  kind: ProductKind
  variants: ProductVariantData[]
  reviewSummary: ReviewSummary
}) {
  const hasReviews = reviewSummary.count > 0 && reviewSummary.average !== null

  return (
    <div>
      {kind === "candle" && (
        <p className="inline-flex h-[33px] items-center gap-[9px] rounded-full border border-hairline bg-surface px-4 text-[12.5px] font-semibold text-forest">
          <MountainIcon className="size-3.5" strokeWidth={2.25} aria-hidden />
          {productContent.originBadge}
        </p>
      )}

      <h1 className="mt-8 font-heading text-[60px] leading-[1.1] text-forest first:mt-0">{name}</h1>

      <p className="mt-[19px] flex items-center gap-2.5 text-[13.5px] text-ink-muted">
        <StarRating rating={hasReviews ? reviewSummary.average : null} className="text-[13.5px] text-ink-muted" />
        <span>
          {hasReviews
            ? productContent.rating.summary(reviewSummary.average!, reviewSummary.count)
            : productContent.rating.noReviews}
        </span>
      </p>

      <div className="mt-[28px] flex items-baseline gap-3">
        <SelectedPrice variants={variants} className="text-[28px] leading-none font-bold text-forest" />
        <p className="text-[13px] text-ink-muted">{productContent.priceNote}</p>
      </div>

      {description && (
        <p className="mt-[27px] text-[15.5px] leading-[25px] whitespace-pre-line text-ink-muted">{description}</p>
      )}
    </div>
  )
}
