import Image from "next/image"
import Link from "next/link"
import { cn } from "cn"

import { buttonVariants } from "@/components/ui/button"
import { notFoundContent } from "@/lib/content/not-found"

/*
 * The 404 panel (13 404 — Page not found.pdf): "404", title, text, three
 * buttons and the layered hills along the bottom. Used by the root
 * app/not-found.tsx (unmatched URLs, with its own storefront shell) and by
 * app/(site)/not-found.tsx (notFound() inside storefront routes, e.g. an
 * unknown product — the (site) layout already provides the shell).
 */
export function NotFoundPanel() {
  const { code, title, accent, text, actions, hills } = notFoundContent

  return (
    <section aria-labelledby="not-found-title" className="container-site pt-[25px]">
      <div className="relative flex h-[760px] flex-col items-center overflow-hidden rounded-card bg-surface pt-[55px] text-center">
        <p aria-hidden className="font-heading text-[240px] leading-[220px] text-forest">
          {code.before}
          <span className="text-honey">{code.middle}</span>
          {code.after}
        </p>
        <h1 id="not-found-title" className="mt-[7px] font-heading text-[44px] leading-[1.15] text-forest">
          <span className="sr-only">404 — </span>
          {title} <em className="font-accent text-[1.1em] leading-none font-normal">{accent}</em>
        </h1>
        <p className="mt-[32px] max-w-[460px] text-[16px] leading-[25px] text-ink-muted">{text}</p>
        <div className="mt-[20px] flex gap-3">
          <Link href={actions.home.href} className={cn(buttonVariants(), "h-[47px] px-6 text-[14px]")}>
            {actions.home.label}
          </Link>
          <Link href={actions.shop.href} className={cn(buttonVariants({ variant: "secondary" }), "h-[47px] px-6 text-[14px] whitespace-pre")}>
            {actions.shop.label}
          </Link>
          <Link href={actions.help.href} className={cn(buttonVariants({ variant: "outline" }), "h-[51px] px-[25px] text-[14px]")}>
            {actions.help.label}
          </Link>
        </div>
        <Image src={hills.src} alt="" width={hills.width} height={hills.height} className="absolute bottom-0 left-0 w-full" />
      </div>
    </section>
  )
}
