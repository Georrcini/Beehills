import Image from "next/image"
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react"
import { cn } from "cn"

import { UnavailableButton } from "@/components/site/unavailable-button"
import type { StaticImage } from "@/lib/content/images"

/*
 * Testimonial panel: overlapping avatars (centre highlighted with a honey ring),
 * stars, quote, attribution and ←/→ controls.
 *
 * Only one testimonial exists (the design's marked dummy review), so the
 * carousel controls are rendered but disabled until real reviews are added.
 */
type TestimonialCarouselProps = {
  quoteLines: readonly string[]
  attribution: string
  avatars: readonly StaticImage[]
  className?: string
}

export function TestimonialCarousel({ quoteLines, attribution, avatars, className }: TestimonialCarouselProps) {
  return (
    <figure
      className={cn(
        "flex h-[579px] flex-col items-center rounded-panel bg-surface pt-[93px] text-center",
        className
      )}
    >
      <div className="flex items-center" aria-hidden>
        {avatars.map((avatar, index) => {
          const isCentre = index === 1
          return (
            <div
              key={avatar.src}
              className={cn(
                "relative overflow-hidden rounded-full",
                isCentre
                  ? "z-10 size-[68px] border-[3px] border-honey"
                  : "size-[54px] border-2 border-hairline",
                index > 0 && "-ml-[18px]"
              )}
            >
              <Image src={avatar.src} alt="" fill sizes="68px" className="object-cover object-[50%_18%]" />
            </div>
          )
        })}
      </div>

      <p className="mt-[26px] text-[18px] leading-none tracking-[0.3em] text-star" aria-label="5 out of 5 stars">
        ★★★★★
      </p>

      <blockquote className="mt-[34px] font-heading text-[32px] leading-[1.31] text-forest">
        {quoteLines.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </blockquote>

      <figcaption className="mt-[23px] text-[13px] whitespace-pre text-ink-muted">{attribution}</figcaption>

      <div className="mt-[30px] flex gap-[9px]">
        <UnavailableButton
          variant="outline"
          size="icon-lg"
          label="Previous testimonial"
          className="border-hairline text-ink"
        >
          <ArrowLeftIcon className="size-4" strokeWidth={1.75} />
        </UnavailableButton>
        <UnavailableButton variant="default" size="icon-lg" label="Next testimonial">
          <ArrowRightIcon className="size-4" strokeWidth={1.75} />
        </UnavailableButton>
      </div>
    </figure>
  )
}
