import { cn } from "cn"

import { ComingSoonTag } from "@/components/site/coming-soon-tag"
import { UnavailableButton } from "@/components/site/unavailable-button"
import { siteContent } from "@/lib/content/site-content"

/*
 * Designed forms with no backend yet (Contact message, corporate gifting
 * enquiry — approved D5). Rendered as `role="form"` rather than a <form>
 * element, so there is no submit mechanism at all: every control is disabled,
 * nothing can be typed or sent, and the send button carries a visible
 * "Coming soon" tag. The layout stays exactly as designed.
 */
export function DisabledForm({
  label,
  className,
  children,
}: {
  label: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div role="form" aria-label={`${label} (${siteContent.comingSoon.toLowerCase()})`} data-disabled="" className={className}>
      {children}
    </div>
  )
}

/** Label above a control (the control's id must match `htmlFor`). */
export function FormField({
  label,
  htmlFor,
  className,
  labelClassName,
  children,
}: {
  label: string
  htmlFor: string
  className?: string
  labelClassName?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn("flex flex-col", className)}>
      <label htmlFor={htmlFor} className={cn("text-[13.5px] leading-[15px] font-medium text-ink", labelClassName)}>
        {label}
      </label>
      {children}
    </div>
  )
}

/** Disabled send button with the visible "Coming soon" tag. */
export function DisabledSubmit({
  label,
  variant = "default",
  className,
  wrapperClassName,
}: {
  label: string
  variant?: "default" | "secondary"
  className?: string
  wrapperClassName?: string
}) {
  return (
    <UnavailableButton
      variant={variant}
      label={label}
      wrapperClassName={wrapperClassName}
      className={cn(
        "gap-2.5",
        variant === "default" ? "disabled:bg-forest/55" : "disabled:bg-honey/45 disabled:text-forest/75",
        className
      )}
    >
      {label}
      <ComingSoonTag hidden className={variant === "default" ? "border-on-forest/40" : undefined} />
    </UnavailableButton>
  )
}
