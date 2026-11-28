import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { SampleDataTag } from "@/components/admin/orders/order-status"
import { ProductForm, ProductFormActions } from "@/components/admin/products/product-form"
import { getProductDetail, productDetails } from "@/lib/admin/products/sample-products"

/*
 * Edit product (Admin — Add edit product.pdf), Admin Stage 3B. SAMPLE data;
 * only "Pillar candle 2.5 × 6 in" has full edit data in the design.
 *
 * Cache Components (as Stage 3A orders): `dynamicParams` is unavailable, so the
 * sample product is listed in generateStaticParams and any other ID calls
 * notFound() → ./not-found.tsx inside the admin shell.
 */
export function generateStaticParams() {
  return productDetails.map((product) => ({ productId: product.id }))
}

export async function generateMetadata({ params }: PageProps<"/admin/products/[productId]">): Promise<Metadata> {
  const product = getProductDetail((await params).productId)
  return { title: product ? `Edit ${product.name}` : "Product not found" }
}

export default async function AdminEditProductPage({ params }: PageProps<"/admin/products/[productId]">) {
  const product = getProductDetail((await params).productId)
  if (!product) notFound()

  return (
    <div data-slot="admin-product-edit" className="px-8 pt-7 pb-10">
      <header className="flex items-center justify-between gap-6">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[13px] leading-5 text-ink-muted">
            <Link href="/admin/products" className="hover:text-ink">
              Products
            </Link>
            <span aria-hidden>/</span>
            <span>Edit ·</span>
            <SampleDataTag />
          </p>
          <h1 className="text-[34px] leading-[44px] font-bold tracking-[-0.04em] text-ink">{product.name}</h1>
        </div>
        <ProductFormActions mode="edit" name={product.name} />
      </header>
      <ProductForm product={product} mode="edit" />
    </div>
  )
}
