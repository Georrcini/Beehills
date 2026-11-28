import { ChevronDownIcon } from "lucide-react"
import { cn } from "cn"

import { UnavailableControl } from "@/components/admin/dashboard/unavailable-control"
import { ordersPage, orderDetailCopy } from "@/lib/admin/orders/sample-orders"
import type { OrderStatus, PaymentStatus } from "@/lib/admin/orders/types"

/*
 * Order status and payment-status colours (Admin — Orders.pdf), in one place.
 * "Returned" has a tab in the design but no pill colour, so it has none here.
 */
export const statusLabel: Record<OrderStatus, string> = {
  new: "New",
  shipped: "Shipped",
  delivered: "Delivered",
  "return-requested": "Return requested",
  cancelled: "Cancelled",
}

const statusTone: Record<OrderStatus, string> = {
  new: "bg-[#fef1c7] text-[#6b4500]",
  shipped: "bg-[#ddead6] text-forest",
  delivered: "bg-forest text-surface",
  "return-requested": "bg-[#fbe4d9] text-[#7b3207]",
  cancelled: "bg-[#efe7dc] text-[#4c4439]",
}

export const paymentStatusTone: Record<PaymentStatus, string> = {
  Paid: "text-forest",
  Refunded: "text-ink-muted",
}

/*
 * The PDF's status dropdown. Changing an order's status needs the backend, so
 * it is a disabled control: the pill keeps its designed colour (it is also the
 * status indicator) and only the chevron is muted. `null` = disputed status,
 * shown as pending designer confirmation in a neutral pill.
 */
export function StatusSelect({ status, order }: { status: OrderStatus | null; order: string }) {
  const label = status ? statusLabel[status] : ordersPage.pendingConfirmation
  return (
    <UnavailableControl
      label={`Change status of order ${order}`}
      wrapperClassName="w-[150px]"
      className={cn(
        "flex h-9 w-[150px] items-center justify-between rounded-full pr-3 pl-[14px] text-[13px] font-semibold",
        status ? statusTone[status] : "border border-dashed border-hairline bg-surface text-ink-muted"
      )}
    >
      <span title={status ? undefined : orderDetailCopy.pendingNote}>
        {label}
        {!status && <span className="sr-only"> — {orderDetailCopy.pendingNote}</span>}
      </span>
      <ChevronDownIcon aria-hidden className="size-4 opacity-35" strokeWidth={2.25} />
    </UnavailableControl>
  )
}

/** "Sample data" tag (same as the Stage 2 dashboard header). */
export function SampleDataTag() {
  return (
    <span className="inline-flex h-5 items-center rounded-badge bg-[#ffe29a] px-2 text-[12.5px] font-semibold text-[#5c4300]">
      Sample data
    </span>
  )
}
