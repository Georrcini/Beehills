import Image from "next/image"
import Link from "next/link"
import { cn } from "cn"

import { DisabledForm, DisabledSubmit, FormField } from "@/components/sections/disabled-form"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { contactContent } from "@/lib/content/contact"

/*
 * Contact sections (11 Contact.pdf, 1440 desktop). Static content from
 * lib/content/contact.ts — no data fetching, nothing is submitted.
 */

/** Four contact cards: WhatsApp (forest), Email, Gifting, Instagram. */
export function ContactChannels() {
  return (
    <ul aria-label="Ways to reach us" className="container-site mt-[64px] grid grid-cols-4 gap-4">
      {contactContent.channels.map((channel) => {
        const body = (
          <>
            <p className={cn("text-[12px] font-bold tracking-[0.1em]", channel.featured ? "text-honey" : "text-forest")}>
              {channel.eyebrow}
            </p>
            <p className={cn("mt-[11px] font-heading text-[24px] leading-[1.2]", channel.featured ? "text-on-forest" : "text-ink")}>
              {channel.value}
            </p>
            <p className={cn("mt-[16px] text-[14px]", channel.featured ? "text-on-forest-subtle" : "text-ink-muted")}>{channel.body}</p>
          </>
        )
        const cardClass = cn(
          "block h-[153px] rounded-[20px] border px-[29px] pt-[26px]",
          channel.featured ? "border-forest bg-forest" : "border-placeholder-2 bg-surface"
        )
        return (
          <li key={channel.eyebrow}>
            {channel.href ? (
              <Link href={channel.href} className={cn(cardClass, "transition-colors hover:border-hairline")}>
                {body}
              </Link>
            ) : (
              <div className={cardClass}>{body}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/** "Send us a message" form (disabled, approved D5) and the workshop card. */
export function ContactFormAndWorkshop() {
  const { form, workshop } = contactContent
  const { fields } = form
  const inputClass = "mt-[11px] h-[54px] text-[15px] disabled:opacity-100 disabled:bg-white/60"

  return (
    <div className="container-site mt-[62px] grid grid-cols-[876px_1fr] gap-6">
      <section aria-labelledby="message-title" className="rounded-card bg-surface px-14 pt-[55px] pb-[54px]">
        <h2 id="message-title" className="font-heading text-[34px] leading-[1.2] text-ink">{form.title}</h2>
        <DisabledForm label={form.title} className="mt-[26px] grid grid-cols-2 gap-x-[14px] gap-y-[16px]">
          <FormField label={fields.name.label} htmlFor="contact-name">
            <Input id="contact-name" disabled placeholder={fields.name.placeholder} className={inputClass} />
          </FormField>
          <FormField label={fields.email.label} htmlFor="contact-email">
            <Input id="contact-email" type="email" disabled placeholder={fields.email.placeholder} className={inputClass} />
          </FormField>
          <FormField label={fields.phone.label} htmlFor="contact-phone">
            <Input id="contact-phone" type="tel" disabled placeholder={fields.phone.placeholder} className={inputClass} />
          </FormField>
          <FormField label={fields.topic.label} htmlFor="contact-topic">
            <Select id="contact-topic" disabled options={[]} placeholder={fields.topic.placeholder} className={cn(inputClass, "data-[placeholder]:text-ink-placeholder")} />
          </FormField>
          <FormField label={fields.order.label} htmlFor="contact-order" className="col-span-2">
            <Input id="contact-order" disabled placeholder={fields.order.placeholder} className={inputClass} />
          </FormField>
          <FormField label={fields.message.label} htmlFor="contact-message" className="col-span-2">
            <Textarea
              id="contact-message"
              disabled
              placeholder={fields.message.placeholder}
              className="mt-[11px] h-[142px] text-[15px] disabled:bg-white/60 disabled:opacity-100"
            />
          </FormField>
          <DisabledSubmit label={form.submit} wrapperClassName="col-span-2 mt-[2px]" className="h-[54px] px-8 text-[15px]" />
        </DisabledForm>
      </section>

      <section aria-labelledby="workshop-title" className="overflow-hidden rounded-card bg-forest text-on-forest">
        <div className="relative h-[340px]">
          <Image src={workshop.map.src} alt="" width={workshop.map.width} height={workshop.map.height} className="h-full w-full object-cover" />
          <Image
            src={workshop.pin.src}
            alt=""
            width={workshop.pin.width}
            height={workshop.pin.height}
            className="absolute top-[60px] left-1/2 -translate-x-1/2"
          />
        </div>
        <div className="px-8 pt-[90px]">
          <p className="text-[12px] font-bold tracking-[0.1em] text-honey">{workshop.eyebrow}</p>
          <h2 id="workshop-title" className="mt-[9px] font-heading text-[26px] leading-[37px]">{workshop.title}</h2>
          <address className="mt-[17px] text-[14.5px] leading-[26px] text-on-forest-subtle not-italic">
            {workshop.addressLines.map((line) => (
              <span key={line} className="block">{line}</span>
            ))}
            <span className="mt-[10px] block">{workshop.hours}</span>
          </address>
        </div>
      </section>
    </div>
  )
}
