import type { Metadata } from "next"

import {
  GiftingCorporate,
  GiftingHero,
  GiftingOccasions,
  GiftingPacked,
  GiftingSets,
} from "@/components/gifting/gifting-sections"
import { Breadcrumb } from "@/components/site/breadcrumb"
import { giftingContent } from "@/lib/content/gifting"

export const metadata: Metadata = {
  title: giftingContent.metaTitle,
  description: giftingContent.metaDescription,
}

/* Gifting (06 Gifting.pdf). Static page — no data fetching, nothing added to a cart or sent. */
export default function GiftingPage() {
  return (
    <div className="pb-[118px]">
      <Breadcrumb items={giftingContent.breadcrumb} />
      <GiftingHero />
      <GiftingSets />
      <GiftingOccasions />
      <GiftingPacked />
      <GiftingCorporate />
    </div>
  )
}
