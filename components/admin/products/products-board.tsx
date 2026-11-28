"use client"

import { InfoIcon, PencilIcon } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { cn } from "cn"

import { UnavailableControl, muted } from "@/components/admin/dashboard/unavailable-control"
import { AvailabilityToggle } from "@/components/admin/products/availability-toggle"
import { availabilityLabel, productRows, productsPage, recentChanges, restockQueue } from "@/lib/admin/products/sample-products"
import type { Availability } from "@/lib/admin/products/types"

/*
 * Products & availability board (Admin — Products & availability.pdf).
 * Client component: availability can be switched per product IN THIS BROWSER
 * ONLY (sample data, nothing saved or sent). The summary cards, filters and the
 * "Waiting for restock" request states follow those local changes.
 *
 * Restock requests (approved workflow): while a product is Out of stock its
 * requests are Pending. Switching it to Available shows "Ready to notify —
 * sending not connected" — the backend sends the emails later; nothing here
 * claims an email was sent.
 */
type Filter = "all" | Availability

const thumbTone: Record<Availability, string> = {
  available: "bg-placeholder-2",
  "out-of-stock": "bg-[#fbe1d2]",
  "coming-soon": "bg-[#faf1d0]",
}

const cardDot: Record<Filter, string> = {
  all: "bg-ink",
  available: "bg-meadow",
  "out-of-stock": "bg-[#e8873a]",
  "coming-soon": "bg-forest",
}

const initial = Object.fromEntries(productRows.map((row) => [row.id, row.availability])) as Record<string, Availability>

