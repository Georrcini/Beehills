import { CheckIcon } from "lucide-react"
import { cn } from "cn"

import { UnavailableControl, muted } from "@/components/admin/dashboard/unavailable-control"
import { orderDetailCopy as copy } from "@/lib/admin/orders/sample-orders"
import type { OrderDetail } from "@/lib/admin/orders/types"
import { siteContent } from "@/lib/content/site-content"

/*
 * Five-step progress and "Next step". The Shipped step is disputed between the
 * designs, so its time reads as pending confirmation. "Mark as shipped" and
 * the email / WhatsApp notification boxes are disabled (no backend, no sending).
 */
export function OrderProgress({ order }: { order: OrderDetail }) {
  const note = siteContent.comingSoon.toLowerCase()
  return (
    <section aria-label="Order progress" className="mt-[25px] rounded-card bg-surface p-6">
      <ol className="grid grid-cols-5 gap-3">
        {order.progress.map((step) => (
          <li key={step.label}>
            <span aria-hidden className={cn("block h-1.5 rounded-full", step.done ? "bg-forest" : "bg-placeholder-2")} />
            <p className={cn("mt-[7px] text-[13px] leading-5 font-bold", step.done ? "text-ink" : "text-ink-muted")}>
              {step.label}
              <span className="sr-only">{step.done ? " (done)" : ""}</span>
            </p>
            <p className="mt-1.5 text-[12px] leading-5 text-ink-muted" title={step.when ? undefined : copy.pendingNote}>
              {step.when ?? copy.pendingStatus}
              {!step.when && <span className="sr-only"> — {copy.pendingNote}</span>}
            </p>
          </li>
        ))}
      </ol>

      <div className="mt-[15px] flex items-center gap-4">
        <span className="text-[13px] font-bold text-ink">{copy.nextStepLabel}</span>
        <UnavailableControl label={`${order.nextStep.action} — order ${order.number}`} className={cn("h-[43.5px] px-[18px] text-[13.5px]", muted.primary)}>
          {order.nextStep.action}
        </UnavailableControl>
        {order.nextStep.notify.map((label) => (
          <label key={label} title={`${label} — ${note}`} className="ml-2 inline-flex cursor-not-allowed items-center gap-2.5 text-[13px] text-ink-placeholder">
            <span className="relative grid size-[18px] place-items-center rounded-[4px] bg-forest/40 text-surface">
              <input type="checkbox" checked readOnly disabled aria-label={`${label} (${note})`} className="absolute inset-0 cursor-not-allowed opacity-0" />
              <CheckIcon aria-hidden className="size-3.5" strokeWidth={3} />
            </span>
            {label}
          </label>
        ))}
      </div>
    </section>
  )
}
