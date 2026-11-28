"use client"

import { ChevronDownIcon, DownloadIcon, GiftIcon } from "lucide-react"
import Link from "next/link"
import { useMemo, useState } from "react"
import { cn } from "cn"

import { UnavailableControl, muted } from "@/components/admin/dashboard/unavailable-control"
import { StatusSelect, paymentStatusTone } from "@/components/admin/orders/order-status"
import { orderRows, ordersPage } from "@/lib/admin/orders/sample-orders"
import type { OrderListRow, OrderTab, PaymentStatus } from "@/lib/admin/orders/types"

/*
 * Orders list (Admin — Orders.pdf): status tabs, filters, table, pagination.
 * Everything filters the seven SAMPLE rows in the browser — nothing is fetched.
 *   - Tab counts come from the sample rows; a tab with 0 rows is disabled.
 *   - Search: order number, customer name, and phone / email where the sample
 *     data has them (#BH-1083 only).
 *   - Payment / Payment status options are exactly the values in the rows.
 *   - Date and Type have no designed options → disabled. Pages 2–3 disabled.
 *   - Only #BH-1083 has a detail page; other order links are disabled.
 */
const ALL = ""
const linkClass = "font-bold text-forest underline decoration-forest underline-offset-[3px]"

const unique = (values: string[]) => [...new Set(values)]
const paymentOptions = unique(orderRows.map((row) => row.paymentMethod))
const paymentStatusOptions = unique(orderRows.map((row) => row.paymentStatus))
const countFor = (tab: OrderTab) => (tab === "all" ? orderRows.length : orderRows.filter((row) => row.status === tab).length)

function matches(row: OrderListRow, query: string) {
  const q = query.trim().toLowerCase()
  if (!q) return true
  const fields = [row.number, row.number.replace("#", ""), row.customer, ...(row.searchExtra ?? [])]
  return fields.some((field) => field.toLowerCase().includes(q))
}

