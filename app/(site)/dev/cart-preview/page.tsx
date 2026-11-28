import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { CartView, CartViewFallback } from "@/components/cart/cart-view"
import { PreviewCartCount } from "@/components/site/cart-count-badge"
import { cartContent } from "@/lib/content/cart"

/*
 * DEVELOPMENT-ONLY design preview of the cart page, using the labelled
 * fixture in lib/dev/cart-preview.ts. In any non-development build this route
 * is a 404 and the fixture is never loaded (dynamic import inside the
 * development branch). Nothing is read from or written to a database, and the
 * row controls send no requests. Scenarios: ?scenario=design | empty |
 * stock-issues; add &merge=updated to preview the Stage 6 sign-in notice.
 */
export const metadata: Metadata = {
  title: "Cart design preview (development only)",
  robots: { index: false, follow: false },
}

type PreviewPageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default function CartPreviewPage({ searchParams }: PreviewPageProps) {
  if (process.env.NODE_ENV !== "development") notFound()

  return (
    <Suspense fallback={<CartViewFallback />}>
      <PreviewContent searchParams={searchParams} />
    </Suspense>
  )
}

async function PreviewContent({ searchParams }: PreviewPageProps) {
  const { buildCartPreview, cartPreviewScenarios } = await import("@/lib/dev/cart-preview")
  const params = await searchParams
  const requested = params.scenario
  const { mergeNotice } = cartContent
  const scenario = cartPreviewScenarios.find((entry) => entry === requested) ?? "design"
  const preview = buildCartPreview(scenario)

  return (
    <>
      {/* Header badge = this scenario's available units, like the heading. */}
      <PreviewCartCount count={preview.cart.itemCount} />
      {/* Fixed so it never shifts the layout being compared with the PDF. */}
      <p
        role="note"
        className="pointer-events-none fixed right-4 bottom-4 z-40 rounded-full bg-destructive px-3 py-1.5 text-[12px] font-semibold text-white"
      >
        Development design preview — sample data, not a real cart ({scenario})
      </p>
      <CartView
        {...preview}
        preview
        notice={params[mergeNotice.param] === mergeNotice.value ? mergeNotice.text : undefined}
      />
    </>
  )
}
