import type { Metadata } from "next"

import {
  HelpBurnCare,
  HelpFaq,
  HelpIntro,
  HelpPolicies,
  HelpShippingReturns,
  HelpSizes,
} from "@/components/help/help-sections"
import { HoneyCtaBand } from "@/components/sections/honey-cta-band"
import { Breadcrumb } from "@/components/site/breadcrumb"
import { helpContent } from "@/lib/content/help"

export const metadata: Metadata = {
  title: helpContent.metaTitle,
  description: helpContent.metaDescription,
}

/* Help, FAQ & care (12 Help, FAQ & care.pdf). Static page — no data fetching. */
export default function HelpPage() {
  const { breadcrumb, cta } = helpContent

  return (
    <div className="pb-[118px]">
      <Breadcrumb items={breadcrumb} />
      <HelpIntro />
      <HelpFaq />
      <HelpBurnCare />
      <HelpSizes />
      <HelpShippingReturns />
      <HelpPolicies />
      <HoneyCtaBand title={cta.title} action={cta.action} className="pt-10" bandClassName="h-[139px] px-12" contentClassName="pb-[10px]" />
    </div>
  )
}
