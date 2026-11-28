import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

/*
 * Small pills used across the storefront. Covers both product badges and
 * availability status pills so there is a single implementation.
 *
 *   forest       — product card badge ("Bestseller", "Tall", "Gifting")
 *   honey        — "Coming soon" chip (Story page, coming-soon tiles)
 *   new          — compact "New" marker (footer link variant)
 *   available    — Sizes table status
 *   coming-soon  — Sizes table status
 */
const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center rounded-full font-bold whitespace-nowrap",
  {
    variants: {
      variant: {
        forest: "bg-forest px-3 py-1.5 text-[11.5px] text-on-forest",
        honey: "bg-honey px-3 py-1.5 text-[11.5px] text-forest",
        new: "bg-honey px-2 py-px text-[11px] text-forest",
        available: "bg-forest px-2.5 py-1 text-[11px] text-on-forest",
        "coming-soon": "bg-honey px-2.5 py-1 text-[11px] text-forest",
      },
    },
    defaultVariants: {
      variant: "forest",
    },
  }
)

type BadgeProps = React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant, className }))}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
