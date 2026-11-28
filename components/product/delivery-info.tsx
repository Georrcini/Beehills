import { PackageIcon, RotateCwIcon, TruckIcon, type LucideIcon } from "lucide-react"

import { productContent, type ProductKind } from "@/lib/content/product"

/* Delivery / packaging / returns lines. Candle-only lines are skipped for other products. */
const ICONS = { truck: TruckIcon, package: PackageIcon, returns: RotateCwIcon } satisfies Record<string, LucideIcon>

export function DeliveryInfo({ kind }: { kind: ProductKind }) {
  const lines = productContent.delivery.filter((line) => !line.candleOnly || kind === "candle")

  return (
    <ul className="mt-[25px] flex flex-col gap-2.5 text-[14.5px] text-ink">
      {lines.map((line) => {
        const Icon = ICONS[line.icon]
        return (
          <li key={line.text} className="flex items-center gap-3.5">
            <Icon className="size-4 shrink-0 text-forest" strokeWidth={1.75} aria-hidden />
            {line.text}
          </li>
        )
      })}
    </ul>
  )
}
