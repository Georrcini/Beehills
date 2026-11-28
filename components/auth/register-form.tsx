"use client"

import { CircleAlertIcon, CircleCheckIcon, LoaderCircleIcon } from "lucide-react"
import Link from "next/link"
import { useActionState, useCallback, useEffect, useRef, useState } from "react"
import { cn } from "cn"

import { ComingSoonTag } from "@/components/site/coming-soon-tag"
import { Button, buttonVariants } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { registerContent } from "@/lib/content/register"
import {
  validateRegisterForm,
  type RegisterFormErrors,
  type RegisterFormField,
} from "@/schemas/register-form.schema"

/*
 * Create account form (09 Create account.pdf), Stage 8.
 *
 * 1. Checked in the browser (registerFormSchema): names, email, optional
 *    Indian mobile, password ≥ 8 and matching confirmation.
 * 2. Sent as a JSON POST to the existing /api/register (first + last name
 *    joined into `name`; the confirmation is never sent). The server
 *    re-validates, hashes the password and emails the verification link.
 * 3. 201 → "Check your email" (no automatic sign-in). 400 → per-field
 *    messages. 409 → one neutral message. Anything else → "try again".
 *
 * A React form action (function) is used, so before hydration React blocks a
 * native submit — the password can never end up in a URL. Nothing is logged.
 * While a request is in flight the button is disabled and further submits are
 * ignored; after success, queued submits are ignored too.
 */
type Values = Record<"firstName" | "lastName" | "email" | "phone", string>
type State =
  | { status: "editing"; errors: RegisterFormErrors; message: string | null; values: Values; attempt: number }
  | { status: "success"; email: string }

const FIELD_ORDER: RegisterFormField[] = ["firstName", "lastName", "email", "phone", "password", "confirmPassword"]
const EMPTY: Values = { firstName: "", lastName: "", email: "", phone: "" }
// Server field names (registerSchema) → form fields.
const SERVER_FIELDS: Record<string, RegisterFormField> = {
  name: "firstName",
  email: "email",
  phone: "phone",
  password: "password",
}

