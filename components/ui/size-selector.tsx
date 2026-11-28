"use client"

import { Radio } from "@base-ui/react/radio"
import { RadioGroup } from "@base-ui/react/radio-group"
import { cn } from "cn"

/*
 * Segmented pill radios for choosing a product variant (Product detail
 * "Size · diameter × height"). Active option is filled forest. Disabled
 * options (inactive or out of stock) stay visible but cannot be chosen; their
 * `srLabel` lets assistive technology hear why.
 */
type SizeOption = { value: string; label: string; disabled?: boolean; srLabel?: string }

type SizeSelectorProps = Omit<RadioGroup.Props<string>, "children"> & {
  options: SizeOption[]
}

function SizeSelector({ options, className, ...props }: SizeSelectorProps) {
  return (
    <RadioGroup
      data-slot="size-selector"
      className={cn("flex flex-wrap gap-2.5", className)}
      {...props}
    >
      {options.map((option) => (
        <Radio.Root
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          className="inline-flex h-[44px] items-center justify-center rounded-full border border-hairline bg-surface px-5 text-[14px] font-medium whitespace-nowrap text-ink transition-colors outline-none hover:bg-placeholder-2/40 focus-visible:ring-3 focus-visible:ring-ring/30 data-checked:border-forest data-checked:bg-forest data-checked:text-on-forest data-disabled:cursor-not-allowed data-disabled:opacity-40"
        >
          {option.label}
          {option.srLabel && <span className="sr-only"> ({option.srLabel})</span>}
        </Radio.Root>
      ))}
    </RadioGroup>
  )
}

export { SizeSelector, type SizeOption }
