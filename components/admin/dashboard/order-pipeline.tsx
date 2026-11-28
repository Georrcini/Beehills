import { ArrowRightIcon } from "lucide-react"
import { cn } from "cn"

import { pipeline } from "@/components/admin/dashboard/sample-data"
import { UnavailableControl } from "@/components/admin/dashboard/unavailable-control"
import { siteContent } from "@/lib/content/site-content"

/*
 * Order pipeline: period switch + five stage tiles (sample counts).
 * "7 days" is the shown period; 30 days / Quarter have no sample figures and
 * are disabled. Each tile's arrow (a link to that stage in the future Orders
 * module) is a disabled, muted control; the tiles keep their PDF colours.
 */
const tileTone = {
  honey: "bg-honey text-ink",
  neutral: "bg-hairline/25 text-ink",
  forest: "bg-forest text-surface",
} as const

export function OrderPipeline() {
  const note = siteContent.comingSoon.toLowerCase()
  return (
    <section aria-labelledby="dashboard-pipeline" className="rounded-card bg-surface p-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 id="dashboard-pipeline" className="text-[20px] leading-6 font-bold tracking-[-0.03em] text-ink">
            {pipeline.title}
          </h2>
          <p className="mt-0.5 text-[14px] leading-5 text-ink-muted">{pipeline.subtitle}</p>
        </div>
        <div role="group" aria-label="Period" className="flex h-[46px] items-center rounded-full bg-hairline/30 p-1">
          {pipeline.periods.map((period) =>
            period.available ? (
              <span
                key={period.label}
                aria-current="true"
                className="inline-flex h-[38px] items-center rounded-full bg-forest px-4 text-[15px] font-bold text-surface"
              >
                {period.label}
              </span>
            ) : (
              <span key={period.label} title={`${period.label} — ${note}`} className="inline-flex">
                <button
                  type="button"
                  disabled
                  aria-label={`${period.label} (${note})`}
                  className="h-[38px] cursor-not-allowed rounded-full px-4 text-[15px] font-bold text-ink-placeholder"
                >
                  {period.label}
                </button>
              </span>
            )
          )}
        </div>
      </div>

      <ul className="mt-[23px] grid grid-cols-5 gap-3">
        {pipeline.stages.map((stage) => (
          <li key={stage.label} className={cn("h-[164px] rounded-[20px] p-5", tileTone[stage.tone])}>
            <div className="flex h-5 items-center justify-between">
              <h3 className="text-[15px] leading-5 font-bold tracking-[-0.01em]">{stage.label}</h3>
              <UnavailableControl label={`Open ${stage.label} orders`} className="grid size-6 place-items-center opacity-35">
                <ArrowRightIcon aria-hidden className="size-[18px]" />
              </UnavailableControl>
            </div>
            <p className="mt-[25px] text-[48px] leading-none font-bold tracking-[-0.045em]">{stage.count}</p>
            <p
              className={cn(
                "mt-[11px] text-[15px] leading-5",
                stage.alert && "font-semibold text-[#a53108]",
                !stage.alert && (stage.tone === "forest" ? "text-[#cfe4c8]" : "text-ink-muted")
              )}
            >
              {stage.note}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}
