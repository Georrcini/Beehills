import Image from "next/image"

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { homeContent } from "@/lib/content/home"

/* "Why beeswax": statement + honeycomb photo (left), circle-icon accordion + disclaimer (right). */
export function WhyBeeswax() {
  const { whyBeeswax } = homeContent

  return (
    <section className="container-site @container pt-[143px]" aria-labelledby="why-title">
      <div className="grid grid-cols-2 items-end gap-20">
        <div>
          <p className="text-[13px] font-semibold text-ink-muted">{whyBeeswax.eyebrow}</p>
          {/* 38px at the 1360px content width; scales down so the PDF line breaks hold at 1280. */}
          <h2
            id="why-title"
            className="mt-[18px] font-heading text-[min(38px,2.794cqw)] leading-[1.29] text-forest"
          >
            {whyBeeswax.titleLines.map((line) => (
              <span key={line} className="block whitespace-nowrap">
                {line}
              </span>
            ))}
            <em className="block font-accent text-[1.105em] leading-[1.2] font-normal">{whyBeeswax.accent}</em>
          </h2>
          <div className="relative mt-[26px] aspect-[640/360] overflow-hidden rounded-card bg-placeholder">
            <Image
              src={whyBeeswax.image.src}
              alt={whyBeeswax.image.alt}
              fill
              sizes="(min-width: 1440px) 640px, 45vw"
              className="object-cover"
            />
          </div>
        </div>

        <div>
          <Accordion defaultValue={[whyBeeswax.items[0].question]}>
            {whyBeeswax.items.map((item) => (
              <AccordionItem key={item.question} value={item.question}>
                <AccordionTrigger icon="circle" className="py-[22px] text-[17px]">
                  {item.question}
                </AccordionTrigger>
                <AccordionContent className="-mt-1.5 pb-4 text-[15px]">{item.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <p className="mt-4 text-[12px] text-ink-faint">{whyBeeswax.disclaimer}</p>
        </div>
      </div>
    </section>
  )
}
