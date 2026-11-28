"use client"

import { CircleAlertIcon, CircleCheckIcon, InfoIcon, LoaderCircleIcon } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useEffect, useMemo, useRef, useState, type ReactNode, type Ref } from "react"

import { Button, buttonVariants } from "@/components/ui/button"
import { verifyEmailContent as copy } from "@/lib/content/verify-email"

/*
 * Email verification confirmation (Stage 10, step 5).
 *
 * 1. Read `token` and `email` from the URL (malformed → invalid, no request).
 * 2. GET /api/verify-email?token=…&email=… — read-only check of the link.
 *    A valid link is NOT a verified email.
 * 3. Only when the visitor presses "Verify Email": POST /api/verify-email
 *    { token, email }, which consumes the token and verifies the address.
 *
 * Privacy: the token and email are never rendered, logged, stored or put into
 * another URL; requests are sent with `referrerPolicy: "no-referrer"` so the
 * page URL (which carries the token) isn't repeated in a Referer header.
 * The GET runs once per link, including across remounts (see `lastLink`);
 * "Try again" is the only way to repeat it.
 */

type Status = "loading" | "valid" | "verified" | "already-verified" | "invalid" | "error"

type LinkInput = { token: string; email: string }

/** Mirrors the API's own input rules; anything else is an invalid link. */
function readLinkInput(params: URLSearchParams): LinkInput | null {
  const token = params.get("token")
  const email = params.get("email")?.trim()
  if (!token || !/^[a-f0-9]{64}$/i.test(token)) return null
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null
  return { token, email }
}

async function readCode(response: Response): Promise<string | null> {
  const body: unknown = await response.json().catch(() => null)
  if (typeof body !== "object" || body === null) return null
  const code = (body as Record<string, unknown>).code
  return typeof code === "string" ? code : null
}

async function readValid(response: Response): Promise<boolean> {
  const body: unknown = await response.json().catch(() => null)
  return typeof body === "object" && body !== null && (body as Record<string, unknown>).valid === true
}

/** GET — read-only link check. Never treated as verification. */
async function checkLink({ token, email }: LinkInput): Promise<Status> {
  try {
    const query = new URLSearchParams({ token, email })
    const response = await fetch(`/api/verify-email?${query}`, {
      method: "GET",
      cache: "no-store",
      credentials: "same-origin",
      referrerPolicy: "no-referrer",
    })
    if (response.status === 200) return (await readValid(response)) ? "valid" : "error"
    if (response.status === 409) return (await readCode(response)) === "ALREADY_VERIFIED" ? "already-verified" : "error"
    if (response.status === 400 || response.status === 404) return "invalid"
    return "error"
  } catch {
    return "error"
  }
}

/** POST — the explicit verification action. */
async function verifyLink({ token, email }: LinkInput): Promise<Status> {
  try {
    const response = await fetch("/api/verify-email", {
      method: "POST",
      cache: "no-store",
      credentials: "same-origin",
      referrerPolicy: "no-referrer",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, email }),
    })
    switch (await readCode(response)) {
      case "EMAIL_VERIFIED":
        return response.ok ? "verified" : "error"
      case "ALREADY_VERIFIED":
        return "already-verified"
      case "INVALID_OR_EXPIRED_TOKEN":
      case "INVALID_REQUEST":
        return "invalid"
      default:
        // VERIFICATION_FAILED, an unknown code or no JSON body.
        return "error"
    }
  } catch {
    return "error"
  }
}

export function VerifyEmailForm() {
  const params = useSearchParams()
  const input = useMemo(() => readLinkInput(params), [params])

  // Missing or malformed parameters: invalid link, no request is sent.
  if (!input) return <VerifyEmailResult status="invalid" />

  // A different link remounts the flow with fresh state (the key is never rendered).
  return <VerifyEmailFlow key={`${input.token}\n${input.email}`} input={input} />
}

/*
 * The latest link's result, kept in browser memory only (never storage or a
 * URL) so that remounting the page — React's dev double-mount, or coming back
 * with the browser's Back button — reuses the result or the GET already in
 * flight instead of sending another one. Only the most recent link is kept.
 * Written only from effects and event handlers, so never on the server.
 */
let lastLink: { key: string; status: Status | null; check: Promise<Status> | null } | null = null

const linkKey = (input: LinkInput) => `${input.token}\n${input.email}`
const knownStatus = (input: LinkInput) => (lastLink?.key === linkKey(input) ? lastLink.status : null)

function rememberStatus(input: LinkInput, status: Status) {
  lastLink = { key: linkKey(input), status, check: null }
}

/** One GET per link at a time; a second caller joins the request in flight. */
function checkOnce(input: LinkInput): Promise<Status> {
  const key = linkKey(input)
  if (lastLink?.key === key && lastLink.check) return lastLink.check
  const check = checkLink(input).then((status) => {
    if (lastLink?.key === key) rememberStatus(input, status)
    return status
  })
  lastLink = { key, status: null, check }
  return check
}

