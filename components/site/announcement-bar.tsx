import { siteContent } from "@/lib/content/site-content"

/* Forest strip above the header (35px). Copy lives in lib/content/site-content.ts. */
export function AnnouncementBar() {
  return (
    <div className="bg-forest text-on-forest">
      <p className="container-site flex h-[35px] items-center justify-center text-[13px] font-medium whitespace-pre">
        {siteContent.announcement}
      </p>
    </div>
  )
}
