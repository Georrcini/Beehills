import Image from "next/image"

import type { StaticImage } from "@/lib/content/images"

/*
 * "From hive to home" diagram: a central photo circle, a connector tree and
 * four step circles. Geometry follows the PDF at 1440: 220px centre photo in a
 * 6px surface ring, 156px step photos in 5px rings, connector drops evenly
 * spaced across a 678px span (as drawn — not aligned to the step centres).
 */
type Step = { title: string; body: string; image: StaticImage }

type HiveToHomeDiagramProps = {
  centre: { label: string; image: StaticImage }
  steps: readonly Step[]
}

function PhotoCircle({ image, size, ring }: { image: StaticImage; size: number; ring: number }) {
  return (
    <div
      className="relative shrink-0 rounded-full bg-surface"
      style={{ width: size + ring * 2, height: size + ring * 2, padding: ring }}
    >
      <div className="relative size-full overflow-hidden rounded-full">
        <Image src={image.src} alt={image.alt} fill sizes={`${size}px`} className="object-cover" />
      </div>
    </div>
  )
}

export function HiveToHomeDiagram({ centre, steps }: HiveToHomeDiagramProps) {
  return (
    <div className="flex flex-col items-center">
      <PhotoCircle image={centre.image} size={220} ring={6} />
      <p className="mt-[5px] font-heading text-[23px] leading-none text-ink">{centre.label}</p>

      {/* Connector tree */}
      <div aria-hidden className="mt-[22px] h-6 w-px bg-hairline-strong" />
      <div aria-hidden className="relative h-[46px] w-[678px] border-t border-hairline-strong">
        {["0%", "33.333%", "66.667%", "100%"].map((left) => (
          <span
            key={left}
            className="absolute top-0 h-full w-px -translate-x-1/2 bg-hairline-strong"
            style={{ left }}
          />
        ))}
      </div>

      <ol className="mt-[7px] grid w-full grid-cols-4 px-[74px]">
        {steps.map((step) => (
          <li key={step.title} className="flex flex-col items-center text-center">
            <PhotoCircle image={step.image} size={156} ring={5} />
            <h3 className="mt-1 font-heading text-[19.5px] leading-tight text-ink">{step.title}</h3>
            <p className="mt-2.5 max-w-[225px] text-[13.5px] leading-[1.48] text-ink-muted">{step.body}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}
