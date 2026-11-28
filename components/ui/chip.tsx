import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

/*
 * Pill-shaped chips. Export `chipVariants` so links (e.g. shop filters driven by
 * URL search params) can share the exact styling.
 *
 *   filter   — Shop / Help filter chips; active state = filled forest
 *   tag      — small info tags (e.g. "Raw beeswax" on process steps)
 *   category — homepage category chips with a round thumbnail slot
 */
const chipCva = cva(
  "inline-flex shrink-0 items-center justify-center rounded-full border whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
  {
    variants: {
      variant: {
        filter:
          "h-[42px] border-hairline bg-transparent px-5 text-[13.5px] font-medium text-ink hover:bg-ink/5",
        tag: "h-[26px] border-hairline bg-surface px-3 text-[11.5px] font-bold text-forest",
        category:
          "h-12 gap-2.5 border-hairline bg-surface pr-[18px] pl-1.5 text-[14px] font-medium text-ink",
      },
      active: {
        true: "",
        false: "",
      },
    },
    compoundVariants: [
      {
        variant: "filter",
        active: true,
        className: "border-forest bg-forest text-on-forest hover:bg-forest",
      },
    ],
    defaultVariants: {
      variant: "filter",
      active: false,
    },
  }
)

/* Returns tailwind-merged classes so the active state overrides base colours. */
function chipVariants(props?: Parameters<typeof chipCva>[0]): string {
  return cn(chipCva(props))
}

type ChipProps = React.ComponentProps<"span"> & VariantProps<typeof chipCva>

function Chip({ className, variant, active, ...props }: ChipProps) {
  return (
    <span
      data-slot="chip"
      className={chipVariants({ variant, active, className })}
      {...props}
    />
  )
}

export { Chip, chipVariants }
