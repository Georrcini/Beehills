import { StarRating } from "@/components/ui/star-rating"
import { UnavailableButton } from "@/components/site/unavailable-button"
import { productContent } from "@/lib/content/product"
import type { ReviewData, ReviewSummary } from "@/lib/data/product-detail"

/*
 * Reviews: heading + rating summary + approved reviews, or the designed empty
 * panel. "Write a review" is disabled — there is no review submission backend.
 */
const dateFormatter = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" })

export function ProductReviews({ reviews, summary }: { reviews: ReviewData[]; summary: ReviewSummary }) {
  const copy = productContent.reviews
  const hasReviews = reviews.length > 0 && summary.average !== null

  return (
    <section className="container-site pt-[131px]" aria-labelledby="reviews-title">
      <div className="flex items-end justify-between gap-6">
        <div>
          <h2 id="reviews-title" className="font-heading text-[44px] leading-[1.1] text-forest">
            {copy.title}
          </h2>
          <p className="mt-[14px] flex items-center gap-2 text-[14px] text-ink-muted">
            <StarRating rating={hasReviews ? summary.average : null} className="text-[13px] text-ink-muted" />
            <span>{hasReviews ? copy.summary(summary.average!, summary.count) : copy.noReviews}</span>
          </p>
        </div>
        <UnavailableButton variant="secondary" label={copy.writeReview} className="h-[46px] px-6">
          {copy.writeReview}
        </UnavailableButton>
      </div>

      {hasReviews ? (
        <ul className="mt-7 grid grid-cols-3 gap-4">
          {reviews.map((review) => (
            <li key={review.id} className="flex flex-col rounded-card bg-surface p-6">
              <StarRating rating={review.rating} className="text-[14px] text-star" />
              {review.title && <h3 className="mt-3 text-[16px] font-semibold text-ink">{review.title}</h3>}
              <p className="mt-2 flex-1 text-[14.5px] leading-[1.6] whitespace-pre-line text-ink-muted">
                {review.comment}
              </p>
              <p className="mt-4 text-[13px] text-ink-muted">
                {review.authorName ?? copy.anonymousName} · {dateFormatter.format(new Date(review.createdAt))}
                {review.verifiedPurchase && <span className="text-forest"> · {copy.verifiedPurchase}</span>}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-8 flex h-[144px] flex-col items-center justify-center rounded-card border border-dashed border-hairline-strong bg-surface text-center">
          <p className="text-[15px] font-medium text-ink">{copy.emptyTitle}</p>
          {copy.emptyBody && <p className="mt-2.5 text-[13.5px] text-ink-muted">{copy.emptyBody}</p>}
        </div>
      )}
    </section>
  )
}
