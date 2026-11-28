"use client"

import { useState } from "react"
import { cn } from "cn"

import { dispatch, type DispatchOrder, type DispatchStatus } from "@/components/admin/dashboard/sample-data"
import { UnavailableControl, muted } from "@/components/admin/dashboard/unavailable-control"

/*
 * Today's dispatch (approved Stage 2 decisions): full width, since the
 * Waitlists and Cash on delivery cards beside it were removed; the two
 * COD-paid sample rows are removed and the filter counts are derived from the
 * remaining sample rows. The filter pills work in the browser on these sample
 * rows only (nothing is fetched); a filter with no rows is disabled. Row
 * actions and "View all" are disabled, muted controls.
 */
type FilterKey = "all" | DispatchStatus

const statusTone: Record<DispatchStatus, { pill: string; dot: string }> = {
  new: { pill: "bg-[#feedb7] text-[#5f4800]", dot: "bg-[#5f4800]" },
  late: { pill: "bg-[#f9e3d6] text-[#a53108]", dot: "bg-[#a53108]" },
  packed: { pill: "bg-[#dcebd4] text-forest", dot: "bg-forest" },
  shipped: { pill: "bg-hairline/30 text-ink-muted", dot: "bg-ink-muted" },
}

const count = (key: FilterKey) =>
  key === "all" ? dispatch.orders.length : dispatch.orders.filter((order) => order.status === key).length

export function TodaysDispatch() {
  const [filter, setFilter] = useState<FilterKey>("all")
  const rows = filter === "all" ? dispatch.orders : dispatch.orders.filter((order) => order.status === filter)

  return (
    <section aria-labelledby="dashboard-dispatch" className="rounded-card bg-surface px-6 pt-6 pb-[22px]">
      <div className="flex items-start justify-between gap-6">
        <div>
          <h2 id="dashboard-dispatch" className="text-[20px] leading-6 font-bold tracking-[-0.03em] text-ink">
            {dispatch.title}
          </h2>
          <p className="mt-0.5 text-[14px] leading-5 text-ink-muted">{dispatch.subtitle}</p>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="mr-1 text-[14px] text-ink-muted">{dispatch.pickupLabel}</span>
          <ul className="flex gap-2.5">
            {dispatch.pickups.map((pickup) => (
              <li
                key={pickup.time}
                className={cn(
                  "inline-flex h-9 items-center rounded-full px-[14px] text-[14.5px]",
                  pickup.state === "past" && "bg-hairline/30 text-ink-faint line-through",
                  pickup.state === "next" && "bg-forest font-bold text-surface",
                  pickup.state === "later" && "bg-hairline/30 text-ink"
                )}
              >
                {pickup.state === "past" && <span className="sr-only">Passed: </span>}
                {pickup.time}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div role="group" aria-label="Filter orders" className="mt-[21px] flex gap-2.5">
        {dispatch.filters.map(({ key, label }) => {
          const n = count(key as FilterKey)
          const active = filter === key
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              disabled={n === 0}
              onClick={() => setFilter(key as FilterKey)}
              className={cn(
                "inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-[15px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
                active ? "border-ink bg-ink text-surface" : "border-hairline/60 bg-surface text-ink",
                n === 0 && "cursor-not-allowed border-hairline/40 text-ink-placeholder"
              )}
            >
              {label}
              <span className={cn("font-normal", active ? "text-surface/75" : "text-ink-muted", n === 0 && "text-ink-placeholder")}>{n}</span>
            </button>
          )
        })}
      </div>

      <table className="-mx-2 mt-[29px] w-[calc(100%+16px)] border-collapse text-left">
        <thead>
          <tr className="border-b border-hairline/35 text-[13px] leading-5 text-ink-muted">
            <th scope="col" className="w-[130px] px-3 pb-2 font-medium">{dispatch.columns.order}</th>
            <th scope="col" className="px-3 pb-2 font-medium">{dispatch.columns.customer}</th>
            <th scope="col" className="w-[120px] px-3 pb-2 font-medium">{dispatch.columns.payment}</th>
            <th scope="col" className="w-[260px] px-3 pb-2 font-medium">{dispatch.columns.status}</th>
            <th scope="col" className="w-[160px] px-3 pb-2 text-right font-medium">{dispatch.columns.next}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((order) => (
            <DispatchRow key={order.id} order={order} />
          ))}
        </tbody>
      </table>

      <p className="mt-[22px]">
        <UnavailableControl label="View all orders awaiting dispatch" className={cn("text-[15px] leading-5", muted.link)}>
          {dispatch.viewAll}
        </UnavailableControl>
      </p>
    </section>
  )
}

function DispatchRow({ order }: { order: DispatchOrder }) {
  const tone = statusTone[order.status]
  return (
    <tr className="border-b border-hairline/35">
      <td className="px-3 py-[14.5px] align-middle">
        <span className="block text-[15px] leading-5 font-bold text-ink">{order.id}</span>
        <span className="block text-[13.5px] leading-[19px] text-ink-muted">{order.placed}</span>
      </td>
      <td className="px-3 py-[14.5px] align-middle">
        <span className="block text-[15px] leading-5 font-bold text-ink">{order.customer}</span>
        <span className="block text-[13.5px] leading-[19px] text-ink-muted">{order.items}</span>
      </td>
      <td className="px-3 py-[14.5px] align-middle text-[14.5px] text-ink">{order.payment}</td>
      <td className="px-3 py-[14.5px] align-middle">
        <span className={cn("inline-flex h-[27px] items-center gap-1.5 rounded-full px-[11px] text-[13.5px] font-semibold", tone.pill)}>
          <span aria-hidden className={cn("size-1.5 rounded-full", tone.dot)} />
          {order.statusLabel}
        </span>
      </td>
      <td className="px-3 py-[14.5px] text-right align-middle">
        <UnavailableControl
          label={`${order.nextStep} — order ${order.id}`}
          className={cn("inline-flex h-[37px] items-center px-4 text-[15px]", order.nextStepStyle === "primary" ? muted.primary : muted.outline)}
        >
          {order.nextStep}
        </UnavailableControl>
      </td>
    </tr>
  )
}
