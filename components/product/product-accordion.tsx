import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { productContent, type ProductKind } from "@/lib/content/product"

/*
 * Product information accordion. "How it's made" and "Burn & care" are
 * candle-only; "Shipping & returns" applies to everything. Sections without
 * confirmed copy show the "[To be confirmed by BeeHills.]" placeholder.
 */
export function ProductAccordion({ kind }: { kind: ProductKind }) {
  const items = productContent.details.filter((item) => !item.candleOnly || kind === "candle")

  return (
    <Accordion defaultValue={[items[0].id]} className="mt-6">
      {items.map((item) => (
        <AccordionItem key={item.id} value={item.id}>
          <AccordionTrigger className="py-[21px] text-[16px] leading-[1.4] font-medium">{item.title}</AccordionTrigger>
          <AccordionContent className="-mt-[5px] pb-5 text-[14.5px] leading-[22px]">{item.body}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  )
}
