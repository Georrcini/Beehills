import type { Metadata } from "next"
import { Suspense } from "react"

import { VerifyEmailForm, VerifyEmailLoading } from "@/components/auth/verify-email-form"
import { BrandMark } from "@/components/site/brand-mark"
import { verifyEmailContent } from "@/lib/content/verify-email"

/*
 * Email verification confirmation (Stage 10, step 5): /verify-email?token=…&email=…
 *
 * No design PDF exists. The page uses the cream sign-in / create-account card
 * (same width, padding, brand mark and heading style), centred in the site shell.
 * The link is checked with a read-only GET; the email is verified only when the
 * visitor presses "Verify Email" (components/auth/verify-email-form.tsx).
 *
 * The token is read in the browser only (useSearchParams behind Suspense), so
 * it never appears in the server-rendered HTML. `referrer: "no-referrer"` keeps
 * the token-carrying URL out of Referer headers when the visitor follows a link.
 */
export const metadata: Metadata = {
  title: verifyEmailContent.metaTitle,
  robots: { index: false, follow: false },
  referrer: "no-referrer",
}

export default function VerifyEmailPage() {
  return (
    <div className="container-site flex justify-center pt-[25px] pb-[120px]">
      <section aria-labelledby="verify-email-title" className="w-full max-w-[668px] rounded-card bg-surface px-24 pt-20 pb-[78px]">
        <BrandMark tone="forest" size={52} alt="" />
        <Suspense fallback={<VerifyEmailLoading />}>
          <VerifyEmailForm />
        </Suspense>
      </section>
    </div>
  )
}
