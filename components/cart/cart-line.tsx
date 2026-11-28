import Image from "next/image"
import Link from "next/link"
import { cn } from "cn"

import {
  CartLineProvider,
  CartLineQuantity,
  CartLineRemove,
  CartLineStatus,
} from "@/components/cart/cart-line-controls"
import type { CartLineView } from "@/lib/cart/cart-view"
import { cartContent } from "@/lib/content/cart"
import { formatPrice } from "@/lib/format"

/*
 * One cart row (Cart PDF): 112 × 136 thumbnail · name + Remove · quantity
 * stepper · line price. Unavailable or out-of-stock lines are greyed, cannot
 * change quantity, show no price and can always be removed. A line above the
 * current stock says "Only N available" and its stepper is capped at N.
 */
function issueText(line: CartLineView): string | null {
  switch (line.issue?.kind) {
    case "unavailable":
      return cartContent.line.unavailable
    case "out_of_stock":
      return cartContent.line.outOfStock
    case "limited":
      return cartContent.line.limited(line.issue.limit)
    default:
      return null
  }
}

export function CartLine({ line, preview = false }: { line: CartLineView; preview?: boolean }) {
  const blocked = line.issue?.kind === "unavailable" || line.issue?.kind === "out_of_stock"
  const notice = issueText(line)
  const isRemote = line.image ? /^https?:\/\//.test(line.image.src) : false

  return (
    <li data-slot="cart-line" data-issue={line.issue?.kind ?? "none"} className="border-b border-hairline pt-[23px] pb-[21px]">
      <CartLineProvider
        key={`${line.id}:${line.quantity}`}
        itemId={line.id}
        title={line.title}
        quantity={line.quantity}
        maxQuantity={line.maxQuantity}
        preview={preview}
      >
        <div className="flex items-center">
          <div className={cn("relative h-[136px] w-[112px] shrink-0 overflow-hidden rounded-inner bg-placeholder", blocked && "opacity-55")}>
            {line.image ? (
              <Image
                src={line.image.src}
                alt={line.image.alt}
                fill
                sizes="112px"
                unoptimized={isRemote}
                className="object-cover"
              />
            ) : (
              <span role="img" aria-label={cartContent.line.imagePlaceholder(line.title)} className="absolute inset-0" />
            )}
          </div>

          <div className="ml-5 flex min-w-0 flex-1 flex-col items-start">
            <h2 className={cn("font-heading text-[22px] leading-[1.3] text-ink", blocked && "text-ink-muted")}>
              {line.href ? (
                <Link href={line.href} className="outline-none hover:text-forest focus-visible:underline">
                  {line.title}
                </Link>
              ) : (
                line.title
              )}
            </h2>
            {notice && <p className="mt-[5px] text-[13.5px] font-semibold text-destructive">{notice}</p>}
            <div className="mt-[9px]">
              <CartLineRemove />
            </div>
            <CartLineStatus />
          </div>

          <CartLineQuantity />

          <p className="ml-[19px] min-w-[74px] text-right text-[16px] font-semibold text-ink">
            {blocked ? <span className="sr-only">{notice}</span> : formatPrice(line.lineAmount)}
          </p>
        </div>
      </CartLineProvider>
    </li>
  )
}
