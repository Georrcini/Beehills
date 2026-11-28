import Link from "next/link"
import { InfoIcon } from "lucide-react"

import { CartEmpty } from "@/components/cart/cart-empty"
import { CartLine } from "@/components/cart/cart-line"
import { CartSummary } from "@/components/cart/cart-summary"
import { RelatedProducts } from "@/components/product/related-products"
import { Breadcrumb } from "@/components/site/breadcrumb"
import type { ProductCardProps } from "@/components/shop/product-card"
import type { CartView as CartViewData } from "@/lib/cart/cart-view"
import { cartContent } from "@/lib/content/cart"

/*
 * Cart page body (Cart PDF, 1440 desktop):
 *   breadcrumb · "Your cart (N)" + "← Continue shopping"
 *   900px item list | 420px order summary
 *   "Complete the glow" — four compact product cards
 * The gift-note card in the design is not built (no database field).
 */
export type CartViewProps = {
  cart: CartViewData
  suggestions: (ProductCardProps & { id: string })[]
  /** Development design preview: no server calls from the controls. */
  preview?: boolean
  /** One-time message after sign-in when guest-cart items were adjusted (Stage 6). */
  notice?: string
}

export function CartView({ cart, suggestions, preview = false, notice }: CartViewProps) {
  const isEmpty = cart.lines.length === 0

  return (
    <div className="pb-[120px]">
      <Breadcrumb items={cartContent.breadcrumb} />

      <div className="container-site mt-[16px] flex items-end justify-between gap-10">
        <h1 className="font-heading text-[72px] leading-none text-forest">
          {cartContent.title}
          {!isEmpty && (
            <>
              {" "}
              <em className="font-accent text-[1.1em] leading-none font-normal">({cart.itemCount})</em>
            </>
          )}
        </h1>
        {!isEmpty && (
          <Link
            href={cartContent.continueShopping.href}
            className="relative top-[22px] text-[14px] font-semibold text-forest outline-none hover:underline focus-visible:underline"
          >
            {cartContent.continueShopping.label}
          </Link>
        )}
      </div>

      <div className="container-site mt-[54px]">
        {notice && (
          <p
            role="status"
            data-slot="cart-notice"
            className="mb-6 flex items-center gap-3 rounded-inner border border-hairline bg-surface px-5 py-3.5 text-[14.5px] text-ink"
          >
            <InfoIcon aria-hidden className="size-[18px] shrink-0 text-forest" strokeWidth={2} />
            {notice}
          </p>
        )}
        {isEmpty ? (
          <CartEmpty />
        ) : (
          <div className="grid grid-cols-[900fr_420fr] items-stretch gap-10">
            <ul aria-label="Items in your cart" className="self-start border-t border-hairline">
              {cart.lines.map((line) => (
                <CartLine key={line.id} line={line} preview={preview} />
              ))}
            </ul>
            <CartSummary itemCount={cart.itemCount} subtotal={cart.subtotal} />
          </div>
        )}
      </div>

      <RelatedProducts
        items={suggestions}
        cardSize="compact"
        title={
          <>
            {cartContent.suggestions.title}{" "}
            <em className="font-accent text-[1.1em] leading-none font-normal">{cartContent.suggestions.accent}</em>
          </>
        }
        className="pt-[119px]"
        listClassName="mt-[42px]"
      />
    </div>
  )
}

/* Streaming fallback: the page frame without any cart data. */
export function CartViewFallback() {
  return (
    <div aria-busy className="pb-[120px]">
      <Breadcrumb items={cartContent.breadcrumb} />
      <div className="container-site mt-[16px]">
        <h1 className="font-heading text-[72px] leading-none text-forest">{cartContent.title}</h1>
      </div>
      <div className="container-site mt-[54px]">
        <div aria-hidden className="h-[260px] rounded-card bg-surface" />
      </div>
    </div>
  )
}
