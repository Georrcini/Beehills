import type { Metadata } from "next"
import { Suspense } from "react"

import { Breadcrumb } from "@/components/site/breadcrumb"
import { PageTitle } from "@/components/site/page-title"
import { TrustBand } from "@/components/sections/trust-band"
import { ShopBanner } from "@/components/shop/shop-banner"
import { ShopCatalogue, ShopCatalogueFallback } from "@/components/shop/shop-catalogue"
import { SizeGuide } from "@/components/shop/size-guide"
import { shopContent } from "@/lib/content/shop"
import type { ShopSearchParams } from "@/lib/shop-filters"

export const metadata: Metadata = {
  title: "Shop all candles",
  description: shopContent.title.description,
}

/*
 * Shop — section order follows the Shop PDF. Everything except the
 * URL-driven catalogue (filters, sort, grid) is part of the static shell.
 */
export default function ShopPage({ searchParams }: { searchParams: Promise<ShopSearchParams> }) {
  const { breadcrumb, title } = shopContent

  return (
    <div className="pb-[120px]">
      <Breadcrumb items={breadcrumb} />
      <PageTitle
        className="mt-[19px]"
        eyebrow={title.eyebrow}
        title={title.title}
        accent={title.accent}
        description={title.description}
        size={84}
      />
      <ShopBanner />

      <section className="container-site" aria-label="Products">
        <Suspense fallback={<ShopCatalogueFallback />}>
          <ShopCatalogue searchParams={searchParams} />
        </Suspense>
      </section>

      <SizeGuide />

      <div className="container-site mt-10">
        <TrustBand items={shopContent.promiseBand} size="lg" />
      </div>
    </div>
  )
}
