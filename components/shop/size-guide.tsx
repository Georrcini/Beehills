import { cn } from "cn"

import { shopContent } from "@/lib/content/shop"

/*
 * "Find your size": size table (left) and to-scale candle bars (right).
 *
 * The bars are generated from the confirmed dimensions in shopContent. The
 * design draws them at 40px per inch across the card's 616px inner width
 * (696px card, 40px padding); here one inch is 40/616 of that inner width
 * (container query units), so the drawing stays to scale — and inside the
 * card — at any desktop width.
 */
const INNER = 616
const INCH = 40 / INNER // fraction of the chart's inner width per inch
const cqw = (fraction: number) => `${(fraction * 100).toFixed(4)}cqw`

const formatInches = (value: number) => `${value} in`
const formatSize = ({ diameter, height }: { diameter: number; height: number }) => `${diameter} × ${height}`

/** Size / Diameter / Height table (Shop size guide and the product Size guide dialog). */
export function SizeGuideTable({ className }: { className?: string }) {
  const { sizeGuide } = shopContent

  return (
    <table className={cn("w-full table-fixed border-collapse text-left text-[14.5px]", className)}>
      <thead>
        <tr className="border-b border-hairline text-ink-muted">
          {sizeGuide.columns.map((column) => (
            <th key={column} scope="col" className="pb-[13px] font-medium">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="text-ink">
        {sizeGuide.sizes.map((size) => (
          <tr key={formatSize(size)} className="h-[45px] border-b border-hairline">
            <th scope="row" className="font-normal">
              {formatSize(size)}
            </th>
            <td>{formatInches(size.diameter)}</td>
            <td>{formatInches(size.height)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** To-scale candle bars (Shop size guide and the product Size guide dialog). */
export function SizeGuideChart({ className }: { className?: string }) {
  const { sizeGuide } = shopContent

  return (
    <figure className={cn("@container rounded-panel bg-surface px-10 pt-14 pb-[34px]", className)}>
      <div aria-hidden className="relative flex items-end justify-center" style={{ gap: cqw(44 / INNER) }}>
        <span
          className="absolute -bottom-0.5 h-0.5 bg-hairline"
          style={{ left: cqw(28 / INNER), right: cqw(28 / INNER) }}
        />
        {sizeGuide.sizes.map((size) => (
          <span key={formatSize(size)} className="relative flex flex-col items-center">
            <span className="h-4 w-0.5 bg-wick" />
            <span
              className="rounded-[6px] bg-gold"
              style={{ width: cqw(size.diameter * INCH), height: cqw(size.height * INCH) }}
            />
          </span>
        ))}
      </div>
      <div aria-hidden className="mt-[15px] flex justify-center" style={{ gap: cqw(44 / INNER) }}>
        {sizeGuide.sizes.map((size) => (
          <span
            key={formatSize(size)}
            className="text-center text-[14px] font-bold whitespace-nowrap text-ink"
            style={{ width: cqw(size.diameter * INCH) }}
          >
            {formatSize(size)}
          </span>
        ))}
      </div>
      <figcaption className="mt-[21px] text-center text-[12.5px] text-ink-muted">
        {sizeGuide.scaleNote}
        <span className="sr-only">: candle silhouettes for each size in the table, drawn at the same scale.</span>
      </figcaption>
    </figure>
  )
}

export function SizeGuide() {
  const { sizeGuide } = shopContent

  return (
    <section id="size-guide" className="container-site scroll-mt-6 pt-[118px]" aria-labelledby="size-guide-title">
      <div className="grid grid-cols-[584fr_696fr] items-end gap-20">
        <div>
          <p className="text-[13px] font-semibold text-ink-muted">{sizeGuide.eyebrow}</p>
          <h2 id="size-guide-title" className="mt-[11px] font-heading text-[52px] leading-[1.1] text-forest">
            {sizeGuide.title}{" "}
            <em className="font-accent text-[1.096em] font-normal">{sizeGuide.accent}</em>
          </h2>
          <p className="mt-[17px] text-[15.5px] leading-[24px] text-ink-muted">
            {sizeGuide.description[0]}
            <br />
            {sizeGuide.description[1]}
          </p>
          <SizeGuideTable className="mt-[41px]" />
        </div>
        <SizeGuideChart />
      </div>
    </section>
  )
}
