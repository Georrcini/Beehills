"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useActionState } from "react"

import { ComingSoonTag } from "@/components/site/coming-soon-tag"
import { UnavailableButton } from "@/components/site/unavailable-button"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { signInWithPassword } from "@/lib/auth/actions"
import { mergeGuestCart } from "@/lib/cart/actions"
import { authContent } from "@/lib/content/auth"
import { cartContent } from "@/lib/content/cart"

/*
 * Login form (08 Login.pdf). Sign-in flow:
 *   1. signInWithPassword — Auth.js credentials sign-in; sets the session cookie.
 *   2. mergeGuestCart     — a SECOND request, so the new session cookie is sent
 *                           and verified on the server; merges this browser's
 *                           guest cart and clears the guest cookie.
 *   3. Navigate: to /cart with the merge notice when items were adjusted or
 *      are unavailable, otherwise to the page the visitor came from.
 * If the merge fails the sign-in still completes; the header recovery
 * (components/cart/guest-cart-merge.tsx) retries later.
 *
 * The form uses a React form action (function), so before hydration React
 * blocks a native submit — credentials can never end up in a GET URL.
 *
 * Not built (approved D1): keep me signed in, forgot password and one-time
 * email code — disabled and labelled "Coming soon". "Create an account" links
 * to /register (Stage 8).
 */
type LoginFormProps = { redirectTo: string }
type FormState = { error: string | null; email: string }

export function LoginForm({ redirectTo }: LoginFormProps) {
  const router = useRouter()
  const copy = authContent.signIn
  const note = authContent.comingSoon.toLowerCase()

  const [state, formAction, pending] = useActionState<FormState, FormData>(async (_previous, form) => {
    const email = String(form.get("email") ?? "")
    const result = await signInWithPassword(form)
    if (!result.ok) return { error: copy.errors[result.code], email }

    const merged = await mergeGuestCart().catch(() => ({ ok: false, notice: false }))
    router.replace(merged.notice ? cartContent.mergeNotice.href : redirectTo)
    router.refresh()
    return { error: null, email }
  }, { error: null, email: "" })
  const error = state.error

  return (
    <form action={formAction} noValidate aria-describedby={error ? "login-error" : undefined} className="mt-[26px] flex flex-col">
      <label htmlFor="login-email" className="text-[13.5px] leading-[15px] font-medium text-ink">
        {copy.email.label}
      </label>
      <Input
        id="login-email"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        placeholder={copy.email.placeholder}
        defaultValue={state.email}
        aria-invalid={error ? true : undefined}
        className="mt-[11px] text-[15px]"
      />

      <div className="mt-[22px] flex h-[15px] items-center justify-between gap-4">
        <label htmlFor="login-password" className="text-[13.5px] leading-[15px] font-medium text-ink">
          {copy.password.label}
        </label>
        <span
          title={`${copy.forgotPassword} — ${note}`}
          data-slot="forgot-password"
          className="flex cursor-not-allowed items-center gap-1.5 text-[13px] leading-[1.15] font-semibold text-forest/55"
        >
          <span aria-hidden>{copy.forgotPassword}</span>
          <span className="sr-only">{`${copy.forgotPassword} (${note})`}</span>
          <ComingSoonTag hidden />
        </span>
      </div>
      <Input
        id="login-password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        placeholder={copy.password.placeholder}
        aria-invalid={error ? true : undefined}
        className="mt-[11px] text-[15px]"
      />

      <div className="mt-[23px] flex h-[18px] items-center gap-2.5" title={`${copy.keepSignedIn} — ${note}`}>
        <Checkbox id="login-keep" disabled aria-label={`${copy.keepSignedIn} (${note})`} />
        <label htmlFor="login-keep" aria-hidden className="cursor-not-allowed text-[14px] leading-[1.15] text-ink/55">
          {copy.keepSignedIn}
        </label>
        <ComingSoonTag hidden className="text-ink-muted" />
      </div>

      {error && (
        <p id="login-error" role="alert" className="mt-[18px] text-[13.5px] font-medium text-destructive">
          {error}
        </p>
      )}

      <Button type="submit" disabled={pending} className="mt-[22px] h-[57px] w-full text-[15.5px]">
        {pending ? copy.submitting : copy.submit}
      </Button>

      <div className="mt-[23px] flex items-center gap-3 text-[12.5px] leading-none text-ink-muted">
        <span aria-hidden className="h-px flex-1 bg-hairline" />
        {copy.divider}
        <span aria-hidden className="h-px flex-1 bg-hairline" />
      </div>

      <UnavailableButton
        variant="outline"
        label={copy.emailCode}
        wrapperClassName="mt-[25px] flex w-full"
        className="h-[58px] w-full gap-2.5 text-[15px] disabled:border-hairline disabled:text-ink-placeholder"
      >
        {copy.emailCode}
        <ComingSoonTag hidden />
      </UnavailableButton>

      <p className="mt-[19px] flex h-[22px] items-center justify-center gap-1.5 text-[14.5px] text-ink-muted">
        {copy.newHere}
        <Link
          href={copy.createAccountHref}
          className="rounded-sm font-bold text-forest underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          {copy.createAccount}
        </Link>
      </p>
    </form>
  )
}
