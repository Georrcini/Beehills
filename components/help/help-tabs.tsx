"use client"

import { useEffect, useState } from "react"
import { cn } from "cn"

import { chipVariants } from "@/components/ui/chip"
import type { HelpTab } from "@/lib/content/help"

/*
 * Help tabs as in-page navigation (approved D4): plain anchor links to the
 * page's sections, so direct links (/help#sizes), back/forward and
 * no-JavaScript all work. The highlighted tab follows the URL hash; "FAQ" is
 * active by default. No filtering.
 */
export function HelpTabs({ tabs }: { tabs: HelpTab[] }) {
  const [active, setActive] = useState(tabs[0]?.id)

  useEffect(() => {
    const sync = () => {
      const hash = decodeURIComponent(window.location.hash.slice(1))
      setActive(tabs.some((tab) => tab.id === hash) ? hash : tabs[0]?.id)
    }
    sync()
    window.addEventListener("hashchange", sync)
    window.addEventListener("popstate", sync)
    return () => {
      window.removeEventListener("hashchange", sync)
      window.removeEventListener("popstate", sync)
    }
  }, [tabs])

  return (
    <nav aria-label="Help topics" className="mt-6 flex gap-2">
      {tabs.map((tab) => {
        const isActive = tab.id === active
        return (
          <a
            key={tab.id}
            href={`#${tab.id}`}
            aria-current={isActive ? "location" : undefined}
            onClick={() => setActive(tab.id)}
            className={cn(chipVariants({ variant: "filter", active: isActive }), "h-11 px-[21px] text-[13.5px]")}
          >
            {tab.label}
          </a>
        )
      })}
    </nav>
  )
}
