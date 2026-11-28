import { cn } from "cn"

import { siteContent } from "@/lib/content/site-content"

/*
 * Small visible "Coming soon" tag for designed controls whose feature is not
 * built yet (same look as the cart's disabled checkout tag). Decorative for
 * screen readers when the control's own label already says "coming soon".
 */
export function ComingSoonTag({ className, hidden = false }: { className?: string; hidden?: boolean }) {
  return (
    <span
      data-slot="coming-soon"
      aria-hidden={hidden || undefined}
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border border-current/25 px-2 py-[3px] text-[11px] leading-none font-semibold tracking-wide",
        className
      )}
    >
      {siteContent.comingSoon}
    </span>
  )
}
