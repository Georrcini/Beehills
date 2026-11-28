import Link from "next/link"
import { cn } from "cn"

import { buttonVariants } from "@/components/ui/button"

/*
 * Header "Cart" pill.
 *
 * The header passes the Suspense-wrapped count badge through `countSlot`
 * (components/site/cart-count.tsx) — the cart is read from the session/guest
 * cookie, so it must stream in behind <Suspense> (Cache Components).
 */
type CartButtonProps = {
  countSlot?: React.ReactNode
  className?: string
}

export function CartButton({ countSlot, className }: CartButtonProps) {
  return (
    <Link href="/cart" className={cn(buttonVariants({ size: "sm" }), className)}>
      <span>Cart</span>
      {countSlot}
    </Link>
  )
}
