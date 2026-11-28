import { cn } from "cn"

/*
 * Display-only five-star rating (★★★★★) as drawn in the PDF references.
 * When `rating` is null (no approved reviews yet) all stars render in the
 * neutral ink tone, matching the placeholder state in the design.
 */
type StarRatingProps = {
  rating?: number | null
  className?: string
}

function StarRating({ rating = null, className }: StarRatingProps) {
  const filled = rating === null ? 5 : Math.round(Math.max(0, Math.min(5, rating)))
  const label =
    rating === null ? "No ratings yet" : `Rated ${rating.toFixed(1)} out of 5`

  return (
    <span
      role="img"
      aria-label={label}
      className={cn("inline-flex tracking-[0.08em] text-ink", className)}
    >
      {Array.from({ length: 5 }, (_, index) => (
        <span key={index} aria-hidden className={index < filled ? undefined : "opacity-30"}>
          ★
        </span>
      ))}
    </span>
  )
}

export { StarRating }
