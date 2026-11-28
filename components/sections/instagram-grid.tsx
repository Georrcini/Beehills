import Image from "next/image"

import type { StaticImage } from "@/lib/content/images"

/* Row of five portrait tiles (259 × 324 at 1440, 20px radius). */
export function InstagramGrid({ images }: { images: readonly StaticImage[] }) {
  return (
    <ul className="grid grid-cols-5 gap-4">
      {images.map((image) => (
        <li key={image.src} className="relative aspect-[259/324] overflow-hidden rounded-[20px] bg-placeholder">
          <Image src={image.src} alt={image.alt} fill sizes="(min-width: 1440px) 259px, 18vw" className="object-cover" />
        </li>
      ))}
    </ul>
  )
}
