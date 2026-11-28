import { Input as InputPrimitive } from "@base-ui/react/input"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

/*
 * Text inputs in the four styles used by the PDF references:
 *   bordered   — Login, Create account, Contact (white, hairline, 14px radius, 54px)
 *   underline  — Corporate gifting enquiry (hairline bottom border only)
 *   pill-dark  — Footer newsletter on forest
 *   pill-light — Help page search
 */
const inputVariants = cva(
  "w-full min-w-0 bg-clip-padding text-[14.5px] text-ink transition-colors outline-none placeholder:text-ink-placeholder disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        bordered:
          "h-[54px] rounded-[14px] border border-hairline bg-white px-4 focus-visible:border-forest focus-visible:ring-3 focus-visible:ring-ring/20",
        underline:
          "h-11 rounded-none border-0 border-b border-hairline bg-transparent px-0 text-[13px] focus-visible:border-forest",
        "pill-dark":
          "h-[54px] rounded-full border border-on-forest/45 bg-on-forest/6 px-[22px] text-[15px] text-on-forest placeholder:text-on-forest-muted focus-visible:border-on-forest",
        "pill-light":
          "h-14 rounded-full border border-hairline bg-surface px-6 text-[14px] focus-visible:border-forest focus-visible:ring-3 focus-visible:ring-ring/20",
      },
    },
    defaultVariants: {
      variant: "bordered",
    },
  }
)

type InputProps = InputPrimitive.Props & VariantProps<typeof inputVariants>

function Input({ className, variant, type, ...props }: InputProps) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(inputVariants({ variant, className }))}
      {...props}
    />
  )
}

export { Input, inputVariants }
