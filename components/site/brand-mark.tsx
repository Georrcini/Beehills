import Image from "next/image"
import { cn } from "cn"

import { brandAssets } from "@/lib/content/images"

/*
 * BeeHills "B mountain" mark.
 *   tone="forest" — header, seal (on cream / honey)
 *   tone="cream"  — footer brand column (on forest)
 */
type BrandMarkProps = {
  tone?: "forest" | "cream"
  /** Rendered width in px; height follows the mark's aspect ratio. */
  size?: number
  className?: string
  /** Empty when the mark sits inside a link that already names the brand. */
  alt?: string
}

export function BrandMark({ tone = "forest", size = 41, className, alt = "BeeHills" }: BrandMarkProps) {
  const asset = tone === "forest" ? brandAssets.markForest : brandAssets.markCream
  const height = Math.round((size * asset.height) / asset.width)

  return (
    <Image
      src={asset.src}
      alt={alt}
      width={size}
      height={height}
      className={cn("shrink-0", className)}
    />
  )
}
