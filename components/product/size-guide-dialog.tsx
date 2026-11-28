"use client"

import { Dialog } from "@base-ui/react/dialog"
import { XIcon } from "lucide-react"

/*
 * "Size guide" link → modal with the Shop page's own size table and to-scale
 * chart (passed in as server-rendered children, so the measurements have a
 * single source: shopContent.sizeGuide).
 */
export function SizeGuideDialog({
  label,
  title,
  description,
  children,
}: {
  label: string
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <Dialog.Root>
      <Dialog.Trigger className="text-[13.5px] font-semibold text-forest underline underline-offset-[3px] outline-none hover:text-forest-700 focus-visible:ring-3 focus-visible:ring-ring/40">
        {label}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-ink/45 transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-48px)] w-[min(1100px,calc(100vw-48px))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-panel bg-cream p-10 outline-none transition-[opacity,scale] data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
          <div className="flex items-start justify-between gap-6">
            <div>
              <Dialog.Title className="font-heading text-[36px] leading-[1.1] text-forest">{title}</Dialog.Title>
              <Dialog.Description className="mt-2 text-[15px] text-ink-muted">{description}</Dialog.Description>
            </div>
            <Dialog.Close
              aria-label="Close size guide"
              className="flex size-10 shrink-0 items-center justify-center rounded-full border border-hairline text-ink outline-none hover:bg-ink/5 focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              <XIcon className="size-4" />
            </Dialog.Close>
          </div>
          <div className="mt-8">{children}</div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
