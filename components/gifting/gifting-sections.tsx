import Link from "next/link"
import { cn } from "cn"

import { DisabledForm, DisabledSubmit, FormField } from "@/components/sections/disabled-form"
import { ComingSoonTag } from "@/components/site/coming-soon-tag"
import { UnavailableButton } from "@/components/site/unavailable-button"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { ImagePlaceholder } from "@/components/ui/image-placeholder"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { giftingContent } from "@/lib/content/gifting"

/*
 * Gifting sections (06 Gifting.pdf, 1440 desktop). Static content from
 * lib/content/gifting.ts — no data fetching. Gift-set purchase, notes and the
 * corporate enquiry have no backend: disabled and labelled "Coming soon".
 */

/** Hero: copy and two CTAs (left), photo placeholder 680 × 560 (right). */
export function GiftingHero() {
  const { eyebrow, title, accent, text, primaryCta, secondaryCta, photoLabel } = giftingContent.hero
  return (
    <div className="container-site mt-[24px] grid grid-cols-[1fr_680px] items-start gap-10">
      <div className="pt-[92px]">
        <p className="text-[13px] font-semibold text-ink-muted">{eyebrow}</p>
        {/* Scales down below 1440 (78/84px at 1440+) so the title keeps its two lines at 1280. */}
        <h1 className="mt-[11px] font-heading text-[min(78px,5.417vw)] leading-[78px] whitespace-nowrap text-forest">
          <span className="block">{title}</span>
          <em className="block font-accent text-[min(84px,5.833vw)] font-normal">{accent}</em>
        </h1>
        <p className="mt-[35px] max-w-[460px] text-[16px] leading-[26px] text-ink-muted">{text}</p>
        <div className="mt-[22px] flex gap-[11px]">
          <Link href={primaryCta.href} className={cn(buttonVariants({ variant: "secondary" }), "h-[47px] px-6 text-[14px] whitespace-pre")}>
            {primaryCta.label}
          </Link>
          <Link href={secondaryCta.href} className={cn(buttonVariants({ variant: "outline" }), "h-[51px] px-[25px] text-[14px]")}>
            {secondaryCta.label}
          </Link>
        </div>
      </div>
      <ImagePlaceholder label={photoLabel} className="h-[560px] rounded-card bg-[#cfc2a5]" />
    </div>
  )
}

