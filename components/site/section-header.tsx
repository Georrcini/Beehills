import { cn } from "cn"

/*
 * Section heading row: eyebrow + Young Serif title (with optional italic
 * accent) on the left, an optional action (button/link) or note on the right.
 */
type SectionHeaderProps = {
  eyebrow?: string
  title: React.ReactNode
  accent?: React.ReactNode
  /** Right-hand content: a button, link or short note. */
  aside?: React.ReactNode
  /** Title size in px — section titles in the PDFs are 44–57px. */
  size?: number
  as?: "h2" | "h3"
  className?: string
  titleClassName?: string
}

export function SectionHeader({
  eyebrow,
  title,
  accent,
  aside,
  size = 52,
  as: Heading = "h2",
  className,
  titleClassName,
}: SectionHeaderProps) {
  return (
    <div className={cn("flex items-end justify-between gap-10", className)}>
      <div className="flex flex-col gap-2">
        {eyebrow && <p className="text-[13px] font-semibold text-ink-muted">{eyebrow}</p>}
        <Heading
          className={cn("font-heading leading-[1.05] text-forest", titleClassName)}
          style={{ fontSize: size }}
        >
          {title}
          {accent && (
            <>
              {" "}
              <em className="font-accent text-[1.1em] font-normal">{accent}</em>
            </>
          )}
        </Heading>
      </div>
      {aside && <div className="shrink-0">{aside}</div>}
    </div>
  )
}
