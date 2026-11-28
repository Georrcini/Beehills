"use client"

import { Suspense } from "react"
import Link from "next/link"
import { useSelectedLayoutSegment } from "next/navigation"
import { cn } from "cn"

import { headerNav } from "@/lib/content/navigation"

/*
 * Header primary navigation; the current section is forest + underlined (per PDFs).
 *
 * The active segment is URL data. On routes with runtime params (e.g.
 * /shop/[slug]) Cache Components requires reading it inside <Suspense>; the
 * fallback renders the identical links without the active state. Fully static
 * routes resolve it at prerender time, so they never show the fallback.
 */
export function SiteNavLinks() {
  return (
    <Suspense fallback={<NavList segment={null} />}>
      <ActiveNavLinks />
    </Suspense>
  )
}

function ActiveNavLinks() {
  return <NavList segment={useSelectedLayoutSegment()} />
}

function NavList({ segment }: { segment: string | null }) {
  return (
    <nav aria-label="Primary">
      <ul className="flex items-center gap-7 text-[15px] font-medium">
        {headerNav.map((link) => {
          const isActive = segment === link.segment
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "underline-offset-[5px] transition-colors hover:text-forest",
                  isActive ? "text-forest underline" : "text-ink"
                )}
              >
                {link.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
