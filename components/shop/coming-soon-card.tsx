import Image from "next/image"

import { UnavailableButton } from "@/components/site/unavailable-button"
import { shopContent } from "@/lib/content/shop"

/*
 * Forest "Coming soon" tile (same 440 × 540 footprint as a Shop product card)
 * with the layered hills illustration along the bottom. Static content —
 * "Notify me" is disabled until back-in-stock sign-ups exist.
 */
export function ComingSoonCard({ title, body }: { title: string; body: string }) {
  const { eyebrow, cta, illustration } = shopContent.comingSoon

  return (
    <article className="relative flex aspect-[440/540] w-full flex-col items-center overflow-hidden rounded-card bg-forest px-6 pt-[98px] text-center">
      <p className="text-[12px] font-bold tracking-[0.1em] text-honey">{eyebrow}</p>
      <h3 className="mt-[9px] font-heading text-[30px] leading-[1.2] text-on-forest">{title}</h3>
      <p className="mt-[15px] max-w-[310px] text-[14px] leading-[1.5] text-on-forest-subtle">{body}</p>
      <UnavailableButton
        variant="secondary"
        label={`${cta}: ${title}`}
        wrapperClassName="mt-3"
        className="h-[42px] px-6 text-[13.5px]"
      >
        {cta}
      </UnavailableButton>
      <Image
        src={illustration.src}
        alt=""
        width={illustration.width}
        height={illustration.height}
        className="absolute inset-x-0 bottom-0 h-auto w-full"
      />
    </article>
  )
}
