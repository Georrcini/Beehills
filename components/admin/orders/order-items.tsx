import { cn } from "cn"

import { orderDetailCopy as copy } from "@/lib/admin/orders/sample-orders"
import type { OrderDetail } from "@/lib/admin/orders/types"

/*
 * Items and totals (sample values). Shipping and GST are the design's sample
 * figures, not business rules. "Total paid" is disputed between the designs
 * (list ₹1,640, detail ₹1,421), so it shows a pending-confirmation placeholder.
 */
export function OrderItems({ order }: { order: OrderDetail }) {
  const { totals } = order
  const right = (i: number) => i >= 3
  return (
    <section aria-labelledby="order-items" className="rounded-card bg-surface p-6 pb-[21px]">
      <h2 id="order-items" className="text-[18px] leading-6 font-medium tracking-[-0.02em] text-ink">
        {copy.itemsTitle}
      </h2>
      <table className="mt-[17px] w-full table-fixed border-collapse text-left">
        <colgroup>
          <col />
          <col className="w-[145px]" />
          <col className="w-[60px]" />
          <col className="w-[90px]" />
          <col className="w-[104px]" />
        </colgroup>
        <thead>
          <tr className="border-b border-hairline/45 text-[12.5px] leading-5 text-ink-muted">
            {copy.itemColumns.map((column, i) => (
              <th key={column} scope="col" className={cn("px-3 pb-[10px] font-medium", right(i) && "text-right")}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="text-[13px] text-ink">
          {order.items.map((item) => (
            <tr key={item.sku} className="border-b border-hairline/30">
              <td className="px-3 py-[13.5px]">
                <span className="block text-[13.5px] leading-5 font-bold">{item.name}</span>
                {item.detail && <span className="block text-[12.5px] leading-5 text-ink-muted">{item.detail}</span>}
              </td>
              <td className="px-3 py-[13.5px]">{item.sku}</td>
              <td className="px-3 py-[13.5px]">{item.qty}</td>
              <td className="px-3 py-[13.5px] text-right">{item.price}</td>
              <td className="px-3 py-[13.5px] text-right">{item.lineTotal}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="mt-2 ml-auto w-[320px] text-[12.5px] leading-[27.5px]">
        <Row label={copy.subtotal} value={totals.subtotal} />
        <Row label={totals.shippingLabel} value={totals.shipping} />
        <Row
          label={
            <>
              {copy.discount}{" "}
              <span className="ml-0.5 inline-flex h-[21px] items-center rounded-md bg-hairline/30 px-1.5 text-[11.5px] font-bold">{totals.discountCode}</span>
            </>
          }
          value={totals.discount}
          valueClass="text-forest"
        />
        <Row label={totals.gstLabel} value={totals.gst} className="text-ink-muted" />
        <div className="mt-1.5 flex items-center justify-between border-t border-hairline/45 pt-[5px] leading-[30px]">
          <dt className="text-[16px] font-bold text-ink">{copy.totalPaid}</dt>
          <dd title={copy.pendingNote} className="text-[14px] font-semibold text-ink-muted">
            {copy.pendingTotal}
            <span className="sr-only"> — {copy.pendingNote}</span>
          </dd>
        </div>
      </dl>
    </section>
  )
}

function Row({ label, value, className, valueClass }: { label: React.ReactNode; value: string; className?: string; valueClass?: string }) {
  return (
    <div className={cn("flex items-center justify-between text-ink", className)}>
      <dt>{label}</dt>
      <dd className={valueClass}>{value}</dd>
    </div>
  )
}
