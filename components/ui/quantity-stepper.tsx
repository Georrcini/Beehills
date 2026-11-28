"use client"

import { NumberField } from "@base-ui/react/number-field"
import { MinusIcon, PlusIcon } from "lucide-react"
import { cn } from "cn"

/*
 * Pill quantity control "−  1  +" (Product detail, Cart).
 * Controlled or uncontrolled via NumberField props; `min` defaults to 1.
 *   lg — Product detail (112 × 52, 16px digits)
 */
type QuantityStepperProps = NumberField.Root.Props & {
  size?: "default" | "sm" | "lg"
  /** Accessible name, e.g. "Quantity of Pillar Candle 2 × 3 in". */
  label?: string
}

function QuantityStepper({
  className,
  size = "default",
  label = "Quantity",
  min = 1,
  ...props
}: QuantityStepperProps) {
  return (
    <NumberField.Root min={min} className={cn("inline-flex", className)} {...props}>
      <NumberField.Group
        data-slot="quantity-stepper"
        className={cn(
          "inline-flex items-center rounded-full border border-hairline bg-transparent text-ink",
          size === "lg" ? "h-[52px] px-2" : size === "default" ? "h-12 px-2" : "h-11 px-1.5"
        )}
      >
        <NumberField.Decrement
          aria-label="Decrease quantity"
          className="flex size-8 items-center justify-center rounded-full outline-none hover:bg-ink/5 focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-40"
        >
          <MinusIcon className="size-3" strokeWidth={2.5} />
        </NumberField.Decrement>
        <NumberField.Input
          aria-label={label}
          className={cn(
            "w-8 bg-transparent text-center tabular-nums outline-none",
            size === "lg" ? "text-[16px] font-normal" : "text-[14px] font-semibold"
          )}
        />
        <NumberField.Increment
          aria-label="Increase quantity"
          className="flex size-8 items-center justify-center rounded-full outline-none hover:bg-ink/5 focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-40"
        >
          <PlusIcon className="size-3" strokeWidth={2.5} />
        </NumberField.Increment>
      </NumberField.Group>
    </NumberField.Root>
  )
}

export { QuantityStepper }
