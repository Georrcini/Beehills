import Image from "next/image"
import { BanIcon, HandIcon, MountainIcon, UsersIcon } from "lucide-react"

import { ComingSoonTag } from "@/components/site/coming-soon-tag"
import { UnavailableButton } from "@/components/site/unavailable-button"
import { Badge } from "@/components/ui/badge"
import { ImagePlaceholder } from "@/components/ui/image-placeholder"
import { storyContent } from "@/lib/content/story"

/*
 * "Our story" sections (05 Our Story.pdf, 1440 desktop). Static content from
 * lib/content/story.ts — no data fetching.
 */

/** Hero photo, 1360 × 620 — no caption (approved D7). */
export function StoryHeroPhoto() {
  const { image } = storyContent.hero
  return (
    <div data-anchor="story-hero" className="container-site mt-[56px]">
      <div className="relative h-[620px] overflow-hidden rounded-card">
        <Image src={image.src} alt={image.alt} fill priority sizes="(min-width: 1440px) 1360px, 100vw" className="object-cover" />
      </div>
    </div>
  )
}

/** "The Western Ghats" — statement (left) and two paragraphs (right). Footer link target #western-ghats. */
export function StoryWesternGhats() {
  const { eyebrow, statement, accent, paragraphs } = storyContent.westernGhats
  return (
    <section id="western-ghats" aria-labelledby="western-ghats-title" className="container-site scroll-mt-6 pt-[117px]">
      <p className="text-[13px] font-semibold text-ink-muted">{eyebrow}</p>
      <div className="mt-[16px] grid grid-cols-[560px_1fr] gap-[168px]">
        <h2 id="western-ghats-title" className="font-heading text-[40px] leading-[50px] text-forest">
          {statement} <em className="font-accent text-[44px] leading-none font-normal">{accent}</em>
        </h2>
        <div className="flex flex-col gap-[20px] pt-[3px]">
          {paragraphs.map((paragraph) => (
            <p key={paragraph.slice(0, 20)} className="text-[16.5px] leading-[27px] text-ink-muted">
              {paragraph}
            </p>
          ))}
        </div>
      </div>
    </section>
  )
}

/** Honey tagline band: "Own Your Atmosphere". */
export function StoryTagline() {
  const { eyebrow, title, accent } = storyContent.tagline
  return (
    <section aria-labelledby="tagline-title" className="container-site pt-[137px]">
      <div className="flex h-[447px] flex-col items-center rounded-card bg-honey pt-[133px] text-center text-forest">
        <p className="text-[12px] font-bold tracking-[0.12em]">{eyebrow}</p>
        <h2 id="tagline-title" className="mt-[3px] font-heading text-[90px] leading-none tracking-[-0.02em]">{title}</h2>
        <p className="mt-[32px] font-accent text-[30px] leading-none italic">{accent}</p>
      </div>
    </section>
  )
}

const valueIcons = { mountain: MountainIcon, people: UsersIcon, hand: HandIcon, none: BanIcon } as const

/** "What we stand for" — four icon cards. */
export function StoryValues() {
  const { title, accent, items } = storyContent.values
  return (
    <section aria-labelledby="values-title" className="container-site pt-[141px]">
      <h2 id="values-title" className="font-heading text-[52px] leading-[1.1] text-forest">
        {title} <em className="font-accent text-[1.1em] leading-none font-normal">{accent}</em>
      </h2>
      <ul className="mt-[58px] grid grid-cols-4 items-start gap-5">
        {items.map((item) => {
          const Icon = valueIcons[item.icon as keyof typeof valueIcons]
          return (
            <li key={item.title} className="rounded-[20px] bg-surface px-7 pt-[25px] pb-[28px]">
              <span aria-hidden className="flex size-12 items-center justify-center rounded-full bg-forest text-honey">
                <Icon className="size-5" strokeWidth={2} />
              </span>
              <h3 className="mt-[14px] font-heading text-[22px] leading-[26px] text-ink">{item.title}</h3>
              <p className="mt-[16px] text-[14.5px] leading-[20px] text-ink-muted">{item.body}</p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** Founder note: portrait (560 × 680) and the placeholder quote. */
export function StoryFounder() {
  const { eyebrow, quote, name, role, image } = storyContent.founder
  return (
    <section aria-labelledby="founder-title" className="container-site grid grid-cols-[560px_1fr] items-center gap-20 pt-[120px]">
      <div className="relative h-[680px] overflow-hidden rounded-card">
        <Image src={image.src} alt={image.alt} fill sizes="560px" className="object-cover" />
      </div>
      <figure>
        <p id="founder-title" className="text-[13px] font-semibold text-ink-muted">{eyebrow}</p>
        <blockquote className="mt-[18px] max-w-[690px] font-heading text-[34px] leading-[44px] text-forest">{quote}</blockquote>
        <figcaption className="mt-[28px]">
          <p className="font-accent text-[30px] leading-none text-forest italic">{name}</p>
          <p className="mt-[28px] text-[14px] text-ink-muted">{role}</p>
        </figcaption>
      </figure>
    </section>
  )
}

/** "The hands behind every candle" — three people cards with labelled photo placeholders (D3). */
export function StoryHands() {
  const { title, accent, note, items } = storyContent.hands
  return (
    <section aria-labelledby="hands-title" className="container-site pt-[112px]">
      <div className="flex items-end justify-between gap-10">
        <h2 id="hands-title" className="font-heading text-[52px] leading-[57px] text-forest">
          {title}
          <br />
          <em className="relative top-[3px] font-accent text-[57px] leading-none font-normal">{accent}</em>
        </h2>
        <p className="relative top-[13px] text-[15.5px] text-ink-muted">{note}</p>
      </div>
      <ul className="mt-[45px] grid grid-cols-3 gap-5">
        {items.map((item) => (
          <li key={item.title}>
            <ImagePlaceholder label={item.photoLabel} className="h-[540px] rounded-card" />
            <h3 className="mt-[12px] font-heading text-[24px] leading-[1.25] text-ink">{item.title}</h3>
            <p className="mt-[19px] text-[14.5px] text-ink-muted">{item.body}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** "Growing from the hive" — four coming-soon tiles; "Notify me" disabled (no sign-up backend). */
export function StoryGrowing() {
  const { title, accent, intro, badge, items, notify } = storyContent.growing
  return (
    <section aria-labelledby="growing-title" className="container-site pt-[120px]">
      <div className="rounded-card border border-hairline bg-surface px-[73px] pt-[69px] pb-[74px]">
        <h2 id="growing-title" className="font-heading text-[48px] leading-[1.1] text-forest">
          {title} <em className="font-accent text-[1.1em] leading-none font-normal">{accent}</em>
        </h2>
        <p className="mt-[42px] text-[15.5px] text-ink-muted">{intro}</p>
        <ul className="mt-[28px] grid grid-cols-4 gap-4">
          {items.map((item) => (
            <li key={item} className="h-[124px] rounded-[16px] bg-cream px-6 pt-6">
              <Badge variant="honey" className="h-[30px] border border-hairline px-[15px] text-[12px]">{badge}</Badge>
              <h3 className="mt-[13px] font-heading text-[24px] leading-[1.1] text-ink">{item}</h3>
            </li>
          ))}
        </ul>
        <UnavailableButton
          label={notify}
          wrapperClassName="mt-[27px]"
          className="h-[47px] gap-2.5 px-6 text-[14px] disabled:bg-forest/55"
        >
          {notify}
          <ComingSoonTag hidden className="border-on-forest/40" />
        </UnavailableButton>
      </div>
    </section>
  )
}