function VerifyEmailFlow({ input }: { input: LinkInput }) {
  const [status, setStatus] = useState<Status>(() => knownStatus(input) ?? "loading")
  const [pending, setPending] = useState(false)
  const inFlight = useRef(false)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const settled = useRef(false)

  // Check the link once; a remount reuses the known result or the GET in flight.
  useEffect(() => {
    if (knownStatus(input)) return
    let active = true
    void checkOnce(input).then((result) => {
      if (active) setStatus(result)
    })
    return () => {
      active = false
    }
  }, [input])

  // After a visitor action, move focus to the new heading (not on first load).
  useEffect(() => {
    if (status === "loading") return
    if (settled.current) headingRef.current?.focus()
    settled.current = true
  }, [status])

  async function onVerify() {
    if (inFlight.current) return
    inFlight.current = true
    setPending(true)
    const result = await verifyLink(input)
    rememberStatus(input, result)
    inFlight.current = false
    setPending(false)
    setStatus(result)
  }

  async function onRetry() {
    if (inFlight.current) return
    inFlight.current = true
    setStatus("loading")
    if (lastLink?.key === linkKey(input)) lastLink = null // a fresh GET, not the cached result
    const result = await checkOnce(input)
    inFlight.current = false
    setStatus(result)
  }

  return (
    <VerifyEmailResult status={status} pending={pending} headingRef={headingRef} onVerify={onVerify} onRetry={onRetry} />
  )
}

type ResultProps = {
  status: Status
  pending?: boolean
  headingRef?: Ref<HTMLHeadingElement>
  onVerify?: () => void
  onRetry?: () => void
}

function VerifyEmailResult({ status, pending = false, headingRef, onVerify, onRetry }: ResultProps) {
  if (status === "loading") return <VerifyEmailLoading />

  if (status === "valid") {
    return (
      <div data-slot="verify-email" data-state="valid">
        <Heading ref={headingRef} title={copy.valid.title} accent={copy.valid.accent} />
        <p className="mt-[21px] text-[15px] leading-[1.45] text-ink-muted">{copy.valid.text}</p>
        <Button
          type="button"
          onClick={onVerify}
          disabled={pending}
          aria-disabled={pending || undefined}
          className="mt-[34px] h-[57px] w-full text-[15.5px]"
        >
          {pending ? copy.valid.submitting : copy.valid.submit}
        </Button>
        {pending && (
          <p role="status" className="sr-only">
            {copy.valid.submitting}
          </p>
        )}
      </div>
    )
  }

  if (status === "verified" || status === "already-verified") {
    const content = status === "verified" ? copy.verified : copy.alreadyVerified
    const Icon = status === "verified" ? CircleCheckIcon : InfoIcon
    return (
      <div data-slot="verify-email" data-state={status}>
        <ResultIcon tone="success">
          <Icon aria-hidden className="size-[22px]" strokeWidth={2.25} />
        </ResultIcon>
        <Heading ref={headingRef} title={content.title} accent={content.accent} />
        <p role="status" className="mt-[21px] text-[15px] leading-[1.45] text-ink-muted">
          {content.text}
        </p>
        <Link href={content.action.href} className={buttonVariants({ className: "mt-[34px] h-[57px] w-full text-[15.5px]" })}>
          {content.action.label}
        </Link>
      </div>
    )
  }

  if (status === "invalid") {
    return (
      <div data-slot="verify-email" data-state="invalid">
        <ResultIcon tone="error">
          <CircleAlertIcon aria-hidden className="size-[22px]" strokeWidth={2.25} />
        </ResultIcon>
        <Heading ref={headingRef} title={copy.invalid.title} accent={copy.invalid.accent} />
        <p role="alert" className="mt-[21px] text-[15px] leading-[1.45] text-ink-muted">
          {copy.invalid.text}
        </p>
        <Link
          href={copy.invalid.action.href}
          className={buttonVariants({ variant: "outline", className: "mt-[34px] h-[57px] w-full text-[15.5px]" })}
        >
          {copy.invalid.action.label}
        </Link>
      </div>
    )
  }

  return (
    <div data-slot="verify-email" data-state="error">
      <ResultIcon tone="error">
        <CircleAlertIcon aria-hidden className="size-[22px]" strokeWidth={2.25} />
      </ResultIcon>
      <Heading ref={headingRef} title={copy.error.title} accent={copy.error.accent} />
      <p role="alert" className="mt-[21px] text-[15px] leading-[1.45] text-ink-muted">
        {copy.error.text}
      </p>
      <Button
        type="button"
        onClick={onRetry}
        disabled={pending}
        aria-disabled={pending || undefined}
        className="mt-[34px] h-[57px] w-full text-[15.5px]"
      >
        {copy.error.retry}
      </Button>
    </div>
  )
}

/** Also the server-rendered Suspense fallback, so the first paint matches. */
export function VerifyEmailLoading() {
  return (
    <div data-slot="verify-email" data-state="loading">
      <p role="status" className="mt-[34px] flex items-center gap-3 text-[15px] leading-[1.45] text-ink-muted">
        <LoaderCircleIcon aria-hidden className="size-5 shrink-0 animate-spin text-forest motion-reduce:animate-none" />
        {copy.loading.text}
      </p>
    </div>
  )
}

function Heading({ ref, title, accent }: { ref?: Ref<HTMLHeadingElement>; title: string; accent: string }) {
  return (
    <h1
      id="verify-email-title"
      ref={ref}
      tabIndex={-1}
      className="mt-[21px] font-heading text-[48px] leading-[1.15] text-forest outline-none"
    >
      {title} <em className="font-accent text-[53px] leading-none font-normal">{accent}</em>
    </h1>
  )
}

function ResultIcon({ tone, children }: { tone: "success" | "error"; children: ReactNode }) {
  return (
    <span
      aria-hidden
      className={
        tone === "success"
          ? "mt-[28px] grid size-[46px] place-items-center rounded-full bg-honey text-forest"
          : "mt-[28px] grid size-[46px] place-items-center rounded-full bg-destructive/10 text-destructive"
      }
    >
      {children}
    </span>
  )
}
