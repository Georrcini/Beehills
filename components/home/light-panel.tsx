import Image from "next/image"
import Link from "next/link"
import { cn } from "cn"

import { buttonVariants } from "@/components/ui/button"
import { homeContent } from "@/lib/content/home"
import { illustrations } from "@/lib/content/images"

/*
 * "Light from the hills" forest panel (970px tall): title, hairline divider,
 * four numbered points, two CTAs, clouds (top right) and layered mountains
 * with flower stems along the bottom.
 */
export function LightPanel() {
  const { lightPanel } = homeContent

  return (
    <section className="container-site pt-16" aria-labelledby="light-title">
      <div className="relative h-[970px] overflow-hidden rounded-panel bg-forest px-[72px] pt-[88px] text-on-forest">
        <Image
          src={illustrations.cloudsHomePanel.src}
          alt=""
          width={illustrations.cloudsHomePanel.width}
          height={illustrations.cloudsHomePanel.height}
          className="absolute top-[49px] right-0"
        />
        <Image
          src={illustrations.hillsHomePanel.src}
          alt=""
          width={illustrations.hillsHomePanel.width}
          height={illustrations.hillsHomePanel.height}
          className="absolute bottom-0 left-0 w-full"
        />

        <h2 id="light-title" className="relative font-heading text-[120px] leading-[0.95]">
          {lightPanel.title}
          <br />
          <em className="font-accent font-normal text-honey">{lightPanel.accent}</em>
        </h2>

        <div className="relative mt-[56px] border-t border-on-forest/25 pt-7">
          <ol className="grid grid-cols-4 gap-8">
            {lightPanel.points.map((point) => (
              <li key={point.number}>
                <p className="text-[12.5px] font-semibold text-honey">{point.number}</p>
                <h3 className="mt-2 font-heading text-[21px] leading-tight">{point.title}</h3>
                <p className="mt-3 text-[14px] leading-[1.5] text-on-forest-subtle">{point.body}</p>
              </li>
            ))}
          </ol>

          <div className="mt-[31px] flex gap-3">
            <Link
              href={lightPanel.primaryCta.href}
              className={cn(buttonVariants({ variant: "secondary" }), "h-12 px-6")}
            >
              {lightPanel.primaryCta.label}
            </Link>
            <Link
              href={lightPanel.secondaryCta.href}
              className={cn(buttonVariants({ variant: "outline-inverse" }), "h-12 px-6")}
            >
              {lightPanel.secondaryCta.label}
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
