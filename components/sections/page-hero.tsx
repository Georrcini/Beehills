import { cn } from "cn"

/*
 * Content-page title (Process, Story, Contact): eyebrow, a Young Serif title
 * line, the Instrument Serif italic accent on its own line, and an optional
 * description pinned to the bottom right. Unlike PageTitle (Shop), the title
 * keeps the full container width — in these PDFs the description sits beside
 * the accent line, not beside the whole title.
 */
type PageHeroProps = {
  eyebrow: string
  title: React.ReactNode
  accent: React.ReactNode
  description?: React.ReactNode
  /** Title size in px; the accent is 1.1× (80/88 Process & Contact, 84/92 Story). */
  size?: number
  /** Distance between the two title lines in px. */
  lineGap?: number
  /** Description column width in px (its right edge is the container edge). */
  descriptionWidth?: number
  /** Description bottom offset in px from the title block's bottom. */
  descriptionOffset?: number
  className?: string
}

export function PageHero({
  eyebrow,
  title,
  accent,
  description,
  size = 80,
  lineGap = 84,
  descriptionWidth = 378,
  descriptionOffset = -15,
  className,
}: PageHeroProps) {
  return (
    <div className={cn("container-site relative", className)}>
      <p className="text-[13px] font-semibold text-ink-muted">{eyebrow}</p>
      <h1 className="mt-[-6px] font-heading text-forest" style={{ fontSize: size, lineHeight: `${lineGap}px` }}>
        <span className="block">{title}</span>
        <em className="block font-accent text-[1.1em] font-normal">{accent}</em>
      </h1>
      {description && (
        <p
          className="absolute right-10 text-[15.5px] leading-[24px] text-ink-muted"
          style={{ width: descriptionWidth, bottom: descriptionOffset }}
        >
          {description}
        </p>
      )}
    </div>
  )
}
