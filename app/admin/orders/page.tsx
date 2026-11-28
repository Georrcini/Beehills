import type { Metadata } from "next"
import { cn } from "cn"

import { UnavailableControl, muted } from "@/components/admin/dashboard/unavailable-control"
import { SampleDataTag } from "@/components/admin/orders/order-status"
import { OrdersList } from "@/components/admin/orders/orders-list"
import { ordersPage } from "@/lib/admin/orders/sample-orders"

export const metadata: Metadata = {
  title: "Orders",
}

/*
 * Admin Orders (Admin — Orders.pdf), Admin Stage 3A. Presentation only: the
 * rows are SAMPLE data (lib/admin/orders/sample-orders.ts) filtered in the
 * browser; no API, database or auth. Export CSV and Manual order are disabled.
 */
export default function AdminOrdersPage() {
  return (
    <div data-slot="admin-orders" className="px-8 pt-7 pb-10">
      <header className="flex items-center justify-between gap-6">
        <div>
          <p className="flex items-center gap-2.5 text-[13px] leading-5 text-ink-muted">
            {ordersPage.breadcrumb}
            <SampleDataTag />
          </p>
          <h1 className="text-[34px] leading-[44px] font-bold tracking-[-0.04em] text-ink">{ordersPage.title}</h1>
        </div>
        <div className="flex items-center gap-3">
          <UnavailableControl label={ordersPage.exportCsv} className={cn("h-[45px] px-6 text-[14px]", muted.outline)}>
            {ordersPage.exportCsv}
          </UnavailableControl>
          <UnavailableControl
            label="Create a manual order"
            className="h-[45px] rounded-full border border-forest/35 px-6 text-[14px] font-bold text-forest/45"
          >
            {ordersPage.manualOrder}
          </UnavailableControl>
        </div>
      </header>

      <OrdersList />
    </div>
  )
}
