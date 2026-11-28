import { cn } from "cn"

/*
 * Page title block: eyebrow (13px) + Young Serif title with an optional
 * Instrument Serif italic accent + optional side description (15.5px).
 *
 *   <PageTitle eyebrow="The launch collection" title="Shop all" accent="candles" />
 *   <PageTitle title="From the Western Ghats" accent="to your home" accentOnNewLine />
 */
type PageTitleProps = {
  eyebrow?: string
  title: React.ReactNode
  accent?: React.ReactNode
  /** Put the italic accent on its own line (Process, Story, Contact). */
  accentOnNewLine?: boolean
  description?: React.ReactNode
  /** Title size in px — the PDFs use 80–92px depending on the page. */
  size?: number
  className?: string
}

export function PageTitle({
  eyebrow,
  title,
  accent,
  accentOnNewLine = false,
  description,
  size = 80,
  className,
}: PageTitleProps) {
  return (
    <div className={cn("container-site flex items-end justify-between gap-10", className)}>
      <div className="flex flex-col gap-2">
        {eyebrow && <p className="text-[13px] font-semibold text-ink-muted">{eyebrow}</p>}
        <h1 className="font-heading leading-none text-forest" style={{ fontSize: size }}>
          {title}
          {accent && (
            <>
              {accentOnNewLine ? <br /> : " "}
              <em className="font-accent text-[1.1em] leading-none font-normal">{accent}</em>
            </>
          )}
        </h1>
      </div>
      {description && (
        <p className="w-[400px] shrink-0 pb-2 text-[15.5px] leading-[1.55] text-ink-muted">
          {description}
        </p>
      )}
    </div>
  )
}
