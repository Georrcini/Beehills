import Link from "next/link"
import { cn } from "cn"

import { buttonVariants } from "@/components/ui/button"

/*
 * Honey call-to-action band with a title (and optional line of text) on the
 * left and one forest button on the right — Help "Still have a question?",
 * Contact "Looking for a quick answer?".
 */
type HoneyCtaBandProps = {
  title: string
  text?: string
  action: { label: string; href: string }
  /** Title size in px (36 Help, 40 Contact). */
  titleSize?: number
  className?: string
  bandClassName?: string
  /** Nudges the title block (optical alignment with the PDF). */
  contentClassName?: string
}

export function HoneyCtaBand({ title, text, action, titleSize = 36, className, bandClassName, contentClassName }: HoneyCtaBandProps) {
  return (
    <section aria-label={title} className={cn("container-site", className)}>
      <div className={cn("flex items-center justify-between gap-10 rounded-card bg-honey text-forest", bandClassName)}>
        <div className={contentClassName}>
          <h2 className="font-heading leading-[1.2]" style={{ fontSize: titleSize }}>
            {title}
          </h2>
          {text && <p className="mt-[14px] text-[15px]">{text}</p>}
        </div>
        <Link href={action.href} className={cn(buttonVariants(), "h-[47px] px-6 text-[14px] whitespace-pre")}>
          {action.label}
        </Link>
      </div>
    </section>
  )
}
