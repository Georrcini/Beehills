import type { Metadata } from "next"
import { Suspense } from "react"

import { CartView, CartViewFallback } from "@/components/cart/cart-view"
import { getRelatedProducts } from "@/lib/data/product-detail"
import { getCart } from "@/lib/data/cart"
import { cartContent } from "@/lib/content/cart"
import { formatPrice } from "@/lib/format"

/*
 * Cart. The cart belongs to the signed-in customer or the guest cookie, so it
 * is read per request behind <Suspense>. Viewing the page never writes:
 * quantity changes and removals go through the server actions in
 * lib/cart/actions.ts, which re-check ownership and stock every time.
 *
 * `?merge=updated` (set after sign-in when guest-cart items were adjusted or
 * are unavailable) shows the fixed merge notice; any other value is ignored.
 */
export const metadata: Metadata = {
  title: "Your cart",
  robots: { index: false, follow: false },
}

type CartPageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default function CartPage({ searchParams }: CartPageProps) {
  return (
    <Suspense fallback={<CartViewFallback />}>
      <CartContent searchParams={searchParams} />
    </Suspense>
  )
}

async function CartContent({ searchParams }: CartPageProps) {
  const { mergeNotice } = cartContent
  const showNotice = (await searchParams)[mergeNotice.param] === mergeNotice.value
  const cart = await getCart()
  // "Complete the glow": other ACTIVE products, never ones already in the cart.
  const suggestions = await getRelatedProducts(cart.productIds, [])

  return (
    <CartView
      cart={cart}
      notice={showNotice ? mergeNotice.text : undefined}
      suggestions={suggestions.map((item) => ({
        id: item.id,
        name: item.name,
        href: item.href,
        image: item.image,
        priceLabel: formatPrice(item.fromPrice),
      }))}
    />
  )
}
