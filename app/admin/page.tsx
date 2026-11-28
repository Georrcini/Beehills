import type { Metadata } from "next"

import { BestSellers } from "@/components/admin/dashboard/best-sellers"
import { DashboardHeader } from "@/components/admin/dashboard/dashboard-header"
import { KpiCards } from "@/components/admin/dashboard/kpi-cards"
import { OrderPipeline } from "@/components/admin/dashboard/order-pipeline"
import { PriorityBanner } from "@/components/admin/dashboard/priority-banner"
import { RevenueChart } from "@/components/admin/dashboard/revenue-chart"
import { TodaysDispatch } from "@/components/admin/dashboard/todays-dispatch"

// Absolute: a layout's title template doesn't apply to a page in the same segment.
export const metadata: Metadata = {
  title: { absolute: "Dashboard · BeeHills Admin" },
}

/*
 * Admin dashboard (Admin — Dashboard.pdf), Admin Stage 2. Presentation only:
 * every figure is the PDF's sample data (components/admin/dashboard/sample-data.ts),
 * labelled "Sample data" on the page, with no API, database or auth behind it.
 *
 * Changes from the PDF under the final launch business rules (approved):
 * no Waitlists card, no Cash on delivery card, no "How customers paid" split,
 * no COD sample orders; Today's dispatch therefore spans the full width.
 */
export default function AdminDashboardPage() {
  return (
    <div data-slot="admin-dashboard" className="flex flex-col gap-5 px-8 pt-7 pb-10">
      <DashboardHeader />
      <div className="mt-0.5 flex flex-col gap-5">
        <PriorityBanner />
        <KpiCards />
        <OrderPipeline />
        <TodaysDispatch />
        <div className="grid grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)] items-stretch gap-5">
          <RevenueChart />
          <BestSellers />
        </div>
      </div>
    </div>
  )
}