export function RegisterForm() {
  const copy = registerContent
  const inFlight = useRef(false)
  const formRef = useRef<HTMLFormElement>(null)
  const successTitleRef = useRef<HTMLHeadingElement>(null)

  const [state, formAction, pending] = useActionState<State, FormData>(
    async (previous, form) => {
      if (previous.status === "success" || inFlight.current) return previous
      const read = (field: RegisterFormField) => String(form.get(field) ?? "")
      const values = Object.fromEntries(FIELD_ORDER.map((field) => [field, read(field)])) as Record<
        RegisterFormField,
        string
      >
      const kept: Values = {
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        phone: values.phone,
      }
      const attempt = previous.attempt + 1
      const failed = (message: string, errors: RegisterFormErrors = {}): State => ({
        status: "editing",
        errors,
        message,
        values: kept,
        attempt,
      })

      const checked = validateRegisterForm(values)
      if (!checked.ok) return failed(copy.errors.invalid, checked.errors)

      inFlight.current = true
      try {
        const response = await fetch("/api/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(checked.payload),
        })
        if (response.status === 201) return { status: "success", email: checked.payload.email }
        if (response.status === 409) return failed(copy.errors.duplicate)
        if (response.status === 400) {
          const body: unknown = await response.json().catch(() => null)
          return failed(copy.errors.invalid, serverFieldErrors(body))
        }
        return failed(copy.errors.error)
      } catch {
        return failed(copy.errors.error)
      } finally {
        inFlight.current = false
      }
    },
    { status: "editing", errors: {}, message: null, values: EMPTY, attempt: 0 }
  )

  // With Cache Components, Next.js keeps a page the visitor navigates away
  // from in the DOM (hidden by React <Activity>), including typed values.
  // Clear both password fields when the form is hidden; names and email stay
  // as a draft.
  const attachForm = useCallback((form: HTMLFormElement | null) => {
    formRef.current = form
    return () => {
      for (const name of ["password", "confirmPassword"]) {
        const input = form?.elements.namedItem(name)
        if (input instanceof HTMLInputElement) input.value = ""
      }
    }
  }, [])

  // After a failed attempt, move focus to the first field that needs fixing.
  const attempt = state.status === "editing" ? state.attempt : -1
  useEffect(() => {
    if (state.status === "success") {
      successTitleRef.current?.focus()
      return
    }
    if (attempt <= 0) return
    const first = FIELD_ORDER.find((field) => state.errors[field])
    const target = first ? formRef.current?.elements.namedItem(first) : null
    if (target instanceof HTMLElement) target.focus()
  }, [attempt, state])

  if (state.status === "success") {
    return (
      <div data-slot="register-success">
        <h1
          id="register-title"
          ref={successTitleRef}
          tabIndex={-1}
          className="mt-[21px] font-heading text-[48px] leading-[1.15] text-forest outline-none"
        >
          {copy.success.title}{" "}
          <em className="font-accent text-[53px] leading-none font-normal">{copy.success.accent}</em>
        </h1>
        <div role="status" className="mt-[21px] flex flex-col gap-3 text-[15px] leading-[1.45] text-ink-muted">
          <p className="text-ink">{copy.success.sentTo(state.email)}</p>
          <p>{copy.success.detail}</p>
        </div>
        <Link
          href={copy.success.action.href}
          className={buttonVariants({ className: "mt-[34px] h-[57px] w-full text-[15.5px]" })}
        >
          {copy.success.action.label}
        </Link>
        <ResendVerification email={state.email} />
      </div>
    )
  }

  const { errors, message, values } = state
  const describedBy = (field: RegisterFormField, hint?: string) =>
    [errors[field] ? `register-${field}-error` : null, hint].filter(Boolean).join(" ") || undefined
  const note = copy.comingSoon.toLowerCase()

  return (
    <>
      <h1 id="register-title" className="mt-[21px] font-heading text-[48px] leading-[1.15] text-forest">
        {copy.title} <em className="font-accent text-[53px] leading-none font-normal">{copy.accent}</em>
      </h1>
      <p className="mt-[21px] text-[15px] leading-[1.2] text-ink-muted">{copy.intro}</p>

      <form
        ref={attachForm}
        action={formAction}
        noValidate
        aria-describedby={message ? "register-message" : undefined}
        className="mt-[26px] flex flex-col"
      >
        <div className="grid grid-cols-2 gap-x-[14px]">
          <Field field="firstName" label={copy.fields.firstName.label} error={errors.firstName}>
            <Input
              id="register-firstName"
              name="firstName"
              autoComplete="given-name"
              required
              maxLength={49}
              defaultValue={values.firstName}
              aria-invalid={errors.firstName ? true : undefined}
              aria-describedby={describedBy("firstName")}
              className="mt-[11px] text-[15px]"
            />
          </Field>
          <Field field="lastName" label={copy.fields.lastName.label} error={errors.lastName}>
            <Input
              id="register-lastName"
              name="lastName"
              autoComplete="family-name"
              required
              maxLength={49}
              defaultValue={values.lastName}
              aria-invalid={errors.lastName ? true : undefined}
              aria-describedby={describedBy("lastName")}
              className="mt-[11px] text-[15px]"
            />
          </Field>
        </div>

        <Field field="email" label={copy.fields.email.label} error={errors.email} className="mt-[22px]">
          <Input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            maxLength={254}
            placeholder={copy.fields.email.placeholder}
            defaultValue={values.email}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={describedBy("email")}
            className="mt-[11px] text-[15px]"
          />
        </Field>

        <Field
          field="phone"
          label={copy.fields.phone.label}
          srHint={` (${copy.fields.phone.optional})`}
          error={errors.phone}
          className="mt-[22px]"
        >
          <Input
            id="register-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            maxLength={20}
            placeholder={copy.fields.phone.placeholder}
            defaultValue={values.phone}
            aria-invalid={errors.phone ? true : undefined}
            aria-describedby={describedBy("phone")}
            className="mt-[11px] text-[15px]"
          />
        </Field>

        <Field field="password" label={copy.fields.password.label} error={errors.password} className="mt-[22px]">
          <Input
            id="register-password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            maxLength={128}
            placeholder={copy.fields.password.placeholder}
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={describedBy("password")}
            className="mt-[11px] text-[15px]"
          />
        </Field>

        <Field
          field="confirmPassword"
          label={copy.fields.confirmPassword.label}
          error={errors.confirmPassword}
          className="mt-[22px]"
        >
          <Input
            id="register-confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            maxLength={128}
            placeholder={copy.fields.confirmPassword.placeholder}
            aria-invalid={errors.confirmPassword ? true : undefined}
            aria-describedby={describedBy("confirmPassword")}
            className="mt-[11px] text-[15px]"
          />
        </Field>

        {/* Marketing consent cannot be stored yet: unchecked, disabled, "Coming soon". */}
        <div className="mt-[21px] flex min-h-[18px] items-center gap-2.5" title={`${copy.marketing} — ${note}`}>
          <Checkbox id="register-marketing" disabled aria-label={`${copy.marketing} (${note})`} />
          <label
            htmlFor="register-marketing"
            aria-hidden
            className="cursor-not-allowed text-[14px] leading-[1.15] text-ink/55"
          >
            {copy.marketing}
          </label>
          <ComingSoonTag hidden className="text-ink-muted" />
        </div>

        {message && (
          <p id="register-message" role="alert" className="mt-[18px] text-[13.5px] font-medium text-destructive">
            {message}
          </p>
        )}

        <Button
          type="submit"
          disabled={pending}
          aria-busy={pending || undefined}
          className="mt-[24px] h-[57px] w-full text-[15.5px]"
        >
          {pending ? copy.submitting : copy.submit}
        </Button>

        <p className="mt-[18px] text-[12.5px] leading-[1.25] text-ink-muted" data-slot="register-legal">
          {copy.legal.before}
          <UnavailablePolicy label={copy.legal.terms} note={note} />
          {copy.legal.and}
          <UnavailablePolicy label={copy.legal.privacy} note={note} />
          {copy.legal.after}
          <ComingSoonTag hidden className="ml-2 align-[1px] text-ink-muted" />
        </p>

        <p className="mt-[22px] flex h-[22px] items-center justify-center gap-1.5 text-[14.5px] text-ink-muted">
          {copy.haveAccount}
          <Link
            href={copy.signIn.href}
            className="rounded-sm font-bold text-forest underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
          >
            {copy.signIn.label}
          </Link>
        </p>
      </form>
    </>
  )
}

