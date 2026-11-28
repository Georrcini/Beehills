import { ArrowUpIcon } from "lucide-react"
import { cn } from "cn"

import { revenue } from "@/components/admin/dashboard/sample-data"

/*
 * Revenue, last 14 days (sample). The bars are the PDF's drawn proportions;
 * no per-day amounts exist in the design, so none are shown or invented.
 */
export function RevenueChart() {
  const last = revenue.bars.length - 1
  return (
    <section aria-labelledby="dashboard-revenue" className="rounded-card bg-surface p-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 id="dashboard-revenue" className="text-[20px] leading-6 font-bold tracking-[-0.03em] text-ink">
            {revenue.title}
          </h2>
          <p className="mt-0.5 text-[14px] leading-5 text-ink-muted">{revenue.subtitle}</p>
        </div>
        <div className="text-right">
          <p className="text-[30px] leading-8 font-bold tracking-[-0.04em] text-ink">{revenue.total}</p>
          <p className="mt-0.5 flex items-center justify-end gap-1 text-[14.5px] leading-5 font-bold text-forest">
            <ArrowUpIcon aria-hidden className="size-3.5" strokeWidth={2.75} />
            <span className="sr-only">up </span>
            {revenue.delta}
          </p>
        </div>
      </div>

      <div
        role="img"
        aria-label="Bar chart of daily revenue over the last 14 days, sample data. Today is the highest day."
        className="relative mt-[19px] h-[210px]"
      >
        {[0, 1, 2].map((line) => (
          <span key={line} aria-hidden className="absolute inset-x-0 border-t border-hairline/30" style={{ top: `${(line * 100) / 3}%` }} />
        ))}
        <div className="absolute inset-0 flex items-end gap-[10px]">
          {revenue.bars.map((height, i) => (
            <span
              key={i}
              className={cn("flex-1 rounded-t-[9px]", i === last ? "bg-honey" : "bg-placeholder-2")}
              style={{ height: `${height * 100}%` }}
            />
          ))}
        </div>
      </div>

      <div aria-hidden className="relative mt-[12px] h-5 text-[13.5px] leading-5 text-ink-muted">
        <span className="absolute left-0">{revenue.axis.start}</span>
        <span
          className="absolute -translate-x-1/2"
          // The PDF centres "14 Nov" on the chart's midpoint (the gap after the 7th bar).
          style={{ left: `${((revenue.axis.middleIndex + 1) * 100) / revenue.bars.length}%` }}
        >
          {revenue.axis.middle}
        </span>
        <span className="absolute right-0 font-bold text-ink">{revenue.axis.end}</span>
      </div>

      <ul className="mt-[18px] flex gap-5 text-[13.5px] leading-5 text-ink-muted">
        <li className="flex items-center gap-2">
          <span aria-hidden className="size-2.5 rounded-[3px] bg-placeholder-2" />
          {revenue.legend.previous}
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden className="size-2.5 rounded-[3px] bg-honey" />
          {revenue.legend.today}
        </li>
      </ul>
    </section>
  )
}
