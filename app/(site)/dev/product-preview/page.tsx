import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { ProductDetailFallback, ProductDetailView } from "@/components/product/product-detail-view"

/*
 * DEVELOPMENT-ONLY design preview of the product detail page, using the
 * labelled fixture in lib/dev/product-preview.ts. In any non-development build
 * this route is a 404 and the fixture is never loaded (dynamic import inside
 * the development branch). Scenarios: ?scenario=design | stock-issues |
 * no-images | non-candle.
 */
export const metadata: Metadata = {
  title: "Product design preview (development only)",
  robots: { index: false, follow: false },
}

type PreviewPageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default function ProductPreviewPage({ searchParams }: PreviewPageProps) {
  if (process.env.NODE_ENV !== "development") notFound()

  return (
    <Suspense fallback={<ProductDetailFallback />}>
      <PreviewContent searchParams={searchParams} />
    </Suspense>
  )
}

async function PreviewContent({ searchParams }: PreviewPageProps) {
  const { buildProductPreview, previewScenarios } = await import("@/lib/dev/product-preview")
  const requested = (await searchParams).scenario
  const scenario = previewScenarios.find((entry) => entry === requested) ?? "design"

  return (
    <>
      {/* Fixed so it never shifts the layout being compared with the PDF. */}
      <p
        role="note"
        className="pointer-events-none fixed right-4 bottom-4 z-40 rounded-full bg-destructive px-3 py-1.5 text-[12px] font-semibold text-white"
      >
        Development design preview — sample data, not a real product ({scenario})
      </p>
      <ProductDetailView {...buildProductPreview(scenario)} />
    </>
  )
}
