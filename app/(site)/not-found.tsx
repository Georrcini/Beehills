import { NotFoundPanel } from "@/components/site/not-found-panel"

/*
 * 404 for notFound() inside storefront routes (e.g. an unknown product slug).
 * The (site) layout already renders the announcement bar, header and Footer B,
 * so only the designed 404 panel is rendered here.
 */
export default function SiteNotFound() {
  return (
    <div className="pb-[120px]">
      <NotFoundPanel />
    </div>
  )
}
