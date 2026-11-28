import { productContent } from "@/lib/content/product"

/* "What's inside" composition card (candles only — it describes candle contents). */
export function WhatsInsideCard() {
  const { whatsInside } = productContent

  return (
    <section aria-labelledby="whats-inside-title" className="mt-[22px] rounded-card bg-surface px-6 pt-[25px] pb-[18px]">
      <h2 id="whats-inside-title" className="font-heading text-[22px] leading-[1.3] text-forest">
        {whatsInside.title}
      </h2>
      <dl className="mt-[13px] flex flex-col gap-[15px] text-[14.5px]">
        {whatsInside.rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-6">
            <dt className="font-semibold text-ink">{row.label}</dt>
            <dd className="text-right text-ink-muted">{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
