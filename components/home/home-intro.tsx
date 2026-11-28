import Image from "next/image"
import Link from "next/link"

import { chipVariants } from "@/components/ui/chip"
import { homeContent } from "@/lib/content/home"
import { siteContent } from "@/lib/content/site-content"

/* Centred introductory statement (line breaks as in the PDF) + category chips. */
export function HomeIntro() {
  const { intro } = homeContent

  return (
    <section className="container-site pt-[140px] text-center" aria-label="About BeeHills">
      <p className="font-heading text-[50px] leading-[1.24] text-forest">
        {intro.lines.map((line, index) => (
          <span key={line}>
            {line}
            {index < intro.lines.length - 1 ? <br /> : " "}
          </span>
        ))}
        <em className="font-accent text-[56px] leading-[1.2] font-normal">
          {intro.accentLines[0]}
          <br />
          {intro.accentLines[1]}
        </em>
      </p>

      <ul className="mt-[42px] flex justify-center gap-3">
        {intro.categories.map((category) => {
          const content = (
            <>
              <span className="relative size-[34px] shrink-0 overflow-hidden rounded-full bg-placeholder">
                <Image src={category.image.src} alt="" fill sizes="34px" className="object-cover" />
              </span>
              {category.label}
            </>
          )
          return (
            <li key={category.label}>
              {category.href ? (
                <Link href={category.href} className={chipVariants({ variant: "category" })}>
                  {content}
                </Link>
              ) : (
                <span
                  className={chipVariants({ variant: "category" })}
                  title={`${category.label} — ${siteContent.comingSoon.toLowerCase()}`}
                >
                  {content}
                  <span className="sr-only"> ({siteContent.comingSoon.toLowerCase()})</span>
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
