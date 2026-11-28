import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { cartContent } from "@/lib/content/cart"

/*
 * Empty cart (no design in the PDFs — approved for Stage 5): a short message
 * and a "Continue shopping" button in the cream card used for other empty
 * states. The order summary is not shown.
 */
export function CartEmpty() {
  const { empty } = cartContent

  return (
    <div
      data-slot="cart-empty"
      className="flex h-[260px] flex-col items-center justify-center rounded-card bg-surface text-center"
    >
      <h2 className="font-heading text-[28px] leading-[1.3] text-ink">{empty.title}</h2>
      <p className="mt-2 text-[15px] text-ink-muted">{empty.body}</p>
      <Link href={empty.cta.href} className={buttonVariants({ className: "mt-6 h-[50px] px-7 text-[14.5px]" })}>
        {empty.cta.label}
      </Link>
    </div>
  )
}
