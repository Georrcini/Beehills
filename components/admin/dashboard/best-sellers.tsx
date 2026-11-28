import { cn } from "cn"

import { bestSellers } from "@/components/admin/dashboard/sample-data"
import { UnavailableControl, muted } from "@/components/admin/dashboard/unavailable-control"

/*
 * Best sellers, units sold in the last 7 days (sample). The PDF's
 * "How customers paid" section (UPI / COD / Cards) at the bottom of this card
 * is removed: COD is disabled at launch and no replacement split is invented.
 */
export function BestSellers() {
  return (
    <section aria-labelledby="dashboard-best-sellers" className="rounded-card bg-surface p-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 id="dashboard-best-sellers" className="text-[20px] leading-6 font-bold tracking-[-0.03em] text-ink">
            {bestSellers.title}
          </h2>
          <p className="mt-0.5 text-[14px] leading-5 text-ink-muted">{bestSellers.subtitle}</p>
        </div>
        <UnavailableControl label={`Open ${bestSellers.link}`} className={cn("text-[14.5px] leading-5", muted.link)}>
          {bestSellers.link}
        </UnavailableControl>
      </div>

      <ol className="mt-[10px]">
        {bestSellers.items.map((item, i) => (
          <li key={item.name} className="flex items-center gap-[14px] border-b border-hairline/30 py-[13px]">
            <span
              aria-hidden
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-lg text-[15px] font-bold text-ink",
                i === 0 ? "bg-honey" : "bg-hairline/25"
              )}
            >
              {i + 1}
            </span>
            <span className="min-w-0 flex-1 text-[15px] text-ink">{item.name}</span>
            <span className="text-[15px] font-bold text-ink">
              {item.units}
              <span className="sr-only"> units</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
