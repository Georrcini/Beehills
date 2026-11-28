import type { VariantProps } from "class-variance-authority"
import { cn } from "cn"

import { Button, buttonVariants } from "@/components/ui/button"
import { siteContent } from "@/lib/content/site-content"

/*
 * A designed action whose backend/page does not exist yet. It keeps the exact
 * designed appearance, is disabled (no fake behaviour, no input collected) and
 * is announced/tooltipped as "coming soon".
 */
type UnavailableButtonProps = VariantProps<typeof buttonVariants> & {
  children: React.ReactNode
  /** Accessible name when the button has no text (icon-only). */
  label?: string
  className?: string
  wrapperClassName?: string
}

export function UnavailableButton({
  children,
  label,
  variant,
  size,
  className,
  wrapperClassName,
}: UnavailableButtonProps) {
  const note = siteContent.comingSoon.toLowerCase()
  return (
    <span
      title={label ? `${label} — ${note}` : siteContent.comingSoon}
      className={cn("inline-flex", wrapperClassName)}
    >
      <Button
        type="button"
        variant={variant}
        size={size}
        disabled
        aria-label={label ? `${label} (${note})` : undefined}
        className={cn("disabled:cursor-not-allowed disabled:opacity-100", className)}
      >
        {children}
        {!label && <span className="sr-only"> ({note})</span>}
      </Button>
    </span>
  )
}
