import { cn } from "cn"

import { availabilityLabel, availabilityOrder } from "@/lib/admin/products/sample-products"
import type { Availability } from "@/lib/admin/products/types"

/*
 * Available / Out of stock / Coming soon switch (Admin — Products &
 * availability.pdf, Add edit product.pdf). Native radio buttons, so arrow keys
 * and screen readers work as a single choice. Changing it only updates the
 * page in this browser — nothing is saved (Stage 3B is frontend only).
 */
export const availabilityTone: Record<Availability, { active: string; dot: string; dotActive: string }> = {
  available: { active: "bg-forest text-surface", dot: "bg-meadow", dotActive: "bg-meadow" },
  "out-of-stock": { active: "bg-[#873b19] text-surface", dot: "bg-[#e8873a]", dotActive: "bg-[#e8873a]" },
  "coming-soon": { active: "bg-honey text-forest", dot: "bg-forest", dotActive: "bg-forest" },
}

export function AvailabilityToggle({
  name,
  label,
  value,
  onChange,
  size = "row",
}: {
  /** Unique radio-group name. */
  name: string
  /** Accessible group label, e.g. the product name. */
  label: string
  value: Availability | null
  onChange: (value: Availability) => void
  size?: "row" | "form"
}) {
  const form = size === "form"
  return (
    <fieldset
      className={cn(
        "flex shrink-0 items-center rounded-full",
        form ? "h-[47px] w-fit gap-1 bg-cream p-1" : "h-10 w-[288px] justify-between bg-surface p-[3px]"
      )}
    >
      <legend className="sr-only">{label}</legend>
      {availabilityOrder.map((option) => {
        const checked = value === option
        const tone = availabilityTone[option]
        return (
          <label
            key={option}
            className={cn(
              "flex h-full cursor-pointer items-center gap-2 rounded-full whitespace-nowrap has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring has-[input:focus-visible]:ring-offset-1",
              form ? "px-[18px] text-[14px]" : "px-3 text-[12px]",
              checked ? tone.active : "text-ink-muted"
            )}
          >
            <input
              type="radio"
              name={name}
              value={option}
              checked={checked}
              onChange={() => onChange(option)}
              className="sr-only"
            />
            <span aria-hidden className={cn("size-[6px] shrink-0 rounded-full", form && "size-2", checked ? tone.dotActive : tone.dot)} />
            {availabilityLabel[option]}
          </label>
        )
      })}
    </fieldset>
  )
}
