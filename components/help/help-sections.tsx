import Link from "next/link"
import { cn } from "cn"

import { HelpTabs } from "@/components/help/help-tabs"
import { ComingSoonTag } from "@/components/site/coming-soon-tag"
import { UnavailableButton } from "@/components/site/unavailable-button"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { helpContent } from "@/lib/content/help"
import { siteContent } from "@/lib/content/site-content"

/*
 * Help, FAQ & care sections (12 Help, FAQ & care.pdf, 1440 desktop). Static
 * content from lib/content/help.ts — no data fetching. Section ids match the
 * tabs and the footer links (#faq, #burn-care, #sizes, #shipping, #policies).
 */

const comingSoon = siteContent.comingSoon.toLowerCase()

/** Title, disabled search (no search backend) and the topic tabs. */
export function HelpIntro() {
  const { title, accent, search, tabs } = helpContent
  return (
    <div className="container-site mt-[11px]">
      <h1 className="font-heading text-[84px] leading-none text-forest">
        {title} <em className="font-accent text-[1.1em] leading-none font-normal">{accent}</em>
      </h1>
      <div role="search" className="mt-[59px] flex gap-2" title={`${search.label} — ${comingSoon}`}>
        <label htmlFor="help-search" className="sr-only">{`${search.label} (${comingSoon})`}</label>
        <Input
          id="help-search"
          type="search"
          variant="pill-light"
          disabled
          placeholder={`${search.placeholder}  ·  ${siteContent.comingSoon}`}
          className="h-[58px] w-[522px] px-[23px] text-[15px] disabled:opacity-100"
        />
        <UnavailableButton label={search.button} className="h-[56px] w-[104px] text-[14px] disabled:bg-forest/55">
          {search.button}
        </UnavailableButton>
      </div>
      <HelpTabs tabs={tabs} />
    </div>
  )
}

/** FAQ: title (left) and accordion (right, 640px). The first answer starts open. */
export function HelpFaq() {
  const { eyebrow, title, items } = helpContent.faq
  return (
    <section id="faq" aria-labelledby="faq-title" className="container-site scroll-mt-6 pt-[78px]">
      <div className="grid grid-cols-[1fr_640px] gap-10">
        <div>
          <p className="text-[13px] font-semibold text-ink-muted">{eyebrow}</p>
          <h2 id="faq-title" className="mt-[6px] max-w-[450px] font-heading text-[40px] leading-[49px] text-ink">{title}</h2>
        </div>
        <Accordion defaultValue={[items[0].question]} className="[&>[data-slot=accordion-item]:first-child_[data-slot=accordion-content]>div]:pb-[19px]">
          {items.map((item) => (
            <AccordionItem key={item.question} value={item.question}>
              <AccordionTrigger className="py-[23px] text-[16px] font-medium data-[panel-open]:pb-[15px]">{item.question}</AccordionTrigger>
              <AccordionContent className="pb-[16px] text-[14.5px] leading-[22px]">
                {item.answer}
                {item.link && (
                  <>
                    {" "}
                    <Link href={item.link.href} className="font-semibold whitespace-pre text-forest underline-offset-4 hover:underline">
                      {item.link.label}
                    </Link>
                  </>
                )}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}

/** Forest "Burn & care" panel with six numbered cards. */
export function HelpBurnCare() {
  const { title, accent, items } = helpContent.burnCare
  return (
    <section id="burn-care" aria-labelledby="burn-care-title" className="container-site scroll-mt-6 pt-[98px]">
      <div className="rounded-card bg-forest px-[72px] pt-[70px] pb-[72px] text-on-forest">
        <h2 id="burn-care-title" className="font-heading text-[52px] leading-[1.1]">
          {title} <em className="font-accent text-[1.1em] leading-none font-normal text-honey">{accent}</em>
        </h2>
        <ol className="mt-[54px] grid grid-cols-3 items-start gap-x-4 gap-y-[36px]">
          {items.map((item) => (
            <li key={item.number} className="min-h-[167px] rounded-[16px] border border-on-forest/20 px-[25px] pt-[22px] pb-[26px]">
              <p className="font-accent text-[30px] leading-none text-honey italic">{item.number}</p>
              <h3 className="mt-[22px] font-heading text-[21px] leading-[1.2]">{item.title}</h3>
              <p className="mt-[16px] text-[14px] leading-[22px] text-on-forest-subtle">{item.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/** "Sizes (diameter × height)" table. */
export function HelpSizes() {
  const { title, accent, columns, rows, available, comingSoon: soon } = helpContent.sizes
  return (
    <section id="sizes" aria-labelledby="sizes-title" className="container-site scroll-mt-6 pt-[94px]">
      <h2 id="sizes-title" className="font-heading text-[44px] leading-[1.1] text-forest">
        {title} <em className="font-accent text-[1.1em] leading-none font-normal">{accent}</em>
      </h2>
      <div className="mt-[38px] rounded-card bg-surface px-6 pt-[17px] pb-[9px]">
        <table className="w-full table-fixed border-collapse text-left">
          <thead>
            <tr className="border-b-2 border-hairline">
              {columns.map((column) => (
                <th key={column} scope="col" className="pb-[16px] text-[12px] font-bold tracking-[0.08em] text-ink-muted uppercase">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.size} className="h-[54px] border-b-2 border-placeholder-2 last:border-b-0">
                <th scope="row" className="text-[15px] font-bold text-ink">{row.size}</th>
                <td className="text-[15px] text-ink">{row.diameter}</td>
                <td className="text-[15px] text-ink">{row.height}</td>
                <td className="text-[15px] text-ink-muted">{row.burn}</td>
                <td>
                  <Badge
                    variant={row.available ? "available" : "coming-soon"}
                    className="h-[25px] px-3 text-[12.5px] font-semibold"
                  >
                    {row.available ? available : soon}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

/** Shipping and Returns & refunds cards (footer link target #shipping). */
export function HelpShippingReturns() {
  const { shipping, returns } = helpContent
  return (
    <section id="shipping" aria-label="Shipping and returns" className="container-site grid scroll-mt-6 grid-cols-2 gap-5 pt-24">
      {[shipping, returns].map((card) => (
        <div key={card.title} className="h-[244px] rounded-card bg-surface px-8 pt-[32px]">
          <h2 className="font-heading text-[28px] leading-[1.2] text-forest">{card.title}</h2>
          <ul className="mt-[16px] flex flex-col gap-[14px]">
            {card.points.map((point) => (
              <li key={point} className="flex gap-2.5 text-[15px] leading-[21px] text-ink-muted">
                <span aria-hidden>•</span>
                {point}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}

/** Four policy cards — policy pages do not exist yet, so they are disabled. */
export function HelpPolicies() {
  return (
    <section id="policies" aria-label="Policies" className="container-site scroll-mt-6 pt-[95px]">
      <ul className="grid grid-cols-4 gap-4">
        {helpContent.policies.map((policy) => (
          <li
            key={policy}
            title={`${policy} — ${comingSoon}`}
            data-disabled=""
            className="flex h-[80px] cursor-not-allowed items-center justify-between rounded-[16px] border border-placeholder-2 bg-surface px-6"
          >
            <span className="font-heading text-[20px] text-forest/55">
              {policy}
              <span className="sr-only"> ({comingSoon})</span>
            </span>
            <ComingSoonTag hidden className={cn("text-ink-muted")} />
          </li>
        ))}
      </ul>
    </section>
  )
}
