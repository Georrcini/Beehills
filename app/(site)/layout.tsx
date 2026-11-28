import { AnnouncementBar } from "@/components/site/announcement-bar"
import { SiteFooter } from "@/components/site/site-footer"
import { SiteHeader } from "@/components/site/site-header"

/* Shared storefront shell: announcement bar, header, page content, footer (version B). */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <div id="top">
        <AnnouncementBar />
        <SiteHeader />
      </div>
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </>
  )
}
