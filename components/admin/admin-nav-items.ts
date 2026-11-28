import {
  BoxIcon,
  ChartNoAxesColumnIcon,
  FileTextIcon,
  GiftIcon,
  HandbagIcon,
  InboxIcon,
  LayoutGridIcon,
  MegaphoneIcon,
  SettingsIcon,
  Undo2Icon,
  UsersRoundIcon,
  type LucideIcon,
} from "lucide-react"

/*
 * Admin sidebar navigation (Admin component — Sidebar.pdf), Admin Stage 1.
 *
 * Labels, grouping and order are exactly as in the PDF. Only Dashboard has a
 * page in Stage 1; every other item keeps its designed look but is disabled
 * and marked "Coming soon" (approved: the tag sits on the group heading, and
 * on the Reports row, which has no heading). `href` is the route each module
 * will use once its own stage is approved — disabled items never link to it.
 *
 * Badge values are the PDF's static reference values, NOT live data. They are
 * not fetched from anywhere and must be replaced by real data in each module's
 * own stage.
 */

export type AdminNavBadge =
  /** Honey pill (Orders in the PDF). */
  | { tone: "honey"; value: string }
  /** Light neutral pill (Returns & refunds, Gifting & bookings, Inbox). */
  | { tone: "neutral"; value: string }
  /** Plain grey count, no pill (Customers). */
  | { tone: "plain"; value: string }
  /** Red stock alert pill (Products "2 out"). */
  | { tone: "alert"; value: string }

export type AdminNavItem = {
  label: string
  href: string
  icon: LucideIcon
  enabled: boolean
  badge?: AdminNavBadge
}

export type AdminNavGroup = {
  /** Visible group heading; the first group has none in the PDF. */
  heading?: string
  items: AdminNavItem[]
}

export const adminNavGroups: AdminNavGroup[] = [
  {
    items: [
      { label: "Dashboard", href: "/admin", icon: LayoutGridIcon, enabled: true },
      { label: "Reports", href: "/admin/reports", icon: ChartNoAxesColumnIcon, enabled: false },
    ],
  },
  {
    heading: "Sales",
    items: [
      // Admin Stage 3A: Orders is live (list + sample detail).
      { label: "Orders", href: "/admin/orders", icon: HandbagIcon, enabled: true, badge: { tone: "honey", value: "12" } },
      { label: "Returns & refunds", href: "/admin/returns", icon: Undo2Icon, enabled: false, badge: { tone: "neutral", value: "3" } },
      { label: "Customers", href: "/admin/customers", icon: UsersRoundIcon, enabled: false, badge: { tone: "plain", value: "612" } },
    ],
  },
  {
    heading: "Catalogue",
    items: [
      // Admin Stage 3B: Products is live (list, add, sample edit).
      { label: "Products", href: "/admin/products", icon: BoxIcon, enabled: true, badge: { tone: "alert", value: "2 out" } },
      { label: "Gifting & bookings", href: "/admin/gifting", icon: GiftIcon, enabled: false, badge: { tone: "neutral", value: "4" } },
    ],
  },
  {
    heading: "Engage",
    items: [
      { label: "Inbox", href: "/admin/inbox", icon: InboxIcon, enabled: false, badge: { tone: "neutral", value: "5" } },
      { label: "Marketing", href: "/admin/marketing", icon: MegaphoneIcon, enabled: false },
    ],
  },
  {
    heading: "Workspace",
    items: [
      { label: "Website content", href: "/admin/website-content", icon: FileTextIcon, enabled: false },
      { label: "Settings", href: "/admin/settings", icon: SettingsIcon, enabled: false },
    ],
  },
]
