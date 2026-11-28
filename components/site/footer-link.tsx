import Link from "next/link"
import { cn } from "cn"

import type { NavLink } from "@/lib/content/navigation"
import { siteContent } from "@/lib/content/site-content"

/*
 * A footer link, or — when its destination page does not exist yet — muted,
 * non-interactive text announced as "coming soon" to assistive technology.
 */
export function FooterLink({ link, className }: { link: NavLink; className?: string }) {
  if (link.unavailable) {
    return (
      <span
        className={cn("cursor-default opacity-55", className)}
        title={siteContent.comingSoon}
      >
        {link.label}
        <span className="sr-only"> ({siteContent.comingSoon.toLowerCase()})</span>
      </span>
    )
  }

  return (
    <Link
      href={link.href}
      className={cn("transition-opacity hover:opacity-75", className)}
    >
      {link.label}
    </Link>
  )
}
