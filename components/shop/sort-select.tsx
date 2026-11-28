"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { Select as SelectPrimitive } from "@base-ui/react/select"
import { CheckIcon } from "lucide-react"
import { cn } from "cn"

import { shopContent, type ShopSort } from "@/lib/content/shop"
import { shopHref } from "@/lib/shop-filters"

/*
 * "Sort: Featured ▾" pill. Sorting lives in the URL (?sort=), so the grid is
 * re-rendered on the server; this component only navigates.
 */
export function SortSelect({ category, sort }: { category: string | null; sort: ShopSort }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const { label, options } = shopContent.sort

  return (
    <SelectPrimitive.Root
      items={options}
      value={sort}
      onValueChange={(value) => {
        if (!value || value === sort) return
        startTransition(() => {
          router.push(shopHref({ category, sort: value as ShopSort }), { scroll: false })
        })
      }}
    >
      <SelectPrimitive.Trigger
        aria-label={`${label} products`}
        aria-busy={isPending || undefined}
        className={cn(
          "inline-flex h-[42px] items-center gap-2 rounded-full border border-hairline bg-surface px-[21px] text-[13.5px] font-medium text-ink outline-none transition-colors",
          "hover:bg-placeholder-2/40 focus-visible:ring-3 focus-visible:ring-ring/40",
          isPending && "opacity-70"
        )}
      >
        <span>
          {label}: <SelectPrimitive.Value />
        </span>
        <span aria-hidden className="text-[9px] leading-none">
          ▼
        </span>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Positioner sideOffset={6} align="end" alignItemWithTrigger={false} className="z-50">
          <SelectPrimitive.Popup className="min-w-[var(--anchor-width)] rounded-[14px] border border-hairline bg-surface p-1.5 text-[13.5px] text-ink shadow-[0_12px_32px_-12px_rgb(20_32_18/0.25)] outline-none">
            <SelectPrimitive.List>
              {options.map((option) => (
                <SelectPrimitive.Item
                  key={option.value}
                  value={option.value}
                  className="flex cursor-default items-center justify-between gap-4 rounded-[10px] px-3 py-2 whitespace-nowrap outline-none select-none data-highlighted:bg-placeholder-2"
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
