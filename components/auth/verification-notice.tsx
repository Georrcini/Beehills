import { CircleAlertIcon, CircleCheckIcon } from "lucide-react"
import { cn } from "cn"

import { authContent } from "@/lib/content/auth"

type VerificationResult = Exclude<keyof typeof authContent.verification, "param">

/** Reads `?verified=` — only the three known values; anything else shows nothing. */
export function verificationResult(value: unknown): VerificationResult | null {
  return value === "success" || value === "invalid" || value === "error" ? value : null
}

/*
 * Readable result of the email verification link, shown on the sign-in page
 * (Stage 8). Same look as the cart's merge notice: hairline box, icon, text.
 */
export function VerificationNotice({ result, className }: { result: VerificationResult; className?: string }) {
  const { tone, text } = authContent.verification[result]
  const Icon = tone === "success" ? CircleCheckIcon : CircleAlertIcon
  return (
    <p
      role={tone === "success" ? "status" : "alert"}
      data-slot="verification-notice"
      data-result={result}
      className={cn(
        "flex items-start gap-3 rounded-inner border border-hairline bg-white px-5 py-3.5 text-[14px] leading-[1.4] text-ink",
        className
      )}
    >
      <Icon
        aria-hidden
        className={cn("mt-px size-[18px] shrink-0", tone === "success" ? "text-forest" : "text-destructive")}
        strokeWidth={2}
      />
      {text}
    </p>
  )
}
