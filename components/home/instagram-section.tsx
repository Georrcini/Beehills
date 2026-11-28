import { cn } from "cn"

import { buttonVariants } from "@/components/ui/button"
import { InstagramGrid } from "@/components/sections/instagram-grid"
import { homeContent } from "@/lib/content/home"
import { siteContent } from "@/lib/content/site-content"

/*
 * "Follow the season on Instagram": heading, handle pill and five photo tiles.
 * The handle links out only once the real profile URL is set in site-content.
 */
export function InstagramSection() {
  const { instagram } = homeContent
  const profileUrl = siteContent.social.find((profile) => profile.id === "instagram")?.href ?? null
  const pillClass = cn(buttonVariants({ variant: "secondary" }), "h-[46px] px-6")

  return (
    <section className="container-site pt-[122px]" aria-labelledby="instagram-title">
      <div className="flex items-end justify-between">
        <h2 id="instagram-title" className="font-heading text-[40px] leading-[1.2] text-forest">
          {instagram.titleLines[0]}
          <br />
          {instagram.titleLines[1]}
        </h2>
        {profileUrl ? (
          <a href={profileUrl} target="_blank" rel="noopener noreferrer" className={pillClass}>
            {instagram.handle}
          </a>
        ) : (
          <span
            className={cn(pillClass, "cursor-default")}
            title={`Instagram — ${siteContent.comingSoon.toLowerCase()}`}
          >
            {instagram.handle}
          </span>
        )}
      </div>

      <div className="mt-[31px]">
        <InstagramGrid images={instagram.images} />
      </div>
    </section>
  )
}
