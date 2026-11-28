import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { connection } from "next/server"
import { Suspense } from "react"

import { auth } from "@/auth"
import { LoginForm } from "@/components/auth/login-form"
import { SignOutButton } from "@/components/auth/sign-out-button"
import { VerificationNotice, verificationResult } from "@/components/auth/verification-notice"
import { BrandMark } from "@/components/site/brand-mark"
import { buttonVariants } from "@/components/ui/button"
import { safeRedirectPath } from "@/lib/auth/safe-redirect"
import { authContent } from "@/lib/content/auth"

/*
 * Sign in (08 Login.pdf, 1440 desktop): 668px photo card with the forest
 * "Own your atmosphere." panel | 668px cream sign-in card.
 *
 * The session is read per request behind <Suspense>: a signed-in visitor sees
 * who they are signed in as and a Sign out button instead of the form.
 * `?callbackUrl=` (same-site paths only) is where to return after signing in.
 * `?verified=success|invalid|error` (Stage 8) shows the result of the email
 * verification link as a readable notice.
 */
export const metadata: Metadata = {
  title: authContent.metaTitle,
  robots: { index: false, follow: false },
}

type LoginPageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default function LoginPage({ searchParams }: LoginPageProps) {
  const { photo, panel } = authContent

  return (
    <div className="container-site grid grid-cols-2 items-start gap-6 pt-[25px] pb-[120px]">
      <div className="relative h-[780px] overflow-hidden rounded-card bg-[#cfc2a5]">
        <Image src={photo.src} alt={photo.alt} fill priority sizes="668px" className="object-cover" />
        <div className="absolute right-7 bottom-6 left-6 h-[133px] rounded-[20px] bg-forest px-7 pt-[27px]">
          <p className="font-heading text-[34px] leading-none text-on-forest">
            {panel.title}{" "}
            <em className="font-accent text-[37px] leading-none font-normal text-honey">{panel.accent}</em>
          </p>
          <p className="mt-[22px] text-[14px] leading-[1.2] text-on-forest-subtle">{panel.text}</p>
        </div>
      </div>

      <section aria-labelledby="login-title" className="rounded-card bg-surface px-24 pt-20 pb-[78px]">
        <BrandMark tone="forest" size={52} alt="" />
        <Suspense fallback={<div aria-busy className="min-h-[598px]" />}>
          <LoginPanel searchParams={searchParams} />
        </Suspense>
      </section>
    </div>
  )
}

async function LoginPanel({ searchParams }: LoginPageProps) {
  await connection() // per-request session read (Auth.js uses randomness)
  const session = await auth()
  const params = await searchParams
  const copy = session?.user ? authContent.signedIn : authContent.signIn
  const verified = verificationResult(params[authContent.verification.param])

  return (
    <>
      <h1 id="login-title" className="mt-[21px] font-heading text-[48px] leading-[1.15] text-forest">
        {copy.title} <em className="font-accent text-[53px] leading-none font-normal">{copy.accent}</em>
      </h1>
      {verified && <VerificationNotice result={verified} className="mt-[21px]" />}
      {session?.user ? (
        <SignedIn email={session.user.email ?? ""} />
      ) : (
        <>
          <p className="mt-[21px] text-[15px] leading-[1.2] text-ink-muted">{authContent.signIn.intro}</p>
          <LoginForm redirectTo={safeRedirectPath(params.callbackUrl)} />
        </>
      )}
    </>
  )
}

function SignedIn({ email }: { email: string }) {
  const copy = authContent.signedIn
  return (
    <div data-slot="signed-in">
      <p className="mt-[21px] text-[15px] leading-[1.2] text-ink-muted">{copy.as(email)}</p>
      <div className="mt-[34px] flex flex-col gap-4">
        <Link href="/shop" className={buttonVariants({ className: "h-[57px] w-full text-[15.5px]" })}>
          {copy.continue}
        </Link>
        <Link href="/cart" className={buttonVariants({ variant: "outline", className: "h-[57px] w-full text-[15.5px]" })}>
          {copy.viewCart}
        </Link>
        <SignOutButton />
      </div>
    </div>
  )
}
