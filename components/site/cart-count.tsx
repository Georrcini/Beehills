import { Suspense } from "react"

import { GuestCartMerge } from "@/components/cart/guest-cart-merge"
import { CartCountBadge } from "@/components/site/cart-count-badge"
import { getHeaderCart } from "@/lib/data/cart"

/*
 * Honey count badge inside the header "Cart" pill (shown even at 0, as in the
 * PDFs). The count is total available units in the visitor's cart — the same
 * read as the cart page heading — taken per request from the session or guest
 * cookie, so it streams in behind Suspense; the fallback keeps the badge's
 * size without showing a number.
 *
 * When a signed-in session and a guest cart cookie coexist, it also mounts the
 * guest-cart merge recovery (renders nothing).
 */
export function CartCount() {
  return (
    <Suspense fallback={<CartCountBadge />}>
      <CartCountValue />
    </Suspense>
  )
}

async function CartCountValue() {
  const { count, mergePending } = await getHeaderCart()
  return (
    <>
      <CartCountBadge count={count} />
      {mergePending && <GuestCartMerge />}
    </>
  )
}
