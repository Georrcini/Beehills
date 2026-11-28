"use client"

import { Accordion as AccordionPrimitive } from "@base-ui/react/accordion"
import { MinusIcon, PlusIcon } from "lucide-react"
import { cn } from "cn"

/*
 * Hairline-divided accordion used for FAQs, product details and "Why beeswax".
 *   icon="plain"  — bare +/− (FAQ, product details)
 *   icon="circle" — +/− inside a 30px circle; open = filled forest (homepage)
 */
function Accordion({ className, ...props }: AccordionPrimitive.Root.Props) {
  return (
    <AccordionPrimitive.Root
      data-slot="accordion"
      className={cn("flex w-full flex-col border-t border-hairline", className)}
      {...props}
    />
  )
}

function AccordionItem({ className, ...props }: AccordionPrimitive.Item.Props) {
  return (
    <AccordionPrimitive.Item
      data-slot="accordion-item"
      className={cn("border-b border-hairline", className)}
      {...props}
    />
  )
}

type AccordionTriggerProps = AccordionPrimitive.Trigger.Props & {
  icon?: "plain" | "circle"
}

function AccordionTrigger({
  className,
  children,
  icon = "plain",
  ...props
}: AccordionTriggerProps) {
  return (
    <AccordionPrimitive.Header className="flex">
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn(
          "group/accordion-trigger flex flex-1 items-center justify-between gap-6 py-[22px] text-left text-[14.5px] font-medium text-ink outline-none focus-visible:ring-3 focus-visible:ring-ring/30",
          className
        )}
        {...props}
      >
        {children}
        {icon === "circle" ? (
          <span className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-surface text-forest transition-colors group-aria-expanded/accordion-trigger:bg-forest group-aria-expanded/accordion-trigger:text-on-forest">
            <PlusIcon className="size-3 group-aria-expanded/accordion-trigger:hidden" strokeWidth={2.5} />
            <MinusIcon className="hidden size-3 group-aria-expanded/accordion-trigger:block" strokeWidth={2.5} />
          </span>
        ) : (
          <span className="shrink-0 text-forest">
            <PlusIcon className="size-5 group-aria-expanded/accordion-trigger:hidden" strokeWidth={1.5} />
            <MinusIcon className="hidden size-5 group-aria-expanded/accordion-trigger:block" strokeWidth={1.5} />
          </span>
        )}
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  )
}

function AccordionContent({ className, children, ...props }: AccordionPrimitive.Panel.Props) {
  return (
    <AccordionPrimitive.Panel
      data-slot="accordion-content"
      className="h-(--accordion-panel-height) overflow-hidden transition-[height] duration-200 ease-out data-ending-style:h-0 data-starting-style:h-0"
      {...props}
    >
      <div className={cn("pb-[22px] text-[13.5px] leading-[1.6] text-ink-muted", className)}>
        {children}
      </div>
    </AccordionPrimitive.Panel>
  )
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent }
