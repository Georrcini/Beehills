import Link from "next/link"
import { cn } from "cn"

import { UnavailableControl, muted } from "@/components/admin/dashboard/unavailable-control"
import { SampleDataTag } from "@/components/admin/orders/order-status"
import { orderDetailCopy as copy } from "@/lib/admin/orders/sample-orders"
import type { OrderDetail } from "@/lib/admin/orders/types"

/*
 * Breadcrumb, title, status pills, placed line and the four order actions
 * (all disabled: invoices, slips, cancellation and refunds need the backend).
 * The status pill is pending designer confirmation (list: Shipped, detail:
 * Packed) and is shown as a neutral placeholder instead of either value.
 */
export function OrderDetailHeader({ order }: { order: OrderDetail }) {
  return (
    <header>
      <p className="flex items-center gap-1.5 text-[13px] leading-5 text-ink-muted">
        <Link href="/admin/orders" className="rounded-sm outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-ring">
          {copy.breadcrumb}
        </Link>
        <span aria-hidden>/</span>
        <span>{order.number} ·</span>
        <SampleDataTag />
      </p>

      <div className="mt-1 flex items-center justify-between gap-6">
        <div className="flex min-w-0 items-center gap-3">
          <h1 className="shrink-0 text-[34px] leading-[44px] font-bold tracking-[-0.04em] text-ink">Order {order.number}</h1>
          <span
            title={copy.pendingNote}
            className="inline-flex h-[26px] items-center rounded-full border border-dashed border-hairline bg-surface px-3 text-[13px] font-semibold whitespace-nowrap text-ink-muted"
          >
            {copy.pendingStatus}
            <span className="sr-only"> — {copy.pendingNote}</span>
          </span>
          <span className="inline-flex h-[26px] items-center rounded-full bg-[#ddead6] px-3 text-[13px] font-semibold whitespace-nowrap text-forest">
            {order.paymentPill}
          </span>
        </div>
        <div className="flex shrink-0 gap-2">
          {copy.actions.map((action) => (
            <UnavailableControl key={action} label={`${action} — order ${order.number}`} className={cn("h-[44.5px] px-5 text-[14px]", muted.outline)}>
              {action}
            </UnavailableControl>
          ))}
        </div>
      </div>

      <p className="mt-0.5 text-[13.5px] leading-5 text-ink-muted">{order.placed}</p>
    </header>
  )
}
