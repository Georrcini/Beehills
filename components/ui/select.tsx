"use client"

import { Select as SelectPrimitive } from "@base-ui/react/select"
import { cva, type VariantProps } from "class-variance-authority"
import { CheckIcon, ChevronDownIcon } from "lucide-react"
import { cn } from "cn"

/*
 * Single-value select, styled to match the bordered (Contact "Topic") and
 * underline (Corporate gifting "Occasion") fields in the PDF references.
 */
const selectTriggerVariants = cva(
  "flex w-full min-w-0 items-center justify-between gap-2 text-left text-ink outline-none transition-colors disabled:cursor-not-allowed disabled:opacity-60 data-[placeholder]:text-ink-placeholder",
  {
    variants: {
      variant: {
        bordered:
          "h-[54px] rounded-[14px] border border-hairline bg-white px-4 text-[14.5px] focus-visible:border-forest focus-visible:ring-3 focus-visible:ring-ring/20",
        underline:
          "h-11 rounded-none border-0 border-b border-hairline bg-transparent px-0 text-[13px] focus-visible:border-forest",
      },
    },
    defaultVariants: {
      variant: "bordered",
    },
  }
)

type SelectOption = { value: string; label: string }

type SelectProps = Omit<SelectPrimitive.Root.Props<string>, "items" | "children"> &
  VariantProps<typeof selectTriggerVariants> & {
    options: SelectOption[]
    placeholder?: string
    className?: string
    id?: string
    "aria-label"?: string
  }

function Select({
  options,
  placeholder,
  variant,
  className,
  id,
  "aria-label": ariaLabel,
  ...props
}: SelectProps) {
  return (
    <SelectPrimitive.Root items={options} {...props}>
      <SelectPrimitive.Trigger
        id={id}
        aria-label={ariaLabel}
        data-slot="select-trigger"
        className={cn(selectTriggerVariants({ variant, className }))}
      >
        <SelectPrimitive.Value placeholder={placeholder} />
        <SelectPrimitive.Icon className="text-ink">
          <ChevronDownIcon className="size-3.5" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Positioner sideOffset={6} alignItemWithTrigger={false} className="z-50">
          <SelectPrimitive.Popup className="min-w-[var(--anchor-width)] rounded-[14px] border border-hairline bg-surface p-1.5 text-[14px] text-ink outline-none">
            <SelectPrimitive.List>
              {options.map((option) => (
                <SelectPrimitive.Item
                  key={option.value}
                  value={option.value}
                  className="flex cursor-default items-center justify-between gap-3 rounded-[10px] px-3 py-2 outline-none select-none data-highlighted:bg-placeholder-2"
                >
                  <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator>
                    <CheckIcon className="size-3.5 text-forest" />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.List>
          </SelectPrimitive.Popup>
        </SelectPrimitive.Positioner>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  )
}

export { Select, selectTriggerVariants, type SelectOption }
