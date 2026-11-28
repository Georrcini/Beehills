"use client"

import { useEffect, useSyncExternalStore } from "react"

import { cartContent } from "@/lib/content/cart"

/*
 * Header cart badge. Shows the server-read count (total available units).
 *
 * The development-only cart design preview (app/(site)/dev/cart-preview)
 * shows sample lines that are not in any cart, so it renders
 * <PreviewCartCount> to make the header badge show the same available-unit
 * count as the preview heading while it is on screen. Nothing else sets the
 * override, so outside that page the badge always shows the real count.
 */
let previewCount: number | null = null
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
const getSnapshot = () => previewCount
const getServerSnapshot = () => null

function setPreviewCount(count: number | null) {
  previewCount = count
  listeners.forEach((listener) => listener())
}

const badgeClass =
  "inline-flex size-[22px] items-center justify-center rounded-full bg-honey text-[12px] leading-none font-semibold text-forest tabular-nums"

export function CartCountBadge({ count }: { count?: number }) {
  const override = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  const shown = override ?? count

  if (shown === undefined) return <span aria-hidden className={badgeClass} />
  return (
    <>
      <span aria-hidden data-slot="cart-count" className={badgeClass}>
        {shown}
      </span>
      <span className="sr-only">, {cartContent.countLabel(shown)}</span>
    </>
  )
}

/** Development preview only: the header badge shows `count` while mounted. */
export function PreviewCartCount({ count }: { count: number }) {
  useEffect(() => {
    setPreviewCount(count)
    return () => setPreviewCount(null)
  }, [count])
  return null
}
