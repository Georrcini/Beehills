"use client"

import { usePathname, useRouter } from "next/navigation"
import { useEffect } from "react"

import { mergeGuestCart } from "@/lib/cart/actions"
import { cartContent } from "@/lib/content/cart"

/*
 * Header recovery for the guest-cart merge (Stage 6, approved D6). The header
 * renders this only when the server sees a signed-in session AND a guest cart
 * cookie in the same request — an interrupted login, a sign-in in another
 * tab, or an earlier merge that failed. It calls the idempotent merge action:
 *
 *   - at most once per page load (module flag), never on /login (the login
 *     form runs the merge itself), and
 *   - after a failure, not again in this tab for RETRY_DELAY_MS, so a lasting
 *     error can never become a request loop.
 *
 * Several tabs may call it at once; the merge transaction serialises them and
 * all but one find nothing to merge. When items were adjusted or are
 * unavailable, the customer is sent to the cart with the approved notice.
 */
const RETRY_KEY = "bh_cart_merge_retry_after"
const RETRY_DELAY_MS = 60_000
let attemptedThisPageLoad = false

function retryBlocked() {
  try {
    return Number(window.sessionStorage.getItem(RETRY_KEY) ?? 0) > Date.now()
  } catch {
    return false
  }
}

function blockRetry() {
  try {
    window.sessionStorage.setItem(RETRY_KEY, String(Date.now() + RETRY_DELAY_MS))
  } catch {
    // Storage unavailable: the once-per-page-load flag still applies.
  }
}

export function GuestCartMerge() {
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    if (pathname === "/login" || attemptedThisPageLoad || retryBlocked()) return
    attemptedThisPageLoad = true

    mergeGuestCart().then(
      (result) => {
        if (!result.ok) return blockRetry()
        if (result.notice) router.push(cartContent.mergeNotice.href)
      },
      () => blockRetry()
    )
  }, [pathname, router])

  return null
}
