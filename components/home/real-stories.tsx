import { VideoStoryCard } from "@/components/sections/video-story-card"
import { UnavailableButton } from "@/components/site/unavailable-button"
import { homeContent } from "@/lib/content/home"

/* "Real stories from the hills": intro + three film cards (films not available yet). */
export function RealStories() {
  const { realStories } = homeContent

  return (
    <section className="container-site pt-[120px]" aria-labelledby="stories-title">
      <div className="grid grid-cols-[346px_1fr] items-end gap-4">
        <div className="pb-3">
          <h2 id="stories-title" className="font-heading text-[50px] leading-[1.08] text-forest">
            {realStories.title}
            <br />
            <em className="font-accent text-[55px] font-normal">{realStories.accent}</em>
          </h2>
          <p className="mt-[17px] text-[15.5px] leading-[1.55] text-ink-muted">
            {realStories.description[0]}
            <br />
            {realStories.description[1]}
          </p>
          <UnavailableButton variant="secondary" className="mt-4 h-[46px] px-6 whitespace-pre">
            {realStories.cta}
          </UnavailableButton>
        </div>

        <ul className="grid grid-cols-3 gap-4">
          {realStories.stories.map((story) => (
            <li key={story.role}>
              <VideoStoryCard name={story.name} role={story.role} image={story.image} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
