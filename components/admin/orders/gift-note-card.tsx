import { orderDetailCopy as copy } from "@/lib/admin/orders/sample-orders"
import type { OrderDetail } from "@/lib/admin/orders/types"
import { siteContent } from "@/lib/content/site-content"

/*
 * "Gift note to hand-write" (green card). `id="gift-note"` is the target of the
 * Orders list's "View note" link. The "written and placed" box would record
 * progress on the order, so it is disabled (nothing can be saved yet).
 */
export function GiftNoteCard({ order }: { order: OrderDetail }) {
  const note = siteContent.comingSoon.toLowerCase()
  return (
    <section id="gift-note" aria-labelledby="gift-note-title" className="scroll-mt-6 rounded-card bg-forest px-[22px] pt-[22px] pb-[23px]">
      <div className="flex items-center justify-between gap-6">
        <h2 id="gift-note-title" className="text-[18px] leading-6 font-bold tracking-[-0.02em] text-surface">
          {copy.giftTitle}
        </h2>
        <p className="text-[12px] text-[#cde8c9]">{order.giftNote.meta}</p>
      </div>
      <blockquote className="mt-3 flex min-h-[66px] items-center rounded-inner bg-cream px-5 font-accent text-[24px] leading-8 text-forest">
        {order.giftNote.text}
      </blockquote>
      <label title={`${order.giftNote.checkLabel} — ${note}`} className="mt-3.5 flex cursor-not-allowed items-center gap-3 text-[13px] leading-5 font-bold text-surface/60">
        <input type="checkbox" disabled aria-label={`${order.giftNote.checkLabel} (${note})`} className="size-[17px] cursor-not-allowed appearance-none rounded-[4px] bg-white/60" />
        {order.giftNote.checkLabel}
      </label>
    </section>
  )
}
