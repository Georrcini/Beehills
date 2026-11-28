import type { ReactNode } from "react"

/*
 * Admin two-column frame (Admin — Dashboard.pdf): a 248px sidebar with a
 * hairline divider, and the main content area beside it.
 *
 * The sidebar stays in view while the page scrolls (sticky, full viewport
 * height) and scrolls on its own if the window is shorter than its content;
 * the profile card sits at its bottom, as in the PDF. Desktop only: no mobile
 * admin design has been supplied.
 *
 * Server component — the approved Stage 1 sidebar has no client interaction
 * beyond the navigation's active state (see admin-nav.tsx); the collapse
 * button is disabled until a collapsed design exists.
 */
export function AdminSidebarShell({ sidebar, children }: { sidebar: ReactNode; children: ReactNode }) {
  return (
    <div data-slot="admin-shell" className="flex min-h-svh flex-1 bg-cream text-ink">
      <aside
        aria-label="Admin sidebar"
        className="sticky top-0 h-svh w-[248px] shrink-0 overflow-y-auto border-r border-hairline/50 bg-cream"
      >
        {sidebar}
      </aside>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  )
}
