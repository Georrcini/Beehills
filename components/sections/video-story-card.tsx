import Image from "next/image"
import { PlayIcon } from "lucide-react"

import { siteContent } from "@/lib/content/site-content"
import type { StaticImage } from "@/lib/content/images"

/*
 * Portrait story card with a play button and a name tag. No films exist yet,
 * so the play control is shown but disabled ("coming soon") — no fake playback.
 */
type VideoStoryCardProps = {
  name: string
  role: string
  image: StaticImage
}

export function VideoStoryCard({ name, role, image }: VideoStoryCardProps) {
  const note = siteContent.comingSoon.toLowerCase()
  return (
    <article className="relative aspect-[322/470] w-full overflow-hidden rounded-card bg-placeholder">
      <Image src={image.src} alt={image.alt} fill sizes="(min-width: 1440px) 322px, 23vw" className="object-cover" />

      <span title={`Film — ${note}`} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
        <button
          type="button"
          disabled
          aria-label={`Play ${role} film (${note})`}
          className="flex size-16 cursor-not-allowed items-center justify-center rounded-full bg-cream/94 text-forest"
        >
          <PlayIcon className="ml-1 size-[22px] fill-current" strokeWidth={0} />
        </button>
      </span>

      <div className="absolute bottom-3.5 left-3.5 rounded-inner bg-ink/80 px-3.5 py-3">
        <h3 className="text-[14px] font-semibold text-on-forest">{name}</h3>
        <p className="mt-0.5 text-[12.5px] text-on-forest-subtle">{role}</p>
      </div>
    </article>
  )
}
