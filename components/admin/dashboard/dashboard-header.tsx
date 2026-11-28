import { BellIcon, CheckIcon, SearchIcon } from "lucide-react"

import { header } from "@/components/admin/dashboard/sample-data"
import { UnavailableControl, muted } from "@/components/admin/dashboard/unavailable-control"
import { siteContent } from "@/lib/content/site-content"

/* Date + "Sample data" tag, greeting, and the search / notifications / process actions (all disabled). */
export function DashboardHeader() {
  const note = siteContent.comingSoon.toLowerCase()
  return (
    <header className="flex items-center justify-between gap-6">
      <div className="min-w-0">
        <p className="flex items-center gap-2.5 text-[14px] leading-5 text-ink-muted">
          {header.date}
          <span className="inline-flex h-5 items-center rounded-badge bg-[#ffe29a] px-2 text-[12.5px] font-semibold text-[#5c4300]">
            {header.sampleTag}
          </span>
        </p>
        <h1 className="mt-1 text-[34px] leading-[42px] font-bold tracking-[-0.035em] text-ink">
          {header.greeting} {header.adminName}
        </h1>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        <label title={`Search — ${note}`} className="flex h-[46px] w-[279px] cursor-not-allowed items-center gap-2 rounded-full border border-hairline/50 bg-surface/60 pr-2.5 pl-4">
          <SearchIcon aria-hidden className="size-4 shrink-0 text-ink-placeholder" />
          <input
            type="search"
            disabled
            aria-label={`Search orders and customers (${note})`}
            placeholder={header.searchPlaceholder}
            className="min-w-0 flex-1 cursor-not-allowed bg-transparent text-[14px] text-ink outline-none placeholder:text-ink-placeholder"
          />
          <kbd className="inline-flex h-6 shrink-0 items-center rounded-md border border-hairline/50 px-1.5 font-sans text-[12px] text-ink-placeholder">
            {header.searchShortcut}
          </kbd>
        </label>

        <UnavailableControl
          label="Notifications"
          className="relative grid size-[46px] place-items-center rounded-full border border-hairline/50 bg-surface/60 text-ink-placeholder"
        >
          <BellIcon aria-hidden className="size-[18px]" />
          <span aria-hidden className="absolute top-[11px] right-[13px] size-[6px] rounded-full bg-[#e85f3b]/45" />
        </UnavailableControl>

        <UnavailableControl label={header.primaryAction} className={`inline-flex h-[46px] items-center gap-2 px-6 text-[15px] ${muted.primary}`}>
          <CheckIcon aria-hidden className="size-4" strokeWidth={2.5} />
          {header.primaryAction}
        </UnavailableControl>
      </div>
    </header>
  )
}
