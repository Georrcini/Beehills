import { cn } from "cn"

import { UnavailableControl, muted } from "@/components/admin/dashboard/unavailable-control"
import { orderDetailCopy as copy } from "@/lib/admin/orders/sample-orders"
import type { OrderDetail } from "@/lib/admin/orders/types"
import { siteContent } from "@/lib/content/site-content"

/*
 * Activity & internal notes. The private note box and "Save note" are disabled
 * (notes need the backend). The history is sample data; "Order confirmed" no
 * longer claims "all items in stock" (no inventory).
 */
export function OrderActivity({ order }: { order: OrderDetail }) {
  const note = siteContent.comingSoon.toLowerCase()
  return (
    <section aria-labelledby="order-activity" className="rounded-card bg-surface px-6 pt-6 pb-[18px]">
      <h2 id="order-activity" className="text-[18px] leading-6 font-bold tracking-[-0.02em] text-ink">
        {copy.activityTitle}
      </h2>
      <label htmlFor="order-note" className="mt-3 block text-[12.5px] leading-[18px] font-bold text-ink">
        {copy.noteLabel}
      </label>
      <div className="mt-[13px] flex gap-2">
        <span title={`${copy.noteLabel} — ${note}`} className="block min-w-0 flex-1">
          <textarea
            id="order-note"
            disabled
            aria-label={`${copy.noteLabel} (${note})`}
            placeholder={copy.notePlaceholder}
            className="block h-[54px] w-full cursor-not-allowed resize-none rounded-[14px] border border-hairline/50 bg-white/50 px-3 py-[9px] text-[13px] placeholder:text-ink-placeholder/70"
          />
        </span>
        <UnavailableControl label={copy.saveNote} className={cn("h-[54px] w-[90px] text-[13px]", muted.primary)}>
          {copy.saveNote}
        </UnavailableControl>
      </div>
      <ol className="mt-2.5" aria-label="Activity history (sample data)">
        {order.activity.map((entry) => (
          <li key={entry.text} className="flex items-center gap-[13px] border-b border-hairline/30 py-[10.5px] text-[13px] leading-5">
            <span aria-hidden className="size-[7px] shrink-0 rounded-full bg-forest" />
            <span className="flex-1 text-ink">{entry.text}</span>
            <span className="text-[12px] text-ink-muted">{entry.when}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
