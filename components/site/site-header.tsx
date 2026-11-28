import Link from "next/link"
import { SearchIcon, UserIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { BrandMark } from "@/components/site/brand-mark"
import { CartButton } from "@/components/site/cart-button"
import { CartCount } from "@/components/site/cart-count"
import { SiteNavLinks } from "@/components/site/site-nav-links"
import { siteContent } from "@/lib/content/site-content"

/*
 * Desktop header (70px): nav · centred brand mark · search / account / cart.
 * Search has no backend yet, so it is visible but disabled ("Coming soon").
 * The cart count badge streams in per request (components/site/cart-count.tsx).
 */
export function SiteHeader() {
  return (
    <header className="container-site grid h-[70px] grid-cols-[1fr_auto_1fr] items-center">
      <SiteNavLinks />

      <Link href="/" aria-label="BeeHills — home" className="justify-self-center">
        <BrandMark tone="forest" size={41} alt="" />
      </Link>

      <div className="flex items-center justify-end gap-3.5">
        <span title={`Search — ${siteContent.comingSoon.toLowerCase()}`} className="inline-flex">
          <Button
            variant="ghost"
            size="icon-sm"
            disabled
            className="disabled:opacity-100 hover:bg-transparent"
            aria-label={`Search (${siteContent.comingSoon.toLowerCase()})`}
          >
            <SearchIcon className="size-5" strokeWidth={1.75} />
          </Button>
        </span>
        <Link
          href="/login"
          aria-label="Account"
          className="inline-flex size-8 items-center justify-center rounded-full text-ink transition-colors outline-none hover:text-forest focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          <UserIcon className="size-5" strokeWidth={1.75} />
        </Link>
        <CartButton countSlot={<CartCount />} />
      </div>
    </header>
  )
}
