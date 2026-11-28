import { cn } from "cn"

import { UnavailableControl, muted } from "@/components/admin/dashboard/unavailable-control"
import { orderDetailCopy as copy } from "@/lib/admin/orders/sample-orders"
import type { OrderDetail } from "@/lib/admin/orders/types"

/*
 * Right column: Customer, Ship to (+ billing), Payment, Cancellation rule.
 * Profile, WhatsApp, Edit and View policy are disabled (no Customers module,
 * no messaging, no editing, no policy page). The cancellation rule shows a
 * placeholder: the PDF's wording is not confirmed policy (approved).
 */
const card = "rounded-card bg-surface p-6"
const title = "text-[18px] leading-6 font-bold tracking-[-0.02em] text-ink"
const linkText = cn("text-[12px] leading-5", muted.link)

export function OrderSideCards({ order }: { order: OrderDetail }) {
  const { customer, shipTo, payment } = order
  return (
    <div className="flex flex-col gap-5">
      <section aria-labelledby="order-customer" className={cn(card, "pb-5")}>
        <div className="flex items-center justify-between">
          <h2 id="order-customer" className={title}>
            {copy.customerTitle}
          </h2>
          <UnavailableControl label="Open customer profile" className={linkText}>
            {copy.profile}
          </UnavailableControl>
        </div>
        <p className="mt-2 text-[13px] leading-5 font-bold text-ink">{customer.name}</p>
        <div className="mt-[3px] text-[13px] leading-[27.5px] text-ink">
          <p>{customer.email}</p>
          <p>
            {customer.phone} ·{" "}
            <UnavailableControl label="Message customer on WhatsApp" className={cn("leading-[27.5px]", muted.link)}>
              {copy.whatsapp}
            </UnavailableControl>
          </p>
          <p className="text-ink-muted">{customer.summary}</p>
        </div>
      </section>

      <section aria-labelledby="order-ship-to" className={cn(card, "pb-[23px]")}>
        <div className="flex items-center justify-between gap-3">
          <h2 id="order-ship-to" className={title}>
            {shipTo.title}
          </h2>
          <UnavailableControl label="Edit shipping address" className={linkText}>
            {copy.edit}
          </UnavailableControl>
        </div>
        <address className="mt-[3px] text-[13px] leading-[27.5px] text-ink not-italic">
          {shipTo.lines.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </address>
        <p className="mt-[12.5px] text-[13px] leading-[27.5px] font-bold text-ink">{shipTo.billingTitle}</p>
        <p className="text-[13px] leading-[27.5px] text-ink-muted">{shipTo.billing}</p>
      </section>

      <section aria-labelledby="order-payment" className={cn(card, "pb-5")}>
        <h2 id="order-payment" className={title}>
          {copy.paymentTitle}
        </h2>
        <dl className="mt-[9px] text-[13px] leading-[27.5px] text-ink">
          <PayRow label={copy.paymentRows.method} value={payment.method} valueClass="font-bold" />
          <PayRow label={copy.paymentRows.gatewayRef} value={payment.gatewayRef} />
          <PayRow label={copy.paymentRows.status} value={payment.status} valueClass="font-bold text-forest" />
          <PayRow label={copy.paymentRows.refunded} value={payment.refunded} />
        </dl>
      </section>

      <section aria-labelledby="order-cancellation" className={card}>
        <h2 id="order-cancellation" className={title}>
          {copy.cancellationTitle}
        </h2>
        <p className="mt-2 text-[13px] leading-[19.5px] text-ink-muted">{copy.cancellationPlaceholder}</p>
        <p className="mt-3">
          <UnavailableControl label="View cancellation policy" className={linkText}>
            {copy.viewPolicy}
          </UnavailableControl>
        </p>
      </section>
    </div>
  )
}

function PayRow({ label, value, valueClass }: { label: string; value: string; valueClass?: string }) {
  return (
    <div className="flex justify-between">
      <dt>{label}</dt>
      <dd className={valueClass}>{value}</dd>
    </div>
  )
}
