import type { Metadata } from "next"

import { ContactChannels, ContactFormAndWorkshop } from "@/components/contact/contact-sections"
import { HoneyCtaBand } from "@/components/sections/honey-cta-band"
import { PageHero } from "@/components/sections/page-hero"
import { Breadcrumb } from "@/components/site/breadcrumb"
import { contactContent } from "@/lib/content/contact"

export const metadata: Metadata = {
  title: contactContent.metaTitle,
  description: contactContent.metaDescription,
}

/* Contact (11 Contact.pdf). Static page — no data fetching, no form submission. */
export default function ContactPage() {
  const { breadcrumb, hero, cta } = contactContent

  return (
    <div className="pb-[118px]">
      <Breadcrumb items={breadcrumb} />
      <PageHero
        className="mt-[14px]"
        eyebrow={hero.eyebrow}
        title={hero.title}
        accent={hero.accent}
        description={hero.description}
        descriptionWidth={400}
        descriptionOffset={-14}
      />
      <ContactChannels />
      <ContactFormAndWorkshop />
      <HoneyCtaBand
        title={cta.title}
        text={cta.text}
        action={cta.action}
        titleSize={40}
        className="pt-[120px]"
        bandClassName="h-[180px] pr-14 pl-14"
      />
    </div>
  )
}