/** Label above a control, with an inline error below it. */
function Field({
  field,
  label,
  srHint,
  error,
  className,
  children,
}: {
  field: RegisterFormField
  label: string
  srHint?: string
  error?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn("flex flex-col", className)}>
      <label htmlFor={`register-${field}`} className="text-[13.5px] leading-[15px] font-medium text-ink">
        {label}
        {srHint && <span className="sr-only">{srHint}</span>}
      </label>
      {children}
      {error && (
        <p id={`register-${field}-error`} className="mt-[7px] text-[12.5px] leading-[1.3] font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

/** Policy page that does not exist yet — muted, not a link, "coming soon" for assistive tech. */
function UnavailablePolicy({ label, note }: { label: string; note: string }) {
  return (
    <span title={`${label} — ${note}`} className="cursor-not-allowed text-ink-muted/70 underline decoration-dotted underline-offset-2">
      {label}
      <span className="sr-only"> ({note})</span>
    </span>
  )
}

/** First message per field from the API's 400 response ({ errors: { field: string[] } }). */
function serverFieldErrors(body: unknown): RegisterFormErrors {
  const errors: RegisterFormErrors = {}
  const raw = (body as { errors?: Record<string, unknown> } | null)?.errors
  if (!raw || typeof raw !== "object") return errors
  for (const [serverField, messages] of Object.entries(raw)) {
    const field = SERVER_FIELDS[serverField]
    const first = Array.isArray(messages) ? messages.find((m) => typeof m === "string") : undefined
    if (field && first && !errors[field]) errors[field] = first
  }
  return errors
}

/*
 * Stage 10, step 6 — "Resend verification email" on the success screen.
 * POST /api/resend-verification { email } with the address just registered.
 * The endpoint gives the same 200 answer for every address (it never reveals
 * whether an account exists or is verified), so the confirmation only says the
 * request was received. 400/500, any other status and network failures show
 * one neutral error; the button can be used again. Only on click — never on
 * load — and one request at a time (no cooldown: none is defined).
 */
type ResendStatus = "idle" | "sending" | "sent" | "error"

function ResendVerification({ email }: { email: string }) {
  const copy = registerContent.success.resend
  const [status, setStatus] = useState<ResendStatus>("idle")
  const inFlight = useRef(false)
  const sending = status === "sending"

  async function resend() {
    if (inFlight.current) return
    inFlight.current = true
    setStatus("sending")
    let next: ResendStatus = "error"
    try {
      const response = await fetch("/api/resend-verification", {
        method: "POST",
        cache: "no-store",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      })
      const body: unknown = await response.json().catch(() => null)
      const generic = typeof body === "object" && body !== null && (body as Record<string, unknown>).success === true
      next = response.status === 200 && generic ? "sent" : "error"
    } catch {
      next = "error"
    } finally {
      inFlight.current = false
      setStatus(next)
    }
  }

  return (
    <div data-slot="register-resend" className="mt-[26px] border-t border-hairline pt-[22px]">
      <p className="text-[14.5px] leading-[1.3] text-ink-muted">{copy.prompt}</p>
      <Button
        type="button"
        variant="outline"
        onClick={resend}
        disabled={sending}
        focusableWhenDisabled
        className="mt-[14px] h-[57px] w-full gap-2.5 text-[15.5px]"
      >
        {sending && <LoaderCircleIcon aria-hidden className="size-[18px] animate-spin motion-reduce:animate-none" />}
        {sending ? copy.sending : copy.label}
      </Button>
      {/* Always present, so screen readers announce the change of text. */}
      <div role="status" className="text-[14px] leading-[1.45]">
        {sending && <span className="sr-only">{copy.sendingStatus}</span>}
        {status === "sent" && (
          <p data-slot="register-resend-sent" className="mt-[16px] flex items-start gap-3 rounded-inner border border-hairline bg-white px-5 py-3.5 text-ink">
            <CircleCheckIcon aria-hidden className="mt-px size-[18px] shrink-0 text-forest" strokeWidth={2} />
            {copy.sent}
          </p>
        )}
      </div>
      {status === "error" && (
        <p
          role="alert"
          data-slot="register-resend-error"
          className="mt-[16px] flex items-start gap-3 rounded-inner border border-hairline bg-white px-5 py-3.5 text-[14px] leading-[1.45] text-ink"
        >
          <CircleAlertIcon aria-hidden className="mt-px size-[18px] shrink-0 text-destructive" strokeWidth={2} />
          {copy.error}
        </p>
      )}
    </div>
  )
}
