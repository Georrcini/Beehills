import Image from "next/image"
import Link from "next/link"
import { PlusIcon } from "lucide-react"
import { cn } from "cn"

import { Badge } from "@/components/ui/badge"
import { UnavailableButton } from "@/components/site/unavailable-button"

/*
 * Product card: full-bleed photo, optional forest badge, honey quick-add "+"
 * and a cream label with name, subtitle and price. When `href` is set the whole
 * card links to the product page.
 *
 *   default — homepage "Signature candles" (328 × 440 at 1440)
 *   lg      — Shop grid (440 × 540 at 1440, 20px name, price aligned to the
 *             subtitle baseline)
 *   compact — Cart "Complete the glow" (328 × 390, 48px label with name and
 *             price on one row, no badge or quick add — as in the Cart PDF)
 *
 * Quick add is disabled until cart operations ship (Stage 5).
 */
export type ProductCardProps = {
  name: string
  subtitle?: string | null
  priceLabel: string
  image: { src: string; alt: string } | null
  badge?: string | null
  href?: string | null
  size?: "default" | "lg" | "compact"
  /** Default-size label: price centred (homepage) or on the subtitle row (product page). */
  labelAlign?: "center" | "end"
  sizes?: string
  className?: string
}

export function ProductCard({
  name,
  subtitle,
  priceLabel,
  image,
  badge,
  href,
  size = "default",
  labelAlign = "center",
  sizes = size === "lg" ? "(min-width: 1440px) 440px, 31vw" : "(min-width: 1440px) 328px, 23vw",
  className,
}: ProductCardProps) {
  const isLarge = size === "lg"
  const isCompact = size === "compact"
  const isRemote = image ? /^https?:\/\//.test(image.src) : false

  return (
    <article
      className={cn(
        "relative w-full overflow-hidden rounded-card bg-placeholder",
        isLarge ? "aspect-[440/540]" : isCompact ? "aspect-[328/390]" : "aspect-[328/440]",
        className
      )}
    >
      {image && (
        <Image
          src={image.src}
          alt={image.alt}
          fill
          sizes={sizes}
          // Remote (database) images are served as-is until their host is
          // verified and added to next.config images.remotePatterns.
          unoptimized={isRemote}
          className="object-cover"
        />
      )}

      {badge && !isCompact && <Badge className="absolute top-3.5 left-3.5">{badge}</Badge>}

      {!isCompact && (
        <UnavailableButton
          variant="secondary"
          size="icon"
          label={`Add ${name} to cart`}
          wrapperClassName="absolute top-3.5 right-3.5 z-10"
        >
          <PlusIcon className="size-5" strokeWidth={1.75} />
        </UnavailableButton>
      )}

      <div
        className={cn(
          "absolute flex justify-between gap-3 rounded-inner bg-cream/95",
          isCompact ? "inset-x-3 bottom-3 h-12 items-center px-3.5" : "inset-x-3.5 bottom-3.5 px-4",
          isCompact
            ? null
            : isLarge
              ? "items-end pt-[15px] pb-[13px]"
              : labelAlign === "end"
                ? "items-end py-3.5"
                : "items-center py-3.5"
        )}
      >
        <div className={cn("flex min-w-0 flex-col", isLarge ? "gap-[5px]" : "gap-0.5")}>
          <h3
            className={cn(
              "truncate font-heading text-ink",
              isLarge ? "text-[20px] leading-[1.25]" : isCompact ? "text-[17px] leading-[1.3]" : "text-[18px] leading-[1.3]"
            )}
          >
            {href ? (
              <Link href={href} className="after:absolute after:inset-0 after:content-['']">
                {name}
              </Link>
            ) : (
              name
            )}
          </h3>
          {subtitle && !isCompact && <p className="truncate text-[12.5px] text-ink-muted">{subtitle}</p>}
        </div>
        <p className={cn("shrink-0 font-bold text-ink", isCompact ? "text-[13.5px]" : "text-[14px]")}>{priceLabel}</p>
      </div>
    </article>
  )
}
