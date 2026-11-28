"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "cn"

import { adminNavGroups, type AdminNavBadge, type AdminNavItem } from "@/components/admin/admin-nav-items"
import { ComingSoonTag } from "@/components/site/coming-soon-tag"
import { siteContent } from "@/lib/content/site-content"

/*
 * Sidebar navigation (Admin component — Sidebar.pdf). The only client-side
 * part of the sidebar: it reads the current path to mark the active item.
 *
 *   - Enabled items are links; the current one gets the PDF's forest active state.
 *   - Disabled items ("Coming soon") keep their designed look but are not links,
 *     are not focusable and never navigate. The visible tag sits on the group
 *     heading while the group has any unbuilt item (or on the row, for
 *     Reports); each item also carries the note in its tooltip and
 *     screen-reader text.
 */
export function AdminNav() {
  return <AdminNavList pathname={usePathname()} />
}

/**
 * Dashboard ("/admin") is active only on /admin itself; other modules are also
 * active on their sub-pages (Admin Stage 3A: /admin/orders/[orderId]).
 */
function isActive(href: string, pathname: string | null) {
  if (!pathname) return false
  if (href === "/admin") return pathname === "/admin"
  return pathname === href || pathname.startsWith(`${href}/`)
}

/** Also the Suspense fallback (no active item) for routes whose path is only known at request time. */
export function AdminNavList({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Admin" className="mt-5">
      {adminNavGroups.map((group, index) => {
        // Admin Stage 3A: the heading tag stays while any item in the group is
        // still unbuilt (keeps Returns & refunds / Customers marked once Orders is live).
        const hasDisabled = group.items.some((item) => !item.enabled)
        const headingId = group.heading ? `admin-nav-${group.heading.toLowerCase()}` : undefined
        return (
          <div key={group.heading ?? index} className={cn(index > 0 && "pt-[22px]")}>
            {group.heading && (
              <div className="mb-2 flex h-4 items-center justify-between pr-2.5 pl-3">
                <h2 id={headingId} className="text-[11px] leading-4 font-bold tracking-[0.08em] text-ink-faint uppercase">
                  {group.heading}
                </h2>
                {hasDisabled && <ComingSoonTag hidden className={smallTag} />}
              </div>
            )}
            <ul aria-labelledby={headingId} className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.href}>
                  <AdminNavRow item={item} active={item.enabled && isActive(item.href, pathname)} showTag={!group.heading} />
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </nav>
  )
}

// The project's compact tag size (as in gifting-sections), so it fits the 16px heading line.
const smallTag = "px-1.5 py-[2px] text-[10px] text-ink-faint"

const rowClass = "flex h-10 items-center gap-3 rounded-[12px] pr-2.5 pl-[13px] text-[14px] leading-5"

function AdminNavRow({ item, active, showTag }: { item: AdminNavItem; active: boolean; showTag: boolean }) {
  const Icon = item.icon
  const content = (
    <>
      <Icon aria-hidden className="size-4 shrink-0" />
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {item.badge && <NavBadge badge={item.badge} />}
    </>
  )

  if (item.enabled) {
    return (
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          rowClass,
          "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-cream",
          active ? "bg-forest font-bold text-surface" : "font-medium text-ink"
        )}
      >
        {content}
      </Link>
    )
  }

  const note = siteContent.comingSoon.toLowerCase()
  return (
    <a
      role="link"
      aria-disabled="true"
      title={`${item.label} — ${note}`}
      className={cn(rowClass, "cursor-not-allowed font-medium text-ink")}
    >
      {content}
      <span className="sr-only"> ({note})</span>
      {showTag && <ComingSoonTag hidden className={smallTag} />}
    </a>
  )
}

const badgeTone: Record<AdminNavBadge["tone"], string> = {
  honey: "bg-honey font-bold text-ink",
  neutral: "bg-hairline/30 font-semibold text-ink",
  plain: "font-medium text-ink-faint",
  alert: "bg-[#fdeadc] font-semibold text-[#9f260b]",
}

/* Static reference values from the PDF — see admin-nav-items.ts. */
function NavBadge({ badge }: { badge: AdminNavBadge }) {
  return (
    <span
      data-slot="admin-nav-badge"
      className={cn(
        "inline-flex h-[22px] min-w-[22px] shrink-0 items-center justify-center rounded-full px-[7px] text-[12px] leading-none",
        badgeTone[badge.tone]
      )}
    >
      {badge.value}
    </span>
  )
}
