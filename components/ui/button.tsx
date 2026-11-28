import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

/*
 * BeeHills buttons: pill-shaped, Manrope Bold. Sizes follow the PDF references:
 *   sm      — header Cart pill (18 × 11 padding, 13.5px)
 *   default — hero / section CTAs (22 × 12 padding, 13.5px)
 *   lg      — newsletter Subscribe, large CTAs (28 × 17 padding, 14.5px)
 * For links, apply `buttonVariants()` to `next/link` instead of nesting.
 * `buttonVariants()` returns tailwind-merged classes, so variant overrides
 * (e.g. outline border colours) win over the base classes everywhere.
 */
const buttonCva = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border border-transparent bg-clip-padding font-bold whitespace-nowrap transition-colors outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/40 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        /* Forest pill — Cart, Add to cart, Sign in. */
        default: "bg-forest text-on-forest hover:bg-forest-700",
        /* Honey pill — Shop candles, Subscribe, Buy it now. */
        secondary: "bg-honey text-forest hover:bg-gold",
        /* Ink outline on cream — View all, Read our story. */
        outline: "border-ink bg-transparent text-ink hover:bg-ink/5",
        /* Cream outline on forest panels — Shop now. */
        "outline-inverse":
          "border-on-forest bg-transparent text-on-forest hover:bg-on-forest/10",
        ghost: "text-ink hover:bg-ink/5",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:ring-destructive/20",
        link: "rounded-none px-0 text-forest underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-10 gap-2 px-[18px] text-[13.5px]",
        default: "h-[42px] gap-2 px-[22px] text-[13.5px]",
        lg: "h-[54px] gap-2 px-7 text-[14.5px]",
        /* Round icon buttons — quick add "+", carousel arrows, social links. */
        "icon-sm": "size-8",
        icon: "size-10",
        "icon-lg": "size-[46px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function buttonVariants(props?: Parameters<typeof buttonCva>[0]): string {
  return cn(buttonCva(props))
}

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonCva>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={buttonVariants({ variant, size, className })}
      {...props}
    />
  )
}

export { Button, buttonVariants }
