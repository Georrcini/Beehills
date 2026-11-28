import type { Metadata } from "next"
import Link from "next/link"

import { SampleDataTag } from "@/components/admin/orders/order-status"
import { ProductForm, ProductFormActions } from "@/components/admin/products/product-form"
import { emptyProduct, productFormCopy as copy } from "@/lib/admin/products/sample-products"

export const metadata: Metadata = {
  title: "New product",
}

/*
 * Add product (Admin Stage 3B). No design exists for this page; approved: the
 * edit form (Admin — Add edit product.pdf), empty, without its edit-only parts.
 * Nothing can be saved — Save is disabled and no product is created.
 */
export default function AdminNewProductPage() {
  return (
    <div data-slot="admin-product-new" className="px-8 pt-7 pb-10">
      <header className="flex items-center justify-between gap-6">
        <div>
          <p className="flex items-center gap-1.5 text-[13px] leading-5 text-ink-muted">
            <Link href="/admin/products" className="hover:text-ink">
              Products
            </Link>
            <span aria-hidden>/</span>
            <span>New ·</span>
            <SampleDataTag />
          </p>
          <h1 className="text-[34px] leading-[44px] font-bold tracking-[-0.04em] text-ink">{copy.newTitle}</h1>
        </div>
        <ProductFormActions mode="new" name={copy.newTitle} />
      </header>
      <ProductForm product={emptyProduct} mode="new" />
    </div>
  )
}
