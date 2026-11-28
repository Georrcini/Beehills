import { BanIcon, DropletIcon, HexagonIcon, MountainIcon, PackageIcon, SproutIcon, type LucideIcon } from "lucide-react"
import { cn } from "cn"

/*
 * Honey pill band of short claims with icons.
 *
 *   default — homepage trust band (60px tall)
 *   lg      — Shop "promise band" (78px tall, 15px labels)
 */
const ICONS = {
  hexagon: HexagonIcon,
  mountain: MountainIcon,
  droplet: DropletIcon,
  sprout: SproutIcon,
  package: PackageIcon,
  ban: BanIcon,
} satisfies Record<string, LucideIcon>

export type TrustBandItem = { icon: keyof typeof ICONS; label: string }

export function TrustBand({
  items,
  size = "default",
  className,
}: {
  items: readonly TrustBandItem[]
  size?: "default" | "lg"
  className?: string
}) {
  const isLarge = size === "lg"

  return (
    <ul
      className={cn(
        "flex items-center justify-between rounded-full bg-honey font-semibold text-forest",
        isLarge ? "h-[78px] px-[44px] text-[15px]" : "h-[60px] px-[43px] text-[14.5px]",
        className
      )}
    >
      {items.map((item) => {
        const Icon = ICONS[item.icon]
        return (
          <li key={item.label} className={cn("flex items-center", isLarge ? "gap-4" : "gap-3")}>
            <Icon className={isLarge ? "size-[18px]" : "size-4"} strokeWidth={2} aria-hidden />
            {item.label}
          </li>
        )
      })}
    </ul>
  )
}
