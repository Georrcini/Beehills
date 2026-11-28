import { cn } from "cn"

import { siteContent } from "@/lib/content/site-content"

/* Accepted payment methods: footer (on forest) and cart order summary (on cream). */
type PaymentBadgesProps = {
  tone?: "on-forest" | "on-cream"
  className?: string
}

export function PaymentBadges({ tone = "on-forest", className }: PaymentBadgesProps) {
  return (
    <ul className={cn("flex gap-1.5", className)} aria-label="Accepted payment methods">
      {siteContent.paymentMethods.map((method) => (
        <li
          key={method}
          className={cn(
            "rounded-badge border px-[9px] py-[3px] text-[12px] leading-[18px] font-bold",
            tone === "on-forest"
              ? "border-on-forest/30 text-on-forest"
              : "border-hairline text-ink"
          )}
        >
          {method}
        </li>
      ))}
    </ul>
  )
}
