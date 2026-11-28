import Link from "next/link"

import { productFormCopy as copy } from "@/lib/admin/products/sample-products"

/*
 * Unknown product ID inside the admin shell (same pattern as Stage 3A orders;
 * no design exists). Without it the storefront 404 would render in the admin.
 */
export default function ProductNotFound() {
  return (
    <div data-slot="admin-product-not-found" className="px-8 pt-7 pb-10">
      <p className="text-[13px] leading-5 text-ink-muted">
        <Link href="/admin/products" className="hover:text-ink">
          Products
        </Link>{" "}
        /
      </p>
      <h1 className="text-[34px] leading-[44px] font-bold tracking-[-0.04em] text-ink">{copy.notFound.title}</h1>
      <p className="mt-2 max-w-[560px] text-[14px] leading-[1.5] text-ink-muted">{copy.notFound.text}</p>
      <p className="mt-5">
        <Link href="/admin/products" className="text-[14px] font-bold text-forest underline underline-offset-[3px]">
          {copy.notFound.back}
        </Link>
      </p>
    </div>
  )
}
