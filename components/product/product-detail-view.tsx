import { Breadcrumb } from "@/components/site/breadcrumb"
import { SizeGuideChart, SizeGuideTable } from "@/components/shop/size-guide"
import { DeliveryInfo } from "@/components/product/delivery-info"
import { HandFinishStory } from "@/components/product/hand-finish-story"
import { IngredientsPanel } from "@/components/product/ingredients-panel"
import { ProductAccordion } from "@/components/product/product-accordion"
import { ProductGallery } from "@/components/product/product-gallery"
import { ProductReviews } from "@/components/product/product-reviews"
import { ProductSelectionProvider } from "@/components/product/product-selection"
import { ProductSummary } from "@/components/product/product-summary"
import { PurchasePanel } from "@/components/product/purchase-panel"
import { RelatedProducts } from "@/components/product/related-products"
import { SizeGuideDialog } from "@/components/product/size-guide-dialog"
import { WhatsInsideCard } from "@/components/product/whats-inside-card"
import type { ProductCardProps } from "@/components/shop/product-card"
import { productContent } from "@/lib/content/product"
import { shopContent } from "@/lib/content/shop"
import { cartConfig } from "@/lib/cart/config"
import type {
  ProductDetailData,
  ReviewData,
  ReviewSummary,
  VariantAvailability,
} from "@/lib/data/product-detail"

/*
 * Product detail layout (section order follows the Product PDF). Rendered by
 * /shop/[slug] with database data and by the development-only design preview
 * with fixture data, so both always share the same markup.
 */
export type ProductDetailViewProps = {
  product: ProductDetailData
  availability: VariantAvailability
  reviews: ReviewData[]
  reviewSummary: ReviewSummary
  related: (ProductCardProps & { id: string })[]
  preview?: boolean
}

export function ProductDetailView({
  product,
  availability,
  reviews,
  reviewSummary,
  related,
  preview = false,
}: ProductDetailViewProps) {
  const isCandle = product.kind === "candle"
  const firstAvailable =
    product.variants.find((variant) => Math.min(cartConfig.maxLineQuantity, availability[variant.id] ?? 0) >= 1) ??
    product.variants[0]
  const { sizeGuide } = shopContent

  return (
    <div className="pb-[120px]">
      <Breadcrumb
        items={[{ label: "Home", href: "/" }, productContent.breadcrumbShop, { label: product.name }]}
      />

      <ProductSelectionProvider initialVariantId={firstAvailable.id}>
        <div className="container-site mt-[23px] grid grid-cols-[720fr_576fr] items-start gap-16">
          <ProductGallery images={product.images} productName={product.name} />

          <div>
            <ProductSummary
              name={product.name}
              description={product.description}
              kind={product.kind}
              variants={product.variants}
              reviewSummary={reviewSummary}
            />
            <PurchasePanel
              variants={product.variants}
              availability={availability}
              kind={product.kind}
              productName={product.name}
              preview={preview}
              sizeGuide={
                isCandle ? (
                  <SizeGuideDialog
                    label={productContent.variants.sizeGuideLink}
                    title={`${sizeGuide.title} ${sizeGuide.accent}`}
                    description={sizeGuide.description.join(" ")}
                  >
                    <div className="grid grid-cols-[1fr_1.2fr] items-end gap-10">
                      <SizeGuideTable />
                      <SizeGuideChart />
                    </div>
                  </SizeGuideDialog>
                ) : null
              }
            />
            <DeliveryInfo kind={product.kind} />
            {isCandle && <WhatsInsideCard />}
            <ProductAccordion kind={product.kind} />
          </div>
        </div>
      </ProductSelectionProvider>

      {isCandle && <IngredientsPanel />}
      {isCandle && <HandFinishStory />}
      <ProductReviews reviews={reviews} summary={reviewSummary} />
      <RelatedProducts items={related} />
    </div>
  )
}

/* Suspense fallback with the top section's footprint. */
export function ProductDetailFallback() {
  return (
    <div aria-busy className="animate-pulse pb-[120px]">
      <div className="container-site pt-6">
        <div className="h-4 w-48 rounded bg-placeholder-2" />
      </div>
      <div className="container-site mt-7 grid grid-cols-[720fr_576fr] gap-16">
        <div className="aspect-[720/800] rounded-card bg-placeholder-2" />
        <div className="flex flex-col gap-4">
          <div className="h-[33px] w-64 rounded-full bg-placeholder-2" />
          <div className="h-16 w-3/4 rounded bg-placeholder-2" />
          <div className="h-24 rounded bg-placeholder-2" />
        </div>
      </div>
      <span className="sr-only">Loading product…</span>
    </div>
  )
}
