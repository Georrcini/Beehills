import type { ReactNode } from "react"
import { cn } from "cn"

import { siteContent } from "@/lib/content/site-content"

/*
 * A designed dashboard control with nothing to connect to yet (no orders,
 * search, notifications or reports module exists). Approved Stage 2 decision:
 * same size and position as the PDF, MUTED colours so it reads as disabled,
 * disabled for real, and "coming soon" in the tooltip and accessible name.
 * The page-level "Sample data" tag marks the whole screen as a preview.
 */
export function UnavailableControl({
  label,
  className,
  wrapperClassName,
  children,
}: {
  /** What the control would do, e.g. "Accept order #1086". */
  label: string
  className?: string
  wrapperClassName?: string
  children: ReactNode
}) {
  const note = siteContent.comingSoon.toLowerCase()
  return (
    <span title={`${label} — ${note}`} className={cn("inline-flex", wrapperClassName)}>
      <button type="button" disabled aria-label={`${label} (${note})`} className={cn("cursor-not-allowed", className)}>
        {children}
      </button>
    </span>
  )
}

/* Muted versions of the PDF's control styles. */
export const muted = {
  /** Forest filled pill (Process orders, Accept, Mark packed). */
  primary: "rounded-full bg-forest/40 font-bold text-surface",
  /** Outline pill (Print label). */
  outline: "rounded-full border border-hairline/70 font-bold text-ink-placeholder",
  /** Underlined green text link (View all, Reports). */
  link: "font-bold text-forest/45 underline decoration-forest/25 underline-offset-[5px]",
}
