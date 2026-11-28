"use server"

import { AuthError } from "next-auth"
import { refresh } from "next/cache"

import { signIn, signOut } from "@/auth"
import { loginSchema } from "@/schemas/auth.schema"

/*
 * Sign-in / sign-out for the /login page (Stage 6). These only call the
 * existing Auth.js exports from auth.ts — the credentials check (bcrypt,
 * verified email, ACTIVE status) and the JWT session are unchanged.
 *
 * The guest-cart merge is NOT done here: the session cookie set by signIn()
 * is only sent by the browser on the next request, so the login form calls
 * mergeGuestCart() (lib/cart/actions.ts) as a second request, where the user
 * id comes from the verified session.
 */
export type SignInResult = { ok: true } | { ok: false; code: "invalid" | "credentials" | "error" }

/**
 * Takes the form's FormData directly (not a plain object): the development
 * server logs Server Function arguments, and a plain object would print the
 * password there.
 */
export async function signInWithPassword(form: FormData): Promise<SignInResult> {
  if (!(form instanceof FormData)) return { ok: false, code: "invalid" }
  const parsed = loginSchema.safeParse({ email: form.get("email"), password: form.get("password") })
  if (!parsed.success) return { ok: false, code: "invalid" }

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirect: false,
    })
    return { ok: true }
  } catch (error) {
    if (error instanceof AuthError) {
      return { ok: false, code: error.type === "CredentialsSignin" ? "credentials" : "error" }
    }
    console.error("signInWithPassword failed:", error instanceof Error ? error.name : "unknown")
    return { ok: false, code: "error" }
  }
}

export async function signOutAction(): Promise<{ ok: boolean }> {
  try {
    await signOut({ redirect: false })
    refresh() // header (count, account) and the current page
    return { ok: true }
  } catch (error) {
    console.error("signOutAction failed:", error instanceof Error ? error.name : "unknown")
    return { ok: false }
  }
}
