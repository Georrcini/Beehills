import { CheckIcon } from "lucide-react"

import { PaymentBadges } from "@/components/site/payment-badges"
import { UnavailableButton } from "@/components/site/unavailable-button"
import { cartContent } from "@/lib/content/cart"
import { formatPrice } from "@/lib/format"

/*
 * "Order summary" card (Cart PDF, 420px). Subtotal and total cover available
 * units only and show the design placeholders until the price unit is
 * confirmed (lib/format.ts). Shipping is "Calculated at checkout" as designed —
 * no shipping, tax or discount value is invented.
 *
 * Not built in Stage 5 (approved): the discount code and checkout are shown as
 * designed but disabled and announced as "Coming soon".
 */
type CartSummaryProps = {
  itemCount: number
  subtotal: number
}

export function CartSummary({ itemCount, subtotal }: CartSummaryProps) {
  const { summary, comingSoon } = cartContent
  const note = comingSoon.toLowerCase()

  return (
    <aside aria-labelledby="order-summary-title" className="rounded-card bg-surface px-8 pt-[30px] pb-[73px]">
      <h2 id="order-summary-title" className="font-heading text-[28px] leading-[1.3] text-ink">
        {summary.title}
      </h2>

      <dl className="mt-[26px] flex flex-col gap-[22px] text-[15px] leading-[1.25]">
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-ink">{summary.subtotal(itemCount)}</dt>
          <dd className="font-semibold text-ink">{formatPrice(subtotal)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-ink">{summary.shipping}</dt>
          <dd className="text-ink-muted">{summary.shippingValue}</dd>
        </div>
      </dl>

      {/* Disabled: muted field reading "Discount code · Coming soon", muted Apply. */}
      <div className="mt-[20px] flex gap-[7px]" title={`${summary.discountPlaceholder} — ${note}`}>
        <label htmlFor="discount-code" className="sr-only">
          {`${summary.discountPlaceholder} (${note})`}
        </label>
        <input
          id="discount-code"
          type="text"
          disabled
          placeholder={summary.discountComingSoon}
          className="h-[50px] min-w-0 flex-1 rounded-full border border-hairline bg-white/55 px-[19px] text-[14.5px] text-ink placeholder:text-ink-placeholder disabled:cursor-not-allowed"
        />
        <UnavailableButton
          variant="outline"
          label={summary.apply}
          className="h-[49px] w-[83px] text-[14px] disabled:border-hairline disabled:text-ink-placeholder"
        >
          {summary.apply}
        </UnavailableButton>
      </div>

      <div className="mt-[21px] border-t border-hairline pt-[22px]">
        <div className="flex items-baseline justify-between gap-4">
          <p className="text-[16px] font-semibold text-ink">{summary.total}</p>
          <p className="text-[24px] leading-none font-bold text-ink">
            {formatPrice(subtotal, summary.totalPlaceholder)}
          </p>
        </div>
        <p className="mt-[22px] text-[12.5px] text-ink-muted">{summary.taxNote}</p>
      </div>

      {/* Disabled: designed honey pill, muted, with a visible "Coming soon" tag. */}
      <UnavailableButton
        variant="secondary"
        label={summary.checkoutLabel}
        wrapperClassName="mt-[22px] flex w-full"
        className="h-[57px] w-full gap-2.5 text-[15.5px] disabled:bg-honey/45 disabled:text-forest/75"
      >
        {summary.checkout}
        <span
          data-slot="coming-soon"
          className="rounded-full border border-forest/25 px-2.5 py-[3px] text-[11.5px] leading-none font-semibold tracking-wide"
        >
          {cartContent.comingSoon}
        </span>
      </UnavailableButton>

      <PaymentBadges tone="on-cream" className="mt-[23px] gap-1" />

      <ul className="mt-[20px] flex flex-col gap-[15px] text-[13.5px] text-ink-muted">
        {summary.assurances.map((text) => (
          <li key={text} className="flex items-center gap-[7px]">
            <CheckIcon aria-hidden className="size-[13px] text-ink-muted" strokeWidth={2.25} />
            {text}
          </li>
        ))}
      </ul>
    </aside>
  )
}
