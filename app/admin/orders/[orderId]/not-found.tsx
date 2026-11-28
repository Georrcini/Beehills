import Link from "next/link"

import { orderDetailCopy as copy } from "@/lib/admin/orders/sample-orders"

/*
 * Unknown order ID inside the admin shell (approved; no design exists).
 * Without this file the storefront 404 — header and footer included — would
 * render inside the admin layout. Kept minimal, in the admin header style.
 */
export default function OrderNotFound() {
  return (
    <div data-slot="admin-order-not-found" className="px-8 pt-7 pb-10">
      <p className="text-[14px] leading-5 text-ink-muted">
        <Link href="/admin/orders" className="hover:text-ink">
          {copy.breadcrumb}
        </Link>{" "}
        /
      </p>
      <h1 className="text-[38px] leading-[44px] font-bold tracking-[-0.04em] text-ink">{copy.notFound.title}</h1>
      <p className="mt-2 max-w-[560px] text-[15px] leading-[1.5] text-ink-muted">{copy.notFound.text}</p>
      <p className="mt-5">
        <Link href="/admin/orders" className="text-[15px] font-bold text-forest underline underline-offset-[3px]">
          {copy.notFound.back}
        </Link>
      </p>
    </div>
  )
}
