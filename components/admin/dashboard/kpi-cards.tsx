import { ArrowDownIcon, ArrowUpIcon } from "lucide-react"
import { cn } from "cn"

import { kpis } from "@/components/admin/dashboard/sample-data"

/* Four headline figures (sample values from the PDF); the last one is the honey highlight card. */
export function KpiCards() {
  return (
    <section aria-label="Key figures (sample data)" className="grid grid-cols-4 gap-4">
      {kpis.map((kpi) => {
        const Arrow = kpi.direction === "up" ? ArrowUpIcon : ArrowDownIcon
        return (
          <article
            key={kpi.label}
            className={cn("rounded-card px-6 pt-[21px] pb-[22px]", kpi.highlight ? "bg-honey" : "bg-surface")}
          >
            <p className={cn("flex justify-between text-[14px] leading-5", kpi.highlight ? "text-ink/80" : "text-ink-muted")}>
              <span>{kpi.label}</span>
              <span>{kpi.period}</span>
            </p>
            <p className="mt-[15px] text-[38px] leading-none font-bold tracking-[-0.04em] text-ink">{kpi.value}</p>
            <p className={cn("mt-[15px] flex items-center gap-2 text-[14px] leading-5", kpi.highlight ? "text-ink/80" : "text-ink-muted")}>
              <span
                className={cn(
                  "inline-flex h-[25px] items-center gap-1 rounded-lg px-2 font-bold text-forest",
                  kpi.highlight ? "bg-surface/60" : "bg-[#dcecd2]"
                )}
              >
                <Arrow aria-hidden className="size-3.5" strokeWidth={2.75} />
                <span className="sr-only">{kpi.direction === "up" ? "up" : "down"} </span>
                {kpi.delta}
              </span>
              {kpi.note}
            </p>
          </article>
        )
      })}
    </section>
  )
}
