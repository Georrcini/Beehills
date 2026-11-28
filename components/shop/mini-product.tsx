import Image from "next/image"

import type { StaticImage } from "@/lib/content/images"

/* Small product tile used inside the homepage gift set (154 × 146 photo, name, price). */
type MiniProductProps = {
  name: string
  priceLabel: string
  image: StaticImage
}

export function MiniProduct({ name, priceLabel, image }: MiniProductProps) {
  return (
    <div className="flex flex-col">
      <div className="relative aspect-[154/146] w-full overflow-hidden rounded-[14px] bg-placeholder">
        <Image src={image.src} alt={image.alt} fill sizes="154px" className="object-cover" />
      </div>
      <p className="mt-2 text-[14px] font-medium text-ink">{name}</p>
      <p className="mt-1.5 text-[13px] text-ink-muted">{priceLabel}</p>
    </div>
  )
}
