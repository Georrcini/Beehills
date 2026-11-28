import Image from "next/image"
import Link from "next/link"
import { XIcon } from "lucide-react"
import { cn } from "cn"

import { buttonVariants } from "@/components/ui/button"
import { chipVariants } from "@/components/ui/chip"
import { ImagePlaceholder } from "@/components/ui/image-placeholder"
import { processContent } from "@/lib/content/process"

/*
 * "Our process" sections (04 Our Process.pdf, 1440 desktop). Static content
 * from lib/content/process.ts — no data fetching.
 */

/** Full-width hero photo (1360 × 618). */
export function ProcessHeroPhoto() {
  const { image } = processContent.hero
  return (
    <div data-anchor="process-hero" className="container-site mt-[49px]">
      <div className="relative h-[618px] overflow-hidden rounded-card">
        <Image src={image.src} alt={image.alt} fill priority sizes="(min-width: 1440px) 1360px, 100vw" className="object-cover" />
      </div>
    </div>
  )
}

/** Four stat cards: 1 region · 3 ingredients · 0 fragrance · 100% handcrafted. */
export function ProcessStats() {
  return (
    <ul aria-label="Beehills in numbers" className="container-site mt-[72px] grid grid-cols-4 items-start gap-5">
      {processContent.stats.map((stat) => (
        <li key={stat.label} className="rounded-[20px] bg-surface px-7 pt-[39px] pb-[30px]">
          <p className="font-heading text-[64px] leading-[0.75] text-forest">{stat.value}</p>
          <p className="mt-[36px] text-[15px] leading-[1.2] font-bold text-ink">{stat.label}</p>
          <p className="mt-[7px] text-[14px] leading-[1.5] text-ink-muted">{stat.body}</p>
        </li>
      ))}
    </ul>
  )
}

/** Six steps, photo and text alternating sides (640px columns, 80px gap). */
export function ProcessSteps() {
  return (
    <ol aria-label="How a Beehills candle is made" className="container-site mt-[96px] flex flex-col gap-24">
      {processContent.steps.map((step, index) => {
        const photoFirst = index % 2 === 0
        return (
          <li key={step.number} className="grid grid-cols-2 items-center gap-20">
            <div className={cn("relative h-[480px] overflow-hidden rounded-card", !photoFirst && "order-2")}>
              <Image src={step.image.src} alt={step.image.alt} fill sizes="640px" className="object-cover" />
            </div>
            <div>
              <p className="font-accent text-[32px] leading-none text-forest italic">{step.number}</p>
              <h2 className="mt-[21px] max-w-[620px] font-heading text-[44px] leading-[48px] text-forest">{step.title}</h2>
              <p className="mt-[23px] max-w-[540px] text-[16px] leading-[26px] text-ink-muted">{step.body}</p>
              <span className={cn(chipVariants({ variant: "tag" }), "mt-[19px] h-8 px-[15px] text-[12px]")}>{step.tag}</span>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/** "Three honest ingredients" — photos are labelled placeholders (approved D3). */
export function ProcessIngredients() {
  const { title, accent, titleEnd, note, items } = processContent.ingredients
  return (
    <section aria-labelledby="ingredients-title" className="container-site pt-[118px]">
      <div className="flex items-end justify-between gap-10">
        <h2 id="ingredients-title" className="font-heading text-[52px] leading-[1.1] text-forest">
          {title} <em className="font-accent text-[1.1em] leading-none font-normal">{accent}</em> {titleEnd}
        </h2>
        <p className="relative top-[18px] text-[15.5px] text-ink-muted">{note}</p>
      </div>
      <ul className="mt-[57px] grid grid-cols-3 items-start gap-5">
        {items.map((item) => (
          <li key={item.name} className="overflow-hidden rounded-[20px] bg-surface">
            <ImagePlaceholder label={item.photoLabel} className="h-[320px]" />
            <div className="px-7 pt-[14px] pb-[28px]">
              <h3 className="font-heading text-[26px] leading-[1.25] text-forest">{item.name}</h3>
              <p className="mt-[14px] text-[14.5px] leading-[22px] text-ink-muted">{item.body}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Forest panel: "What we leave out / matters as much." with three ✕ cards. */
export function ProcessLeaveOut() {
  const { title, accent, items } = processContent.leaveOut
  return (
    <section aria-labelledby="leave-out-title" className="container-site pt-[120px]">
      <div className="rounded-card bg-forest px-[72px] pt-[77px] pb-[86px] text-on-forest">
        <h2 id="leave-out-title" className="font-heading text-[64px] leading-[1.05]">
          {title}
          <br />
          <em className="font-accent text-[70px] leading-none font-normal text-honey">{accent}</em>
        </h2>
        <ul className="mt-[57px] grid grid-cols-3 gap-6">
          {items.map((item) => (
            <li key={item.title} className="h-[170px] rounded-[20px] border border-on-forest/20 px-[29px] pt-[31px]">
              <XIcon aria-hidden className="size-[22px] text-honey" strokeWidth={2} />
              <h3 className="mt-[13px] font-heading text-[28px] leading-[1.2]">{item.title}</h3>
              <p className="mt-[18px] text-[14.5px] text-on-forest-subtle">{item.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/** "See it, then light it." — centred title and two CTAs. */
export function ProcessClosing() {
  const { title, accent, primaryCta, secondaryCta } = processContent.closing
  return (
    <section aria-labelledby="closing-title" className="container-site flex flex-col items-center pt-[143px]">
      <h2 id="closing-title" className="font-heading text-[56px] leading-[1.1] text-forest">
        {title} <em className="font-accent text-[1.1em] leading-none font-normal">{accent}</em>
      </h2>
      <div className="mt-[43px] flex gap-[11px]">
        <Link href={primaryCta.href} className={cn(buttonVariants({ variant: "secondary" }), "h-[47px] px-6 text-[14px] whitespace-pre")}>
          {primaryCta.label}
        </Link>
        <Link href={secondaryCta.href} className={cn(buttonVariants({ variant: "outline" }), "h-[51px] px-[25px] text-[14px]")}>
          {secondaryCta.label}
        </Link>
      </div>
    </section>
  )
}
