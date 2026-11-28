import Image from "next/image"
import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { productContent } from "@/lib/content/product"

/* "Finished by hand, not by machine." — hot-dip photo + copy (candles only). */
export function HandFinishStory() {
  const { handFinish } = productContent

  return (
    <section className="container-site pt-[120px]" aria-labelledby="hand-finish-title">
      <div className="grid grid-cols-[660fr_636fr] items-start gap-16">
        <div className="relative aspect-[660/460] overflow-hidden rounded-card bg-placeholder">
          <Image
            src={handFinish.image.src}
            alt={handFinish.image.alt}
            fill
            sizes="(min-width: 1440px) 660px, 46vw"
            className="object-cover object-[50%_11%]"
          />
        </div>

        <div className="pt-[81px]">
          <p className="text-[13px] font-semibold text-ink-muted">{handFinish.eyebrow}</p>
          <h2 id="hand-finish-title" className="mt-[13px] font-heading text-[46px] leading-[56px] text-forest">
            {handFinish.title}{" "}
            <em className="font-accent text-[51px] font-normal">{handFinish.accent}</em>
          </h2>
          <p className="mt-[15px] text-[15.5px] leading-[25px] text-ink-muted">
            {handFinish.body.map((line, index) => (
              <span key={line}>
                {index > 0 && <br />}
                {line}
              </span>
            ))}
          </p>
          <Link
            href={handFinish.cta.href}
            className={buttonVariants({ variant: "outline", className: "mt-[17px] h-[50px] px-6" })}
          >
            <span className="whitespace-pre">{handFinish.cta.label}</span>
          </Link>
        </div>
      </div>
    </section>
  )
}
