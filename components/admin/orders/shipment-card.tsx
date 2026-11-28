import { ChevronDownIcon } from "lucide-react"
import { cn } from "cn"

import { UnavailableControl, muted } from "@/components/admin/dashboard/unavailable-control"
import { orderDetailCopy as copy } from "@/lib/admin/orders/sample-orders"
import type { OrderDetail } from "@/lib/admin/orders/types"
import { siteContent } from "@/lib/content/site-content"

/*
 * Shipment and tracking — STATIC sample information. No courier integration:
 * no label generation, pickup booking, tracking sync or messaging. The PDF's
 * "Updates automatically from the courier · last checked …" line is not shown
 * (approved). All fields and actions are disabled; fields show the design's
 * sample values.
 */
const fieldClass = "h-[42.5px] w-full cursor-not-allowed rounded-full border border-hairline/45 bg-white/50 px-4 text-[13px] text-ink-placeholder"

export function ShipmentCard({ order }: { order: OrderDetail }) {
  const note = siteContent.comingSoon.toLowerCase()
  const { shipment } = order
  return (
    <section aria-labelledby="order-shipment" className="rounded-card bg-surface p-6">
      <h2 id="order-shipment" className="text-[18px] leading-6 font-semibold tracking-[-0.02em] text-ink">
        {copy.shipmentTitle}
      </h2>

      <div className="mt-[17px] grid grid-cols-4 gap-3">
        <DisabledField id="ship-courier" label={copy.shipmentFields.courier} note={note}>
          <select id="ship-courier" disabled aria-label={`${copy.shipmentFields.courier} (${note})`} className={cn(fieldClass, "appearance-none pr-9")}>
            <option>{shipment.courier}</option>
          </select>
          <ChevronDownIcon aria-hidden className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-ink-placeholder" />
        </DisabledField>
        <DisabledField id="ship-tracking" label={copy.shipmentFields.tracking} note={note}>
          <input id="ship-tracking" disabled aria-label={`${copy.shipmentFields.tracking} (${note})`} placeholder={shipment.trackingPlaceholder} className={cn(fieldClass, "placeholder:text-ink-placeholder/70")} />
        </DisabledField>
        <DisabledField id="ship-weight" label={copy.shipmentFields.weight} note={note}>
          <input id="ship-weight" disabled aria-label={`${copy.shipmentFields.weight} (${note})`} defaultValue={shipment.weight} className={fieldClass} />
        </DisabledField>
        <DisabledField id="ship-box" label={copy.shipmentFields.box} note={note}>
          <select id="ship-box" disabled aria-label={`${copy.shipmentFields.box} (${note})`} className={cn(fieldClass, "appearance-none pr-9")}>
            <option>{shipment.boxSize}</option>
          </select>
          <ChevronDownIcon aria-hidden className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-ink-placeholder" />
        </DisabledField>
      </div>

      <div className="mt-[17.5px] flex gap-2">
        <UnavailableControl label={copy.shipmentActions.generate} className="h-[43px] rounded-full bg-honey/45 px-4 text-[13px] font-bold text-forest/60">
          {copy.shipmentActions.generate}
        </UnavailableControl>
        <UnavailableControl label={copy.shipmentActions.saveManual} className={cn("h-[43px] px-4 text-[13px]", muted.outline)}>
          {copy.shipmentActions.saveManual}
        </UnavailableControl>
      </div>

      <div className="mt-4 border-t border-hairline/40 pt-[17px]">
        <h3 className="text-[14px] leading-[22px] font-semibold text-ink">{copy.trackingTitle}</h3>
        <ol className="mt-2.5">
          {shipment.tracking.map((step, i) => {
            const last = i === shipment.tracking.length - 1
            return (
              <li key={step.label} className="relative flex gap-[11px] pb-[10.5px] last:pb-0">
                {!last && (
                  <span
                    aria-hidden
                    className={cn("absolute top-[17px] left-[5.5px] h-[calc(100%-14px)] w-0.5", step.done ? "bg-meadow" : "bg-placeholder-2")}
                  />
                )}
                <span
                  aria-hidden
                  className={cn(
                    "relative mt-[3px] size-[13px] shrink-0 rounded-full",
                    step.done ? "bg-forest ring-[3px] ring-[#d3f1cd]" : "border-[2.5px] border-[#e5d7bd] bg-surface"
                  )}
                />
                <div>
                  <p className={cn("text-[13.5px] leading-5", step.done ? "text-ink" : "text-ink-muted")}>
                    {step.label}
                    <span className="sr-only">{step.done ? " (done)" : " (not yet)"}</span>
                  </p>
                  <p className="text-[11.5px] leading-[18px] text-ink-muted">{step.detail}</p>
                </div>
              </li>
            )
          })}
        </ol>
      </div>

      <div className="mt-6 flex gap-2">
        {copy.trackingActions.map((action) => (
          <UnavailableControl key={action} label={action} className={cn("h-[43px] px-4 text-[13px]", muted.outline)}>
            {action}
          </UnavailableControl>
        ))}
        <UnavailableControl label={copy.reportProblem} className="h-[43px] rounded-full border border-[#7b3207]/30 px-4 text-[13px] font-bold text-[#7b3207]/45">
          {copy.reportProblem}
        </UnavailableControl>
      </div>
    </section>
  )
}

function DisabledField({ id, label, note, children }: { id: string; label: string; note: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-[12.5px] leading-[18px] font-bold text-ink">
        {label}
      </label>
      <span title={`${label} — ${note}`} className="relative mt-[9px] block">
        {children}
      </span>
    </div>
  )
}
