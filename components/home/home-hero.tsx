import Image from "next/image"
import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { homeContent } from "@/lib/content/home"

/*
 * Hero: giant BeeHills® wordmark with tagline + CTA, then the 640px hero photo
 * with its "Filmed in the Western Ghats" tag. The wordmark is sized in
 * container units (236px at the 1360px content width) so it keeps the design
 * proportion between 1280 and 1440.
 */
export function HomeHero() {
  const { hero } = homeContent

  return (
    <section className="container-site @container pt-2">
      <div className="flex items-end justify-between">
        <h1 className="font-heading text-[17.353cqw] leading-[0.86] tracking-[-0.03em] whitespace-nowrap text-forest">
          {hero.wordmark}
          <span className="font-sans text-[2.206cqw] tracking-normal">®</span>
        </h1>
        <div className="flex w-[290px] shrink-0 flex-col items-start gap-4 pb-[26px]">
          <p className="text-[15px] leading-[1.5] font-medium text-ink">{hero.tagline}</p>
          <Link href={hero.cta.href} className={buttonVariants({ variant: "secondary" })}>
            <span className="whitespace-pre">{hero.cta.label}</span>
          </Link>
        </div>
      </div>

      <div className="relative mt-7 aspect-[1360/640] overflow-hidden rounded-panel bg-placeholder">
        <Image
          src={hero.image.src}
          alt={hero.image.alt}
          fill
          preload
          sizes="(min-width: 1440px) 1360px, 100vw"
          className="object-cover"
        />
        <p className="absolute bottom-[26px] left-6 flex items-center gap-2.5 rounded-full bg-cream/94 px-[18px] py-2.5 text-[13px] font-semibold text-ink">
          <span aria-hidden className="size-2 rounded-full bg-forest" />
          {hero.tag}
        </p>
      </div>
    </section>
  )
}
