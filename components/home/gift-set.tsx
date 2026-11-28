import Image from "next/image"
import Link from "next/link"
import { cn } from "cn"

import { buttonVariants } from "@/components/ui/button"
import { MiniProduct } from "@/components/shop/mini-product"
import { UnavailableButton } from "@/components/site/unavailable-button"
import { homeContent } from "@/lib/content/home"

/*
 * "The gift set": copy, four mini products, CTAs (left) and the gift box photo
 * (right, 660 × 600). No gift-set product exists yet, so "Add set to cart" is
 * disabled and prices stay as design placeholders.
 */
export function GiftSet() {
  const { giftSet } = homeContent

  return (
    <section className="container-site pt-[120px]" aria-labelledby="gift-title">
      <div className="grid grid-cols-2 items-center gap-10">
        <div>
          <p className="text-[13px] font-semibold text-ink-muted">{giftSet.eyebrow}</p>
          <h2 id="gift-title" className="mt-2.5 font-heading text-[50px] leading-[1.16] text-forest">
            {giftSet.titleLines[0]}
            <br />
            {giftSet.titleLead}{" "}
            <em className="font-accent text-[55px] font-normal">{giftSet.accent}</em>
          </h2>
          <p className="mt-2.5 text-[15.5px] leading-[1.55] text-ink-muted">
            {giftSet.description[0]}
            <br />
            {giftSet.description[1]}
          </p>

          <ul className="mt-[38px] grid grid-cols-4 gap-3">
            {giftSet.items.map((item) => (
              <li key={item.name}>
                <MiniProduct name={item.name} priceLabel={item.price} image={item.image} />
              </li>
            ))}
          </ul>

          <div className="mt-[35px] flex gap-3">
            <UnavailableButton className="h-12 px-6">{giftSet.addSetLabel}</UnavailableButton>
            <Link
              href={giftSet.corporateCta.href}
              className={cn(buttonVariants({ variant: "outline" }), "h-12 px-6")}
            >
              {giftSet.corporateCta.label}
            </Link>
          </div>
        </div>

        <div className="relative aspect-[660/600] overflow-hidden rounded-panel bg-placeholder">
          <Image
            src={giftSet.image.src}
            alt={giftSet.image.alt}
            fill
            sizes="(min-width: 1440px) 660px, 48vw"
            className="object-cover"
          />
        </div>
      </div>
    </section>
  )
}
