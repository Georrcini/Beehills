import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { ProductDetailFallback, ProductDetailView } from "@/components/product/product-detail-view"
import {
  getProductBySlug,
  getProductReviews,
  getRelatedProducts,
  getVariantAvailability,
} from "@/lib/data/product-detail"
import { formatPrice } from "@/lib/format"

type ProductPageProps = { params: Promise<{ slug: string }> }

/*
 * Product detail. The slug is runtime data (no generateStaticParams while the
 * catalogue is empty — Cache Components requires at least one param), so the
 * product region renders behind <Suspense>; the queries themselves are cached.
 * Missing, draft or archived products, or products without an active variant,
 * fall through to the standard not-found page.
 */
export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params
  const product = await getProductBySlug(slug)
  if (!product) return {}
  return {
    title: product.name,
    description: product.description?.slice(0, 160) ?? undefined,
  }
}

export default function ProductPage({ params }: ProductPageProps) {
  return (
    <Suspense fallback={<ProductDetailFallback />}>
      <ProductContent params={params} />
    </Suspense>
  )
}

async function ProductContent({ params }: ProductPageProps) {
  const { slug } = await params
  const product = await getProductBySlug(slug)
  if (!product) notFound()

  const [availability, { reviews, summary }, related] = await Promise.all([
    getVariantAvailability(product.variants.map((variant) => variant.id)),
    getProductReviews(product.id),
    getRelatedProducts(product.id, product.categorySlugs),
  ])

  return (
    <ProductDetailView
      product={product}
      availability={availability}
      reviews={reviews}
      reviewSummary={summary}
      related={related.map((item) => ({
        id: item.id,
        name: item.name,
        href: item.href,
        image: item.image,
        priceLabel: formatPrice(item.fromPrice),
      }))}
    />
  )
}
