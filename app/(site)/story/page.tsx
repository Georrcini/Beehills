import type { Metadata } from "next"

import { PageHero } from "@/components/sections/page-hero"
import { Breadcrumb } from "@/components/site/breadcrumb"
import {
  StoryFounder,
  StoryGrowing,
  StoryHands,
  StoryHeroPhoto,
  StoryTagline,
  StoryValues,
  StoryWesternGhats,
} from "@/components/story/story-sections"
import { storyContent } from "@/lib/content/story"

export const metadata: Metadata = {
  title: storyContent.metaTitle,
  description: storyContent.metaDescription,
}

/* Our story (05 Our Story.pdf). Static page — no data fetching. */
export default function StoryPage() {
  const { breadcrumb, hero } = storyContent

  return (
    <div className="pb-[118px]">
      <Breadcrumb items={breadcrumb} />
      <PageHero className="mt-[14px]" eyebrow={hero.eyebrow} title={hero.title} accent={hero.accent} size={84} lineGap={88} />
      <StoryHeroPhoto />
      <StoryWesternGhats />
      <StoryTagline />
      <StoryValues />
      <StoryFounder />
      <StoryHands />
      <StoryGrowing />
    </div>
  )
}