export function ProductsBoard() {
  const [availability, setAvailability] = useState<Record<string, Availability>>(initial)
  const [filter, setFilter] = useState<Filter>("all")

  const count = (f: Filter) => (f === "all" ? productRows.length : productRows.filter((row) => availability[row.id] === f).length)
  const rows = filter === "all" ? productRows : productRows.filter((row) => availability[row.id] === filter)
  const changed = productRows.some((row) => availability[row.id] !== initial[row.id])

  return (
    <>
      <div role="group" aria-label="Filter by availability" className="mt-[25px] grid grid-cols-4 gap-[9px]">
        {(["all", "available", "out-of-stock", "coming-soon"] as const).map((key) => {
          const card = productsPage.cards[key]
          const active = filter === key
          const honey = key === "out-of-stock"
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(key)}
              className={cn(
                "relative h-[110px] rounded-card border-2 px-5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-cream",
                honey ? "bg-honey text-forest" : "bg-surface text-ink",
                active ? "border-forest" : "border-transparent"
              )}
            >
              <span className={cn("absolute top-[14px] left-5 flex items-center gap-2 text-[13px]", honey ? "text-forest" : "text-ink-muted")}>
                <span aria-hidden className={cn("size-[6px] rounded-full", cardDot[key])} />
                {card.label}
              </span>
              <span className="absolute bottom-[15px] left-5 text-[34px] leading-none font-bold tracking-[-0.03em]">{count(key)}</span>
              <span className={cn("absolute right-5 bottom-[16px] text-[12px]", honey ? "text-forest" : "text-ink-muted")}>{card.note}</span>
            </button>
          )
        })}
      </div>

      <div className="mt-[21px] grid grid-cols-[minmax(0,1fr)_280px] items-start gap-[13px]">
        <section aria-labelledby="products-list-title" className="rounded-card bg-surface px-6 pt-[29px] pb-[25px]">
          <div className="flex items-start justify-between gap-6">
            <div className="pl-1">
              <h2 id="products-list-title" className="text-[18px] leading-6 font-bold tracking-[-0.02em] text-ink">
                {productsPage.listTitle}
              </h2>
              <p title="Pending confirmation — this behaviour has not been approved." className="mt-1 text-[12.5px] leading-[18px] text-ink-muted">
                {productsPage.listSubtitle}
              </p>
            </div>
            <div role="group" aria-label="Show" className="-mt-[11.5px] flex h-[43.5px] shrink-0 items-center rounded-full bg-cream p-1">
              {productsPage.filters.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={filter === key}
                  onClick={() => setFilter(key)}
                  className={cn(
                    "h-full rounded-full px-4 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    filter === key ? "bg-forest font-semibold text-surface" : "text-ink"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <p role="status" className={cn("flex items-center gap-1.5 text-[12px] text-ink-muted", changed ? "mt-2" : "sr-only")}>
            {changed && (
              <>
                <InfoIcon aria-hidden className="size-3.5 shrink-0" />
                {productsPage.previewNote}
              </>
            )}
          </p>

          <ul className="mt-[13px] flex flex-col gap-[8.5px]" aria-label="Products (sample data)">
            {rows.map((row) => {
              const value = availability[row.id]
              return (
                <li key={row.id} className="flex h-[63.5px] items-center rounded-inner bg-cream pr-[11px] pl-3">
                  <span aria-hidden className={cn("grid size-[43px] shrink-0 place-items-center rounded-[10px] text-[11.5px] text-ink-muted", thumbTone[value])}>
                    {row.thumb}
                  </span>
                  <div className="ml-[13px] min-w-0 flex-1">
                    <p className="truncate text-[13.5px] leading-[18px] font-semibold text-ink">{row.name}</p>
                    <p className="truncate text-[11.5px] leading-4 text-ink-muted">{row.detail}</p>
                  </div>
                  <span className="mr-3 text-[13px] text-ink">{row.price}</span>
                  <AvailabilityToggle
                    name={`availability-${row.id}`}
                    label={`Availability of ${row.name}`}
                    value={value}
                    onChange={(next) => setAvailability((current) => ({ ...current, [row.id]: next }))}
                  />
                  <span className="ml-[14px] shrink-0">
                    {row.hasDetail ? (
                      <Link
                        href={`/admin/products/${row.id}`}
                        aria-label={`Edit ${row.name}`}
                        className="grid size-[35px] place-items-center rounded-full bg-surface text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <PencilIcon aria-hidden className="size-[15px]" />
                      </Link>
                    ) : (
                      <UnavailableControl label={`Edit ${row.name}`} className="grid size-[35px] place-items-center rounded-full bg-surface/60 text-ink-placeholder">
                        <PencilIcon aria-hidden className="size-[15px]" />
                      </UnavailableControl>
                    )}
                  </span>
                </li>
              )
            })}
            {rows.length === 0 && <li className="rounded-inner bg-cream px-4 py-5 text-[13px] text-ink-muted">{productsPage.noResults}</li>}
          </ul>
        </section>

        <div className="flex flex-col gap-3">
          <OutOfStockCard />
          <RecentChangesCard />
          <WaitingCard availability={availability} />
        </div>
      </div>
    </>
  )
}

function OutOfStockCard() {
  const { title, bullets } = productsPage.outOfStockCard
  return (
    <section aria-labelledby="oos-card-title" className="rounded-card bg-honey px-6 pt-6 pb-[22px] text-forest">
      <h2 id="oos-card-title" className="text-[19px] leading-6 font-bold tracking-[-0.02em]">
        {title}
      </h2>
      <ul className="mt-2.5 list-disc space-y-1.5 pl-[18px] text-[13.5px] leading-[19px]">
        {bullets.map((bullet) => (
          <li key={bullet} title={bullet.startsWith("[") ? "Pending confirmation — this behaviour has not been approved." : undefined}>
            {bullet}
          </li>
        ))}
      </ul>
    </section>
  )
}

function RecentChangesCard() {
  return (
    <section aria-labelledby="recent-changes-title" className="rounded-card bg-surface px-6 pt-6 pb-[25px]">
      <h2 id="recent-changes-title" className="text-[18px] leading-6 font-bold tracking-[-0.02em] text-ink">
        {productsPage.recentTitle}
      </h2>
      <ul className="mt-2" aria-label="Recent availability changes (sample data)">
        {recentChanges.map((change) => (
          <li key={change.product + change.when} className="flex items-start justify-between gap-3 border-b border-hairline/30 py-[11px] text-[12.5px] leading-[18px]">
            <span className="text-ink">
              <span className="font-bold">{change.product}</span> → {availabilityLabel[change.to]}
            </span>
            <span className="shrink-0 text-ink-muted">{change.when}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function WaitingCard({ availability }: { availability: Record<string, Availability> }) {
  return (
    <section aria-labelledby="waiting-title" className="rounded-card bg-surface px-6 pt-6 pb-[22px]">
      <h2 id="waiting-title" className="text-[18px] leading-6 font-bold tracking-[-0.02em] text-ink">
        {productsPage.waitingTitle}
      </h2>
      <ul className="mt-1.5" aria-label="Restock requests (sample data)">
        {restockQueue.map((entry) => {
          const ready = availability[entry.productId] === "available"
          return (
            <li key={entry.productId} className="border-b border-hairline/30 py-[9px] text-[13px] leading-[18px]">
              <div className="flex items-center justify-between gap-3">
                <span className="text-ink">{entry.product}</span>
                <span className="shrink-0 text-ink-muted">{entry.people} people</span>
              </div>
              <p aria-live="polite" className="mt-1">
                {ready ? (
                  <span className="text-[11.5px] font-semibold text-forest">{productsPage.requestState.ready}</span>
                ) : (
                  <span className="inline-flex h-[19px] items-center rounded-full bg-hairline/30 px-2 text-[11px] font-semibold text-ink-muted">
                    {productsPage.requestState.pending}
                  </span>
                )}
              </p>
            </li>
          )
        })}
      </ul>
      <p className="mt-3">
        <UnavailableControl label="See waitlists" className={cn("text-[13px]", muted.link)}>
          {productsPage.seeWaitlists}
        </UnavailableControl>
      </p>
    </section>
  )
}