/** "Gift sets" — three cards; purchase and note disabled (approved D8). */
export function GiftingSets() {
  const { title, accent, addToCart, addNote, items } = giftingContent.sets
  return (
    <section id="gift-sets" aria-labelledby="gift-sets-title" className="container-site scroll-mt-6 pt-[116px]">
      <h2 id="gift-sets-title" className="font-heading text-[52px] leading-[1.1] text-forest">
        {title} <em className="font-accent text-[1.1em] leading-none font-normal">{accent}</em>
      </h2>
      <ul className="mt-[54px] grid grid-cols-3 gap-5">
        {items.map((set) => (
          <li key={set.name} className="overflow-hidden rounded-[20px] bg-surface">
            <div className="relative">
              <ImagePlaceholder label={set.photoLabel} className="h-[400px]" />
              <Badge variant="forest" className="absolute top-[14px] left-4 h-7 px-3 text-[11.5px]">{set.badge}</Badge>
            </div>
            <div className="px-7 pt-[26px] pb-[28px]">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="font-heading text-[28px] leading-[1.1] text-forest">{set.name}</h3>
                <p className="text-[16px] font-semibold text-ink">{set.price}</p>
              </div>
              <p className="mt-[16px] min-h-[44px] text-[14.5px] leading-[22px] text-ink-muted">{set.body}</p>
              <div className="mt-[20px] flex gap-[9px]">
                <UnavailableButton
                  label={`${addToCart}: ${set.name}`}
                  wrapperClassName="flex-1"
                  className="h-[47px] w-full gap-2 text-[14px] disabled:bg-forest/55"
                >
                  {addToCart}
                  <ComingSoonTag hidden className="border-on-forest/40" />
                </UnavailableButton>
                <UnavailableButton
                  variant="outline"
                  label={`${addNote}: ${set.name}`}
                  className="h-[50px] w-[121px] flex-col gap-[5px] px-0 text-[13.5px] leading-none disabled:border-hairline disabled:text-ink-placeholder"
                >
                  {addNote}
                  <ComingSoonTag hidden className="px-1.5 py-[2px] text-[10px]" />
                </UnavailableButton>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** "For every occasion" — four numbered cards. */
export function GiftingOccasions() {
  const { title, accent, items } = giftingContent.occasions
  return (
    <section aria-labelledby="occasions-title" className="container-site pt-[118px]">
      <h2 id="occasions-title" className="font-heading text-[44px] leading-[1.1] text-forest">
        {title} <em className="font-accent text-[1.1em] leading-none font-normal">{accent}</em>
      </h2>
      <ul className="mt-[46px] grid grid-cols-4 items-start gap-4">
        {items.map((item) => (
          <li key={item.number} className="rounded-[20px] border border-placeholder-2 bg-surface px-[29px] pt-[29px] pb-[31px]">
            <p className="font-accent text-[30px] leading-none text-forest italic">{item.number}</p>
            <h3 className="mt-[20px] font-heading text-[22px] leading-[1.2] text-ink">{item.title}</h3>
            <p className="mt-[14px] text-[14px] leading-[19px] text-ink-muted">{item.body}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Forest "Packed by hand, with your words." panel: four steps and a sample note. */
export function GiftingPacked() {
  const { title, accent, steps, note } = giftingContent.packed
  return (
    <section aria-labelledby="packed-title" className="container-site pt-[120px]">
      <div className="grid grid-cols-[608px_1fr] items-center rounded-card bg-forest pt-[71px] pr-[72px] pb-[80px] pl-[72px] text-on-forest">
        <div>
          <h2 id="packed-title" className="font-heading text-[54px] leading-[58px]">
            {title}
            <br />
            <em className="font-accent text-[59px] font-normal text-honey">{accent}</em>
          </h2>
          <ol className="mt-[38px] flex flex-col gap-[28px]">
            {steps.map((step, index) => (
              <li key={step.title} className="flex items-center gap-4">
                <span aria-hidden className="flex size-[33px] shrink-0 items-center justify-center rounded-full bg-honey text-[14px] font-bold text-forest">
                  {index + 1}
                </span>
                <div>
                  <p className="text-[16px] leading-[20px] font-semibold">{step.title}</p>
                  <p className="mt-[3px] text-[14px] leading-[20px] text-on-forest-subtle">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <figure className="relative top-[5px] h-[230px] rounded-[20px] bg-cream px-9 pt-[33px] text-forest">
          <p className="text-[11.5px] font-bold tracking-[0.12em] text-ink-muted">{note.eyebrow}</p>
          <blockquote className="mt-[16px] max-w-[470px] font-accent text-[32px] leading-[42px] italic">{note.message}</blockquote>
          <figcaption className="mt-[23px] text-[13px] text-ink-muted">{note.from}</figcaption>
        </figure>
      </div>
    </section>
  )
}

/** "Corporate & bulk" (footer link target #corporate): copy, photo placeholder and the disabled enquiry form. */
export function GiftingCorporate() {
  const { eyebrow, title, accent, text, photoLabel, form } = giftingContent.corporate
  const { fields } = form
  const lineInput = "mt-[18px] h-[33px] text-[12px] disabled:opacity-100"

  return (
    <section id="corporate" aria-labelledby="corporate-title" className="container-site grid scroll-mt-6 grid-cols-[600px_1fr] gap-[72px] pt-[118px]">
      <div className="flex flex-col">
        <p className="text-[13px] font-semibold text-ink-muted">{eyebrow}</p>
        <h2 id="corporate-title" className="mt-[11px] font-heading text-[52px] leading-[57px] text-forest">
          {title}
          <br />
          <em className="relative top-[2px] font-accent text-[57px] font-normal">{accent}</em>
        </h2>
        <p className="mt-[31px] max-w-[470px] text-[15.5px] leading-[26px] text-ink-muted">{text}</p>
        <ImagePlaceholder label={photoLabel} className="mt-auto h-[440px] rounded-card bg-[#c8bba7]" />
      </div>

      <div className="mt-[97px] rounded-card bg-surface px-11 pt-[44px] pb-[42px]">
        <DisabledForm label={form.title} className="grid grid-cols-2 gap-x-4 gap-y-[30px]">
          <FormField label={fields.name.label} htmlFor="enquiry-name">
            <Input id="enquiry-name" variant="underline" disabled placeholder={fields.name.placeholder} className={lineInput} />
          </FormField>
          <FormField label={fields.company.label} htmlFor="enquiry-company">
            <Input id="enquiry-company" variant="underline" disabled placeholder={fields.company.placeholder} className={lineInput} />
          </FormField>
          <FormField label={fields.email.label} htmlFor="enquiry-email">
            <Input id="enquiry-email" type="email" variant="underline" disabled placeholder={fields.email.placeholder} className={lineInput} />
          </FormField>
          <FormField label={fields.phone.label} htmlFor="enquiry-phone">
            <Input id="enquiry-phone" type="tel" variant="underline" disabled placeholder={fields.phone.placeholder} className={lineInput} />
          </FormField>
          <FormField label={fields.quantity.label} htmlFor="enquiry-quantity">
            <Input id="enquiry-quantity" inputMode="numeric" variant="underline" disabled placeholder={fields.quantity.placeholder} className={lineInput} />
          </FormField>
          <FormField label={fields.occasion.label} htmlFor="enquiry-occasion">
            <Select id="enquiry-occasion" variant="underline" disabled options={[]} placeholder={fields.occasion.placeholder} className={cn(lineInput, "text-[12px]")} />
          </FormField>
          <FormField label={fields.message.label} htmlFor="enquiry-message" className="col-span-2">
            <Textarea
              id="enquiry-message"
              disabled
              placeholder={fields.message.placeholder}
              className="mt-[11px] h-[122px] min-h-0 text-[15px] disabled:bg-white/60 disabled:opacity-100"
            />
          </FormField>
          <DisabledSubmit
            label={form.submit}
            variant="secondary"
            wrapperClassName="col-span-2 -mt-3 flex"
            className="h-[54px] w-full text-[15px]"
          />
        </DisabledForm>
      </div>
    </section>
  )
}
