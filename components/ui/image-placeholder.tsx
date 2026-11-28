import { cn } from "cn"

/*
 * Neutral block for photo slots that have no image in the PDF references yet
 * (Gifting, Cart, Login, Create account, ingredients, people). Designer-only
 * "Photo: …" annotations are intentionally NOT rendered.
 */
type ImagePlaceholderProps = React.ComponentProps<"div"> & {
  /** Describes the intended photo for assistive technology. */
  label?: string
}

function ImagePlaceholder({ className, label, ...props }: ImagePlaceholderProps) {
  return (
    <div
      data-slot="image-placeholder"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("bg-placeholder", className)}
      {...props}
    />
  )
}

export { ImagePlaceholder }
