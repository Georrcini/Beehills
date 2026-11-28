"use client"

import { createContext, useContext, useState, useTransition } from "react"

import { QuantityStepper } from "@/components/ui/quantity-stepper"
import { removeCartItem, updateCartItem, type UpdateCartItemResult } from "@/lib/cart/actions"
import { cartContent } from "@/lib/content/cart"

/*
 * Interactive parts of one cart row: quantity stepper, Remove, and the row's
 * status message. The row layout itself is server-rendered (cart-line.tsx).
 *
 * The stepper only calls the server when a value is committed (button release,
 * blur after typing, arrow keys), never per keystroke. Every change is
 * re-validated on the server (ownership, availability, stock, max 10); after
 * it, the server action refreshes the page so totals and the header count
 * update. The parent keys this provider on the stored quantity, so the
 * stepper resets to the server value after every refresh.
 *
 * In the development design preview nothing is sent to the server.
 */
type LineContext = {
  itemId: string
  title: string
  storedQuantity: number
  maxQuantity: number
  preview: boolean
  quantity: number
  setQuantity: (value: number) => void
  message: string | null
  setMessage: (value: string | null) => void
  isPending: boolean
  startTransition: React.TransitionStartFunction
}

const CartLineContext = createContext<LineContext | null>(null)

function useCartLine(): LineContext {
  const context = useContext(CartLineContext)
  if (!context) throw new Error("Cart line controls must be used inside CartLineProvider")
  return context
}

function messageFor(result: Exclude<UpdateCartItemResult, { ok: true }>): string {
  const { messages } = cartContent
  switch (result.code) {
    case "limit":
      return messages.limit(result.limit)
    case "not_found":
    case "unavailable":
    case "out_of_stock":
    case "invalid":
    case "error":
      return messages[result.code]
  }
}

type CartLineProviderProps = {
  itemId: string
  title: string
  quantity: number
  maxQuantity: number
  preview?: boolean
  children: React.ReactNode
}

export function CartLineProvider({ itemId, title, quantity, maxQuantity, preview = false, children }: CartLineProviderProps) {
  const [displayed, setDisplayed] = useState(quantity)
  const [message, setMessage] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  return (
    <CartLineContext.Provider
      value={{
        itemId,
        title,
        storedQuantity: quantity,
        maxQuantity,
        preview,
        quantity: displayed,
        setQuantity: setDisplayed,
        message,
        setMessage,
        isPending,
        startTransition,
      }}
    >
      {children}
    </CartLineContext.Provider>
  )
}

export function CartLineQuantity() {
  const line = useCartLine()
  const canChange = line.maxQuantity >= 1

  const commit = (value: number | null) => {
    if (value === null || Number.isNaN(value)) return
    const next = Math.min(Math.max(1, Math.round(value)), Math.max(1, line.maxQuantity))
    line.setQuantity(next)
    if (next === line.storedQuantity) return
    if (line.preview) {
      line.setMessage(cartContent.messages.previewUpdate)
      return
    }
    line.setMessage(null)
    line.startTransition(async () => {
      const result = await updateCartItem({ itemId: line.itemId, quantity: next })
      if (!result.ok) {
        line.setQuantity(line.storedQuantity)
        line.setMessage(messageFor(result))
      }
    })
  }

  return (
    <QuantityStepper
      size="lg"
      label={`Quantity of ${line.title}`}
      value={line.quantity}
      min={1}
      max={Math.max(1, line.maxQuantity, line.storedQuantity)}
      step={1}
      allowWheelScrub={false}
      disabled={!canChange || line.isPending}
      onValueChange={(value) => {
        if (value === null || Number.isNaN(value)) return
        line.setQuantity(Math.round(value))
      }}
      onValueCommitted={commit}
      className="shrink-0"
    />
  )
}

export function CartLineRemove() {
  const line = useCartLine()

  const remove = () => {
    if (line.isPending) return
    if (line.preview) {
      line.setMessage(cartContent.messages.previewRemove)
      return
    }
    line.setMessage(null)
    line.startTransition(async () => {
      const result = await removeCartItem({ itemId: line.itemId })
      if (!result.ok) line.setMessage(cartContent.messages[result.code])
    })
  }

  return (
    <button
      type="button"
      onClick={remove}
      disabled={line.isPending}
      aria-label={`${cartContent.remove} ${line.title}`}
      className="text-[13px] text-ink-muted underline underline-offset-[3px] outline-none hover:text-forest focus-visible:ring-3 focus-visible:ring-ring/40 disabled:opacity-60"
    >
      {cartContent.remove}
    </button>
  )
}

/** Result of the last change on this row (screen readers hear it too). */
export function CartLineStatus() {
  const { message } = useCartLine()
  return (
    <p role="status" aria-live="polite" className="mt-1.5 text-[13px] text-destructive empty:hidden">
      {message}
    </p>
  )
}
