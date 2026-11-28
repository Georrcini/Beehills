import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

/* Multi-line field matching the bordered / underline input styles. */
const textareaVariants = cva(
  "w-full min-w-0 resize-none text-[14.5px] text-ink transition-colors outline-none placeholder:text-ink-placeholder disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        bordered:
          "min-h-[120px] rounded-[14px] border border-hairline bg-white px-4 py-3.5 focus-visible:border-forest focus-visible:ring-3 focus-visible:ring-ring/20",
        underline:
          "min-h-[96px] rounded-none border-0 border-b border-hairline bg-transparent px-0 py-2 text-[13px] focus-visible:border-forest",
      },
    },
    defaultVariants: {
      variant: "bordered",
    },
  }
)

type TextareaProps = React.ComponentProps<"textarea"> &
  VariantProps<typeof textareaVariants>

function Textarea({ className, variant, ...props }: TextareaProps) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(textareaVariants({ variant, className }))}
      {...props}
    />
  )
}

export { Textarea, textareaVariants }
