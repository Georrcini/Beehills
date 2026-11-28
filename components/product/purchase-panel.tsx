"use client"

import { useState, useTransition } from "react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { QuantityStepper } from "@/components/ui/quantity-stepper"
import { SizeSelector } from "@/components/ui/size-selector"
import { UnavailableButton } from "@/components/site/unavailable-button"
import { useProductSelection } from "@/components/product/product-selection"
import { addToCart, type AddToCartResult } from "@/lib/cart/actions"
import { cartConfig } from "@/lib/cart/config"
import { productContent, type ProductKind } from "@/lib/content/product"
import type { ProductVariantData, VariantAvailability } from "@/lib/data/product-detail"

/*
 * Size selector, quantity, Add to cart and (disabled) Buy it now.
 *
 * Client-side limits mirror the server: quantity 1 … min(10, available stock).
 * Sizes without stock or without an inventory record are disabled. The server
 * action re-validates everything; the message shown is always its real result.
 * In the development design preview no request is sent.
 */
type PurchasePanelProps = {
  variants: ProductVariantData[]
  availability: VariantAvailability
  kind: ProductKind
  productName: string
  /** Server-rendered Size guide dialog (candles only). */
  sizeGuide?: React.ReactNode
  preview?: boolean
}

type Status = { tone: "success" | "error"; text: string } | null

const limitFor = (available: number | null | undefined) =>
  Math.max(0, Math.min(cartConfig.maxLineQuantity, available ?? 0))

function messageFor(result: AddToCartResult): Status {
  const { messages } = productContent.purchase
  if (result.ok) return { tone: "success", text: messages.added(result.lineQuantity) }
  switch (result.code) {
    case "limit":
      return { tone: "error", text: messages.limit(result.remaining, result.limit) }
    case "unavailable":
    case "out_of_stock":
    case "invalid":
    case "error":
      return { tone: "error", text: messages[result.code] }
  }
}

export function PurchasePanel({ variants, availability, kind, productName, sizeGuide, preview }: PurchasePanelProps) {
  const { purchase, variants: variantCopy } = productContent
  const { selectedVariantId, setSelectedVariantId } = useProductSelection()
  const [quantity, setQuantity] = useState(1)
  const [status, setStatus] = useState<Status>(null)
  const [isPending, startTransition] = useTransition()

  const selected = variants.find((variant) => variant.id === selectedVariantId) ?? variants[0]
  const maxQuantity = limitFor(availability[selected.id])
  const canAdd = maxQuantity >= 1
  const safeQuantity = Math.min(Math.max(1, quantity), Math.max(1, maxQuantity))
  const label = kind === "candle" ? variantCopy.candleLabel : variantCopy.otherLabel

  const handleAdd = () => {
    if (!canAdd || isPending) return
    if (preview) {
      setStatus({ tone: "success", text: purchase.messages.preview })
      return
    }
    setStatus(null)
    startTransition(async () => {
      const result = await addToCart({ variantId: selected.id, quantity: safeQuantity })
      setStatus(messageFor(result))
    })
  }

  return (
    <div className="mt-[18px]">
      <div className="flex items-baseline justify-between gap-4">
        <p id="variant-label" className="text-[14px] font-semibold text-ink">
          {label.lead}
          {label.detail && (
            <>
              <span aria-hidden className="mx-1.5">
                ·
              </span>
              {label.detail}
            </>
          )}
        </p>
        {sizeGuide}
      </div>

      <SizeSelector
        aria-labelledby="variant-label"
        className="mt-4"
        value={selected.id}
        onValueChange={(value) => {
          setSelectedVariantId(value as string)
          setQuantity(1)
          setStatus(null)
        }}
        options={variants.map((variant) => {
          const available = limitFor(availability[variant.id]) >= 1
          return {
            value: variant.id,
            label: variant.name,
            disabled: !available,
            srLabel: available ? undefined : variantCopy.unavailableSuffix,
          }
        })}
      />

      <div className="mt-6 flex gap-3">
        <QuantityStepper
          size="lg"
          label={`Quantity of ${productName} ${selected.name}`}
          value={safeQuantity}
          min={1}
          max={Math.max(1, maxQuantity)}
          step={1}
          allowWheelScrub={false}
          disabled={!canAdd || isPending}
          onValueChange={(value) => {
            if (value === null || Number.isNaN(value)) return
            setQuantity(Math.round(value))
            setStatus(null)
          }}
          className="shrink-0"
        />
        <Button
          type="button"
          onClick={handleAdd}
          disabled={!canAdd || isPending}
          aria-describedby={status ? "purchase-status" : undefined}
          className="h-[52px] flex-1 text-[15px]"
        >
          {!canAdd ? purchase.soldOut : isPending ? purchase.adding : purchase.addToCart}
        </Button>
      </div>

      <UnavailableButton
        variant="secondary"
        label={purchase.buyNow}
        wrapperClassName="mt-3 flex w-full"
        className="h-[52px] w-full text-[15px]"
      >
        {purchase.buyNow}
      </UnavailableButton>

      <p
        id="purchase-status"
        role="status"
        aria-live="polite"
        className={cn(
          "text-[14px] empty:hidden",
          status && "mt-4",
          status?.tone === "error" ? "text-destructive" : "text-forest"
        )}
      >
        {status?.text}
      </p>
    </div>
  )
}