export function OrdersList() {
  const [tab, setTab] = useState<OrderTab>("all")
  const [query, setQuery] = useState("")
  const [payment, setPayment] = useState(ALL)
  const [paymentStatus, setPaymentStatus] = useState(ALL)

  const rows = useMemo(
    () =>
      orderRows.filter(
        (row) =>
          (tab === "all" || row.status === tab) &&
          matches(row, query) &&
          (payment === ALL || row.paymentMethod === payment) &&
          (paymentStatus === ALL || row.paymentStatus === (paymentStatus as PaymentStatus))
      ),
    [tab, query, payment, paymentStatus]
  )
  const { filters } = ordersPage

  return (
    <>
      <div role="group" aria-label="Order status" className="mt-6 flex flex-wrap gap-2">
        {ordersPage.tabs.map(({ key, label }) => {
          const n = countFor(key)
          const active = tab === key
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              disabled={n === 0}
              onClick={() => setTab(key)}
              className={cn(
                "inline-flex h-[42px] items-center gap-2 rounded-full border px-[14px] text-[13.5px] font-semibold tracking-[-0.01em] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-cream",
                active ? "border-forest bg-forest text-surface" : "border-hairline/60 bg-surface text-ink",
                n === 0 && "cursor-not-allowed border-hairline/40 text-ink-placeholder"
              )}
            >
              {label}
              <span
                className={cn(
                  "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-[7px] text-[12px] font-semibold",
                  active ? "bg-surface/20 text-surface" : "bg-hairline/30 text-ink",
                  n === 0 && "text-ink-placeholder"
                )}
              >
                {n}
              </span>
            </button>
          )
        })}
      </div>

      <section aria-label="Filters" className="mt-5 grid grid-cols-[minmax(0,1.68fr)_repeat(4,minmax(0,1fr))] gap-3 rounded-card bg-surface p-6">
        <Field label={filters.search.label} htmlFor="orders-search">
          <input
            id="orders-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={filters.search.placeholder}
            className="h-[43px] w-full rounded-full border border-hairline/50 bg-white px-4 text-[13px] text-ink outline-none placeholder:text-ink-placeholder focus-visible:border-forest focus-visible:ring-2 focus-visible:ring-ring/30"
          />
        </Field>
        <DisabledSelect id="orders-date" label={filters.date.label} value={filters.date.value} />
        <Select id="orders-payment" label={filters.payment.label} value={payment} onChange={setPayment} all={filters.payment.all} options={paymentOptions} />
        <Select id="orders-payment-status" label={filters.paymentStatus.label} value={paymentStatus} onChange={setPaymentStatus} all={filters.paymentStatus.all} options={paymentStatusOptions} />
        <DisabledSelect id="orders-type" label={filters.type.label} value={filters.type.value} />
      </section>

      <section aria-label="Orders (sample data)" className="mt-5 rounded-card bg-surface px-4 pt-[17px] pb-2">
        <table className="w-full table-fixed border-collapse text-left">
          <colgroup>
            <col className="w-[89px]" />
            <col className="w-[71px]" />
            <col className="w-[107px]" />
            <col className="w-[230px]" />
            <col className="w-[130px]" />
            <col className="w-[118px]" />
            <col className="w-[76px]" />
            <col className="w-[174px]" />
            <col />
          </colgroup>
          <thead>
            <tr className="border-b border-hairline/45 text-[12.5px] leading-5 text-ink-muted">
              {ordersPage.columns.map((column, i) => (
                <th
                  key={column}
                  scope="col"
                  className={cn("px-3 pb-[10px] font-medium", i === 6 && "text-right", i === 8 && "text-right")}
                >
                  {i === 8 ? <span className="sr-only">{column}</span> : column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <OrderRow key={row.number} row={row} />
            ))}
            {rows.length === 0 && (
              <tr className="border-b border-hairline/30">
                <td colSpan={9} className="px-3 py-6 text-[15px] text-ink-muted">
                  {ordersPage.noResults}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <div className="mt-5 flex items-center justify-between">
        <p aria-live="polite" className="text-[15.5px] text-ink-muted">
          {rows.length === 0 ? `Showing 0 of ${rows.length} orders` : `Showing 1–${rows.length} of ${rows.length} orders`}
        </p>
        <nav aria-label="Pagination" className="flex gap-2">
          <PageButton label="Previous page">‹</PageButton>
          <span aria-current="page" className="grid size-[43px] place-items-center rounded-full bg-forest text-[15.5px] font-semibold text-surface">
            1
          </span>
          <PageButton label="Page 2">2</PageButton>
          <PageButton label="Page 3">3</PageButton>
          <PageButton label="Next page">›</PageButton>
        </nav>
      </div>
    </>
  )
}

function OrderRow({ row }: { row: OrderListRow }) {
  const detailHref = `/admin/orders/${row.slug}`
  return (
    <tr className="border-b border-hairline/30 align-middle">
      <td className="px-3 py-[13.5px] text-[13px] whitespace-nowrap">
        {row.hasDetail ? (
          <Link href={detailHref} className={linkClass}>
            {row.number}
          </Link>
        ) : (
          <UnavailableControl label={`Open order ${row.number}`} className={muted.link}>
            {row.number}
          </UnavailableControl>
        )}
      </td>
      <td className="px-3 py-[13.5px] whitespace-nowrap">
        <span className="block text-[13.5px] leading-5 font-medium text-ink">{row.day}</span>
        <span className="block text-[12px] leading-5 text-ink-muted">{row.time}</span>
      </td>
      <td className="px-3 py-[13.5px]">
        <span className="block text-[14px] leading-5 font-bold text-ink">{row.customer}</span>
        <span className="block text-[12px] leading-5 text-ink-muted">{row.city}</span>
      </td>
      <td className="px-3 py-[13.5px] text-[13.5px] text-ink">
        <span className="inline-flex flex-wrap items-center gap-1.5">
          {row.items}
          {row.moreItems && (
            <span className="inline-flex h-7 items-center rounded-full border border-hairline/60 px-2.5 text-[12px] font-bold">
              +{row.moreItems} more
            </span>
          )}
        </span>
      </td>
      <td className="px-3 py-[13.5px] whitespace-nowrap">
        {row.hasGiftNote ? <GiftNoteButton row={row} /> : <span className="text-ink-muted" aria-label="No gift note">—</span>}
      </td>
      <td className="px-3 py-[13.5px]">
        <span className="block text-[13.5px] leading-5 text-ink">{row.paymentMethod}</span>
        <span className={cn("block text-[12px] leading-5 font-semibold", paymentStatusTone[row.paymentStatus])}>{row.paymentStatus}</span>
      </td>
      <td className="px-3 py-[13.5px] text-right text-[13.5px] font-bold whitespace-nowrap text-ink">
        {row.total ?? <PendingTotal />}
      </td>
      <td className="px-3 py-[13.5px] whitespace-nowrap">
        <StatusSelect status={row.status} order={row.number} />
        {row.statusNote && <StatusNote row={row} />}
      </td>
      <td className="px-3 py-[13.5px] text-right text-[13px] whitespace-nowrap">
        {row.hasDetail ? (
          <Link href={detailHref} className={linkClass} aria-label={`Open order ${row.number}`}>
            Open →
          </Link>
        ) : (
          <UnavailableControl label={`Open order ${row.number}`} className={muted.link}>
            Open →
          </UnavailableControl>
        )}
      </td>
    </tr>
  )
}

function PendingTotal() {
  return (
    <span title="Pending designer confirmation — the Orders and Order detail designs disagree." className="text-[12px] font-medium text-ink-muted">
      {ordersPage.pendingConfirmation}
      <span className="sr-only"> total, pending designer confirmation</span>
    </span>
  )
}

const chipClass = "inline-flex h-[31px] items-center gap-1.5 rounded-full border px-3 text-[12.5px] font-bold"

function GiftNoteButton({ row }: { row: OrderListRow }) {
  const body = (
    <>
      <GiftIcon aria-hidden className="size-[15px]" />
      View note
    </>
  )
  if (row.hasDetail) {
    return (
      <Link href={`/admin/orders/${row.slug}#gift-note`} aria-label={`View gift note for order ${row.number}`} className={cn(chipClass, "border-hairline/60 bg-surface text-forest")}>
        {body}
      </Link>
    )
  }
  return (
    <UnavailableControl label={`View gift note for order ${row.number}`} className={cn(chipClass, "border-hairline/45 text-forest/45")}>
      {body}
    </UnavailableControl>
  )
}

function StatusNote({ row }: { row: OrderListRow }) {
  const note = row.statusNote!
  if (note.kind === "courier") {
    return (
      <p className="mt-1.5 text-[11.5px] leading-4 text-ink-muted">
        [Courier] · AWB [number] ·{" "}
        <UnavailableControl label={`Track order ${row.number}`} className="text-ink-placeholder">
          Track ↗
        </UnavailableControl>
      </p>
    )
  }
  const isInvoice = note.kind === "invoice"
  return (
    <p className="mt-1.5 text-[11.5px] leading-4">
      <UnavailableControl
        label={isInvoice ? `Download invoice for order ${row.number}` : `Add tracking number for order ${row.number}`}
        className={cn("inline-flex items-center gap-1", muted.link)}
      >
        {isInvoice && <DownloadIcon aria-hidden className="size-3.5" />}
        {isInvoice ? "Download invoice" : "Add tracking number →"}
      </UnavailableControl>
    </p>
  )
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={htmlFor} className="block text-[12.5px] leading-[18px] font-bold text-ink">
        {label}
      </label>
      <div className="mt-2.5">{children}</div>
    </div>
  )
}

const selectClass =
  "h-[43px] w-full appearance-none rounded-full border border-hairline/50 bg-white pr-9 pl-4 text-[13px] outline-none focus-visible:border-forest focus-visible:ring-2 focus-visible:ring-ring/30"

function Select({
  id,
  label,
  value,
  onChange,
  all,
  options,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  all: string
  options: string[]
}) {
  return (
    <Field label={label} htmlFor={id}>
      <div className="relative">
        <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className={cn(selectClass, "text-ink")}>
          <option value={ALL}>{all}</option>
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <ChevronDownIcon aria-hidden className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-ink" strokeWidth={2.25} />
      </div>
    </Field>
  )
}

/** A designed filter with no designed options yet: disabled, muted, "coming soon". */
function DisabledSelect({ id, label, value }: { id: string; label: string; value: string }) {
  return (
    <Field label={label} htmlFor={id}>
      <span title={`${label} — coming soon`} className="relative block">
        <select id={id} disabled aria-label={`${label} (coming soon)`} className={cn(selectClass, "cursor-not-allowed bg-white/50 text-ink-placeholder")}>
          <option>{value}</option>
        </select>
        <ChevronDownIcon aria-hidden className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-ink-placeholder" strokeWidth={2.25} />
      </span>
    </Field>
  )
}

function PageButton({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <UnavailableControl label={label} className="grid size-[43px] place-items-center rounded-full border border-hairline/40 bg-surface/60 text-[15.5px] text-ink-placeholder">
      {children}
    </UnavailableControl>
  )
}
