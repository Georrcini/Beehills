import type { Metadata } from "next"

import {
  ProcessClosing,
  ProcessHeroPhoto,
  ProcessIngredients,
  ProcessLeaveOut,
  ProcessStats,
  ProcessSteps,
} from "@/components/process/process-sections"
import { PageHero } from "@/components/sections/page-hero"
import { Breadcrumb } from "@/components/site/breadcrumb"
import { processContent } from "@/lib/content/process"

export const metadata: Metadata = {
  title: processContent.metaTitle,
  description: processContent.metaDescription,
}

/* Our process (04 Our Process.pdf). Static page — no data fetching. */
export default function ProcessPage() {
  const { breadcrumb, hero } = processContent

  return (
    <div className="pb-[117px]">
      <Breadcrumb items={breadcrumb} />
      <PageHero
        className="mt-[30px]"
        eyebrow={hero.eyebrow}
        title={hero.title}
        accent={hero.accent}
        description={hero.description}
      />
      <ProcessHeroPhoto />
      <ProcessStats />
      <ProcessSteps />
      <ProcessIngredients />
      <ProcessLeaveOut />
      <ProcessClosing />
    </div>
  )
}
