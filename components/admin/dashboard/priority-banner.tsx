import { cn } from "cn"

import { priorities } from "@/components/admin/dashboard/sample-data"
import { UnavailableControl } from "@/components/admin/dashboard/unavailable-control"

/*
 * "5 things need you today" (forest banner). The chips are status summaries;
 * only "late dispatches" carries the PDF's arrow (a link to the not-yet-built
 * Orders module), so only that one is a disabled, muted control.
 * "products out of stock" is a manual availability alert (sample value).
 */
export function PriorityBanner() {
  return (
    <section aria-labelledby="dashboard-priorities" className="flex items-center gap-0 rounded-panel bg-forest px-8 py-7">
      <div className="w-[301px] shrink-0 pr-6">
        <h2 id="dashboard-priorities" className="text-[22px] leading-7 font-bold tracking-[-0.03em] text-surface">
          {priorities.title}
        </h2>
        <p className="mt-1.5 max-w-[256px] text-[14.5px] leading-[19px] text-[#c8e5c9]">{priorities.note}</p>
      </div>

      <ul className="flex flex-col gap-[11px]">
        {priorities.rows.map((row, r) => (
          <li key={r}>
            <ul className="flex gap-2.5">
              {row.map((chip) => {
                const body = (
                  <>
                    <span className="text-[20px] leading-none font-extrabold">{chip.count}</span>
                    <span className="text-[15px] leading-5 font-semibold tracking-[-0.01em]">
                      {chip.label}
                      {chip.link && " →"}
                    </span>
                  </>
                )
                const base = "flex h-[52px] items-center gap-2.5 rounded-inner px-[18px]"
                return (
                  <li key={chip.label}>
                    {chip.link ? (
                      <UnavailableControl label={`View ${chip.count} ${chip.label}`} className={cn(base, "bg-honey/55 text-ink/70")}>
                        {body}
                      </UnavailableControl>
                    ) : (
                      <span className={cn(base, "bg-forest-700 text-surface")}>{body}</span>
                    )}
                  </li>
                )
              })}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  )
}
