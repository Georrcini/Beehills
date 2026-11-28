import { CheckIcon } from "lucide-react"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"

import { auth } from "@/auth"
import { RegisterForm } from "@/components/auth/register-form"
import { BrandMark } from "@/components/site/brand-mark"
import { ImagePlaceholder } from "@/components/ui/image-placeholder"
import { registerContent } from "@/lib/content/register"

/*
 * Create account (09 Create account.pdf, 1440 desktop): 700px cream form card
 * | 636px forest "With an account" panel, 24px apart, both full height.
 *
 * The session is read per request behind <Suspense>: a visitor who is already
 * signed in is redirected to the home page (approved Stage 8 decision) and
 * never sees the form. Registration itself: components/auth/register-form.tsx
 * → POST /api/register → verification email → /api/verify-email → /login.
 */
export const metadata: Metadata = {
  title: registerContent.metaTitle,
  robots: { index: false, follow: false },
}

export default function RegisterPage() {
  const { panel } = registerContent

  return (
    <div className="container-site grid grid-cols-[700fr_636fr] gap-6 pt-[25px] pb-[120px]">
      <section aria-labelledby="register-title" className="rounded-card bg-surface px-24 pt-20 pb-[79px]">
        <BrandMark tone="forest" size={52} alt="" />
        <Suspense fallback={<div aria-busy className="min-h-[860px]" />}>
          <RegisterPanel />
        </Suspense>
      </section>

      <aside aria-labelledby="register-benefits-title" className="rounded-card bg-forest px-16 pt-[62px] pb-16">
        <p className="text-eyebrow text-honey">{panel.eyebrow}</p>
        <h2 id="register-benefits-title" className="mt-[30px] font-heading text-[44px] leading-[1.1] text-on-forest">
          {panel.title}{" "}
          <em className="font-accent text-[48px] leading-none font-normal text-honey">{panel.accent}</em>
        </h2>
        <ul className="mt-[47px] flex flex-col gap-[39px]">
          {panel.benefits.map((benefit) => (
            <li key={benefit.title} className="flex gap-[14px]">
              <span aria-hidden className="grid size-[34px] shrink-0 place-items-center rounded-full bg-honey text-forest">
                <CheckIcon className="size-[14px]" strokeWidth={3} />
              </span>
              <div>
                <p className="text-[16px] leading-[19px] font-semibold text-on-forest">{benefit.title}</p>
                <p className="mt-[4px] text-[14px] leading-[17px] text-on-forest-subtle">{benefit.text}</p>
              </div>
            </li>
          ))}
        </ul>
        <ImagePlaceholder label={panel.photoLabel} className="relative mt-[39px] h-[300px] rounded-[20px] bg-[#cfc2a5]">
          <span
            aria-hidden
            data-slot="placeholder-tag"
            className="absolute top-[14px] left-[14px] rounded-full bg-cream/85 px-3 py-[7px] text-[11.5px] leading-none font-medium text-ink-muted"
          >
            {panel.photoTag}
          </span>
        </ImagePlaceholder>
      </aside>
    </div>
  )
}

async function RegisterPanel() {
  await connection() // per-request session read (Auth.js uses randomness)
  const session = await auth()
  if (session?.user) redirect("/")
  return <RegisterForm />
}
