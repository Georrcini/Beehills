import Image from "next/image"

import { siteContent } from "@/lib/content/site-content"

/*
 * Round outlined social icons (Footer version B). Profiles without a confirmed
 * URL (`href: null` in site-content) render as non-interactive icons.
 */
const ringClass =
  "inline-flex size-[46px] items-center justify-center rounded-full border border-on-forest/35"

export function SocialLinks() {
  return (
    <ul className="flex gap-2.5" aria-label="BeeHills on social media">
      {siteContent.social.map((profile) => {
        const icon = <Image src={profile.icon} alt="" width={18} height={18} />
        return (
          <li key={profile.id}>
            {profile.href ? (
              <a
                href={profile.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={profile.label}
                className={`${ringClass} transition-colors hover:bg-on-forest/10`}
              >
                {icon}
              </a>
            ) : (
              <span
                className={ringClass}
                title={`${profile.label} — ${siteContent.comingSoon.toLowerCase()}`}
              >
                {icon}
                <span className="sr-only">
                  {profile.label} ({siteContent.comingSoon.toLowerCase()})
                </span>
              </span>
            )}
          </li>
        )
      })}
    </ul>
  )
}
