"use client"

import { createContext, useContext, useState } from "react"

import type { ProductVariantData } from "@/lib/data/product-detail"
import { formatPrice } from "@/lib/format"

/*
 * Selected-variant state shared by the gallery, the price and the purchase
 * panel, which sit in different columns of the server-rendered layout.
 */
type ProductSelection = {
  selectedVariantId: string
  setSelectedVariantId: (id: string) => void
}

const ProductSelectionContext = createContext<ProductSelection | null>(null)

export function ProductSelectionProvider({
  initialVariantId,
  children,
}: {
  initialVariantId: string
  children: React.ReactNode
}) {
  const [selectedVariantId, setSelectedVariantId] = useState(initialVariantId)
  return (
    <ProductSelectionContext.Provider value={{ selectedVariantId, setSelectedVariantId }}>
      {children}
    </ProductSelectionContext.Provider>
  )
}

export function useProductSelection(): ProductSelection {
  const context = useContext(ProductSelectionContext)
  if (!context) throw new Error("useProductSelection must be used inside ProductSelectionProvider")
  return context
}

/* Price of the selected variant — "[₹ PRICE]" until the stored unit is confirmed (lib/format.ts). */
export function SelectedPrice({ variants, className }: { variants: ProductVariantData[]; className?: string }) {
  const { selectedVariantId } = useProductSelection()
  const variant = variants.find((entry) => entry.id === selectedVariantId) ?? variants[0]
  return <p className={className}>{formatPrice(variant?.price)}</p>
}
