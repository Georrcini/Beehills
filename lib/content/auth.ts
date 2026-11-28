/**
 * Sign-in page copy, taken from the Login PDF reference (08 Login.pdf).
 *
 * Built in Stage 6: email + password sign-in and sign-out (existing Auth.js
 * exports). Shown as designed but disabled and labelled "Coming soon"
 * (approved D1): "Keep me signed in", "Forgot password?" and the one-time
 * email code. Stage 8: "Create an account" links to /register, and the email
 * verification link lands here with a readable notice (`verification`).
 */
import { images } from "@/lib/content/images"
import { siteContent } from "@/lib/content/site-content"

export const authContent = {
  metaTitle: "Sign in",
  comingSoon: siteContent.comingSoon,

  photo: images.products.giftTubeCreamRibbon,
  panel: {
    title: "Own your",
    accent: "atmosphere.",
    text: "Track orders, save addresses and get first word of every new batch.",
  },

  signIn: {
    title: "Welcome",
    accent: "back",
    intro: "Sign in to your Beehills account.",
    email: { label: "Email", placeholder: "you@example.com" },
    password: { label: "Password", placeholder: "••••••••" },
    forgotPassword: "Forgot password?",
    keepSignedIn: "Keep me signed in",
    submit: "Sign in",
    submitting: "Signing in…",
    divider: "or",
    emailCode: "Sign in with a one-time email code",
    newHere: "New to Beehills?",
    createAccount: "Create an account",
    createAccountHref: "/register",
    errors: {
      // One message for every sign-in failure, so it never reveals whether an
      // email is registered or verified.
      credentials: "That email and password don't match an account. Please try again.",
      invalid: "Enter your email address and password.",
      error: "We couldn't sign you in just now. Please try again.",
    },
  },

  /**
   * Result of the email verification link (/api/verify-email redirects to
   * /login?verified=…). Plain-language messages only — no technical detail.
   */
  verification: {
    param: "verified",
    success: { tone: "success", text: "Your email address is verified. You can now sign in." },
    invalid: {
      tone: "error",
      text: "This verification link is invalid, has expired or has already been used. If your email is already verified, please sign in.",
    },
    error: { tone: "error", text: "We couldn't verify your email just now. Please try the link again later." },
  },

  signedIn: {
    title: "You're",
    accent: "signed in",
    as: (email: string) => `Signed in as ${email}.`,
    continue: "Continue shopping",
    viewCart: "View cart",
    signOut: "Sign out",
    signingOut: "Signing out…",
  },
} as const
