import { ArrowUpRightIcon, LogOutIcon, PanelLeftIcon } from "lucide-react"
import { Suspense } from "react"

import { AdminNav, AdminNavList } from "@/components/admin/admin-nav"
import { BrandMark } from "@/components/site/brand-mark"
import { siteContent } from "@/lib/content/site-content"

/*
 * Admin sidebar (Admin component — Sidebar.pdf), Admin Stage 1.
 * Server component; only the navigation's active state runs on the client.
 *
 * Everything here is the PDF's static reference content, not live data:
 *   - Store card ("Beehills Store · Shopify · Live · Taking orders") — no store
 *     integration exists; the arrow is decorative (no destination approved).
 *   - Profile card ("[Admin name]", "Owner", "AD") — placeholder; no admin
 *     account is read. Admin authentication is handled separately.
 *
 * Not built yet (approved): the collapse button and sign-out are shown as
 * designed but disabled, with "coming soon" tooltips and screen-reader text.
 * No collapsed-sidebar design has been supplied.
 */

const store = { name: "Beehills Store", detail: "Shopify · Live · Taking orders" }
const profile = { initials: "AD", name: "[Admin name]", role: "Owner" }
const note = siteContent.comingSoon.toLowerCase()

export function AdminSidebar() {
  return (
    <div className="flex min-h-full flex-col px-4 pt-5 pb-5">
      {/* Brand */}
      <div className="flex h-9 items-center justify-between px-1">
        <span className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-full bg-forest">
            <BrandMark tone="cream" size={21} alt="" />
          </span>
          <span className="text-[19px] leading-none font-extrabold tracking-[-0.04em] text-ink">BeeHills</span>
        </span>
        <span title={`Collapse sidebar — ${note}`} className="inline-flex">
          <button
            type="button"
            disabled
            aria-label={`Collapse sidebar (${note})`}
            className="grid size-[34px] cursor-not-allowed place-items-center rounded-[10px] border border-hairline/50 bg-surface text-ink"
          >
            <PanelLeftIcon aria-hidden className="size-4" />
          </button>
        </span>
      </div>

      {/* Store */}
      <div className="mt-5 flex items-center gap-2 rounded-[14px] border border-hairline/50 bg-surface py-[11px] pr-[15px] pl-[14px]">
        <span aria-hidden className="mt-[6px] size-2 shrink-0 self-start rounded-full bg-[#3ba55b]" />
        <p className="ml-0.5 min-w-0 flex-1">
          <span className="block text-[13.5px] leading-[18px] font-bold text-ink">{store.name}</span>
          <span className="block pr-1 text-[12px] leading-4 text-ink-muted">{store.detail}</span>
        </p>
        <ArrowUpRightIcon aria-hidden className="size-3 shrink-0 text-ink-muted" strokeWidth={2.5} />
      </div>

      <Suspense fallback={<AdminNavList pathname={null} />}>
        <AdminNav />
      </Suspense>

      {/* Profile */}
      <div className="mt-auto pt-6">
        <div className="flex items-center gap-2.5 rounded-[14px] border border-hairline/50 bg-surface py-2.5 pr-3 pl-2.5">
          <span
            aria-hidden
            className="grid size-9 shrink-0 place-items-center rounded-full bg-honey text-[13px] font-bold text-ink"
          >
            {profile.initials}
          </span>
          <p className="min-w-0 flex-1">
            <span className="block truncate text-[13.5px] leading-[18px] font-bold text-ink">{profile.name}</span>
            <span className="block text-[12px] leading-4 text-ink-muted">{profile.role}</span>
          </p>
          <span title={`Sign out — ${note}`} className="inline-flex">
            <button
              type="button"
              disabled
              aria-label={`Sign out (${note})`}
              className="grid size-7 cursor-not-allowed place-items-center rounded-md text-ink"
            >
              {/* The PDF's icon is lucide's log-out mirrored (arrow pointing left). */}
              <LogOutIcon aria-hidden className="size-4 -scale-x-100" />
            </button>
          </span>
        </div>
      </div>
    </div>
  )
}
