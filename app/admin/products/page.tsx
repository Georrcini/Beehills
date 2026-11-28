import type { Metadata } from "next"
import Link from "next/link"

import { SampleDataTag } from "@/components/admin/orders/order-status"
import { ProductsBoard } from "@/components/admin/products/products-board"
import { productsPage } from "@/lib/admin/products/sample-products"

export const metadata: Metadata = {
  title: "Products",
}

/*
 * Admin Products & availability (Admin — Products & availability.pdf), Admin
 * Stage 3B. Presentation only: SAMPLE data (lib/admin/products/sample-products.ts);
 * availability switches work in the browser only. No API, database or auth.
 */
export default function AdminProductsPage() {
  return (
    <div data-slot="admin-products" className="px-8 pt-7 pb-10">
      <header className="flex items-center justify-between gap-6">
        <div>
          <p className="flex items-center gap-2.5 text-[13px] leading-5 text-ink-muted">
            {productsPage.breadcrumb}
            <SampleDataTag />
          </p>
          <h1 className="text-[34px] leading-[44px] font-bold tracking-[-0.04em] text-ink">{productsPage.title}</h1>
        </div>
        <Link
          href="/admin/products/new"
          className="inline-flex h-[45px] items-center rounded-full bg-forest px-6 text-[14px] font-bold text-surface outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
        >
          {productsPage.addProduct}
        </Link>
      </header>

      <ProductsBoard />
    </div>
  )
}
