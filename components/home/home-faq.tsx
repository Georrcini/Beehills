import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { UnavailableButton } from "@/components/site/unavailable-button"
import { homeContent } from "@/lib/content/home"

/*
 * Homepage FAQ: heading + WhatsApp CTA (left), accordion (right, 780px).
 * The WhatsApp number is not confirmed yet, so the CTA is disabled.
 */
export function HomeFaq() {
  const { faq } = homeContent

  return (
    <section className="container-site pt-[121px]" aria-labelledby="faq-title">
      {/* 540 : 780 columns at 1440 — proportional so the title keeps its line breaks at 1280. */}
      <div className="grid grid-cols-[540fr_780fr] gap-10">
        <div>
          <p className="text-[13px] font-semibold text-ink-muted">{faq.eyebrow}</p>
          <h2 id="faq-title" className="mt-[11px] font-heading text-[40px] leading-[1.23] text-forest">
            {faq.titleLines.map((line) => (
              <span key={line} className="block whitespace-nowrap">
                {line}
              </span>
            ))}
          </h2>
          <UnavailableButton
            variant="outline"
            label={faq.whatsappCta}
            className="mt-[11px] h-[46px] px-6"
          >
            {faq.whatsappCta}
          </UnavailableButton>
        </div>

        <Accordion defaultValue={[faq.items[0].question]} className="mt-7">
          {faq.items.map((item) => (
            <AccordionItem key={item.question} value={item.question}>
              <AccordionTrigger className="py-[23px] text-[16px] font-medium">{item.question}</AccordionTrigger>
              <AccordionContent className="-mt-1.5 pb-3.5 text-[14.5px]">{item.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}
