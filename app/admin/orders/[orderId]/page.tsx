import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { GiftNoteCard } from "@/components/admin/orders/gift-note-card"
import { OrderActivity } from "@/components/admin/orders/order-activity"
import { OrderDetailHeader } from "@/components/admin/orders/order-detail-header"
import { OrderItems } from "@/components/admin/orders/order-items"
import { OrderProgress } from "@/components/admin/orders/order-progress"
import { OrderSideCards } from "@/components/admin/orders/order-side-cards"
import { ShipmentCard } from "@/components/admin/orders/shipment-card"
import { getOrderDetail, orderDetails } from "@/lib/admin/orders/sample-orders"

/*
 * Admin Order detail (Admin — Order detail.pdf), Admin Stage 3A. Presentation
 * only, SAMPLE data. Only #BH-1083 has detail data in the designs.
 *
 * Cache Components: `dynamicParams` is not available, so the sample order is
 * listed in generateStaticParams (prerendered) and any other ID calls
 * notFound() → ./not-found.tsx inside the admin shell.
 */
export function generateStaticParams() {
  return orderDetails.map((order) => ({ orderId: order.slug }))
}

export async function generateMetadata({ params }: PageProps<"/admin/orders/[orderId]">): Promise<Metadata> {
  const order = getOrderDetail((await params).orderId)
  return { title: order ? `Order ${order.number}` : "Order not found" }
}

export default async function AdminOrderDetailPage({ params }: PageProps<"/admin/orders/[orderId]">) {
  const order = getOrderDetail((await params).orderId)
  if (!order) notFound()

  return (
    <div data-slot="admin-order-detail" className="px-8 pt-7 pb-10">
      <OrderDetailHeader order={order} />
      <OrderProgress order={order} />
      <div className="mt-5 grid grid-cols-[minmax(0,1fr)_300px] items-start gap-5">
        <div className="flex min-w-0 flex-col gap-5">
          <OrderItems order={order} />
          <GiftNoteCard order={order} />
          <ShipmentCard order={order} />
          <OrderActivity order={order} />
        </div>
        <OrderSideCards order={order} />
      </div>
    </div>
  )
}
