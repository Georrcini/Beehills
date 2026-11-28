import type { Metadata } from "next"

import { AdminSidebar } from "@/components/admin/admin-sidebar"
import { AdminSidebarShell } from "@/components/admin/admin-sidebar-shell"

/*
 * Admin panel shell (Admin Stage 1). Lives outside the (site) route group, so
 * the storefront announcement bar, header and footer are not rendered here;
 * fonts and colours come from the root layout and the global design tokens.
 *
 * `noindex` only keeps search engines out. It is NOT access control: admin
 * authentication/authorization is not implemented in this stage.
 */
export const metadata: Metadata = {
  title: {
    default: "Admin",
    template: "%s · BeeHills Admin",
  },
  robots: {
    index: false,
    follow: false,
    googleBot: { index: false, follow: false },
  },
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <AdminSidebarShell sidebar={<AdminSidebar />}>{children}</AdminSidebarShell>
}
