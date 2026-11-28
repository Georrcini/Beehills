"use client"

import { useState } from "react"
import Image from "next/image"
import { cn } from "cn"

import { ImagePlaceholder } from "@/components/ui/image-placeholder"
import { useProductSelection } from "@/components/product/product-selection"
import type { ProductImageData } from "@/lib/data/product-detail"

/*
 * Main image (720 × 800 at 1440) + a row of square thumbnails (171px, 12px
 * gap). Clicking a thumbnail shows it as the main image; the active thumbnail
 * gets the 2px forest ring from the design.
 *
 * Images belonging to the selected variant are listed first; images of other
 * variants are hidden. With no images at all a neutral placeholder is shown —
 * reference photography is never substituted for a real product's photos.
 */
const isRemote = (src: string) => /^https?:\/\//.test(src)

export function ProductGallery({ images, productName }: { images: ProductImageData[]; productName: string }) {
  const { selectedVariantId } = useProductSelection()
  const visible = [
    ...images.filter((image) => image.variantId === selectedVariantId),
    ...images.filter((image) => image.variantId === null),
  ]

  // Reset to the first image whenever the variant (and so the image list) changes.
  const [state, setState] = useState({ variantId: selectedVariantId, index: 0 })
  const activeIndex = state.variantId === selectedVariantId ? Math.min(state.index, visible.length - 1) : 0
  const active = visible[activeIndex]

  if (!active) {
    return (
      <ImagePlaceholder
        label={`${productName} — photo coming soon`}
        className="aspect-[720/800] w-full rounded-card"
      />
    )
  }

  return (
    <div>
      <div className="relative aspect-[720/800] overflow-hidden rounded-card bg-placeholder">
        <Image
          key={active.id}
          src={active.src}
          alt={active.alt}
          fill
          preload={activeIndex === 0}
          sizes="(min-width: 1440px) 720px, 50vw"
          unoptimized={isRemote(active.src)}
          className="object-cover"
        />
      </div>

      {visible.length > 1 && (
        <ul className="mt-3 grid grid-cols-4 gap-3" aria-label={`${productName} images`}>
          {visible.map((image, index) => {
            const isActive = index === activeIndex
            return (
              <li key={image.id}>
                <button
                  type="button"
                  aria-pressed={isActive}
                  aria-label={`Show image ${index + 1} of ${visible.length}: ${image.alt}`}
                  onClick={() => setState({ variantId: selectedVariantId, index })}
                  className={cn(
                    "relative block aspect-square w-full overflow-hidden rounded-inner bg-placeholder outline-none transition-shadow",
                    "focus-visible:ring-3 focus-visible:ring-ring/40",
                    isActive && "ring-2 ring-forest focus-visible:ring-2"
                  )}
                >
                  <Image
                    src={image.src}
                    alt=""
                    fill
                    sizes="(min-width: 1440px) 171px, 12vw"
                    unoptimized={isRemote(image.src)}
                    className="object-cover"
                  />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
