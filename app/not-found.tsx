import type { Metadata } from "next"

import { AnnouncementBar } from "@/components/site/announcement-bar"
import { NotFoundPanel } from "@/components/site/not-found-panel"
import { SiteFooter } from "@/components/site/site-footer"
import { SiteHeader } from "@/components/site/site-header"
import { notFoundContent } from "@/lib/content/not-found"

export const metadata: Metadata = {
  title: notFoundContent.metaTitle,
}

/*
 * Global 404 for unmatched URLs (13 404 — Page not found.pdf). It renders
 * inside the root layout — outside the (site) route group — so it includes
 * the same storefront shell itself: announcement bar, header and Footer
 * version B. notFound() inside storefront routes uses app/(site)/not-found.tsx
 * instead (no second shell). Next.js adds noindex and the 404 status.
 */
export default function NotFound() {
  return (
    <>
      <div id="top">
        <AnnouncementBar />
        <SiteHeader />
      </div>
      <main className="flex-1 pb-[120px]">
        <NotFoundPanel />
      </main>
      <SiteFooter />
    </>
  )
}
