import Image from "next/image"

import { shopContent } from "@/lib/content/shop"

/* Wide meadow banner (1360 × 420) with the cream "Own your atmosphere" card. */
export function ShopBanner() {
  const { banner } = shopContent

  return (
    <section className="container-site mt-[27px]" aria-labelledby="shop-banner-title">
      <div className="relative aspect-[1360/420] overflow-hidden rounded-panel bg-placeholder">
        <Image
          src={banner.image.src}
          alt={banner.image.alt}
          fill
          preload
          sizes="(min-width: 1440px) 1360px, 95vw"
          className="object-cover object-[50%_21%]"
        />
        <div className="absolute bottom-7 left-7 rounded-[20px] bg-cream/94 px-6 pt-[17px] pb-[19px]">
          <h2 id="shop-banner-title" className="font-heading text-[24px] leading-[1.3] text-forest">
            {banner.title}
          </h2>
          <p className="mt-1.5 text-[13px] text-ink-muted">{banner.subtitle}</p>
        </div>
      </div>
    </section>
  )
}
