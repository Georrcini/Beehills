/**
 * Create account page copy (09 Create account.pdf), Stage 8.
 *
 * Approved Stage 8 decisions:
 * - First and last name are joined into the single `name` the registration
 *   API accepts (no separate database fields).
 * - "Confirm password" is an approved addition to the PDF (same field style,
 *   placed after Password); it is checked in the browser only.
 * - Mobile number is optional, Indian (+91) and stored in the existing
 *   `users.phone` column.
 * - The marketing checkbox is unchecked, disabled and labelled "Coming soon"
 *   (nothing can store consent yet — no fake consent is submitted).
 * - Terms and Privacy policy pages do not exist yet: shown with the "Coming
 *   soon" treatment, no invented legal text.
 * - "Check your email" success state; no automatic sign-in.
 * - The "Photo: candle and gift tubes" designer caption is not rendered; the
 *   slot is a labelled placeholder until the photo exists.
 * - Messages not in the PDF (errors, success) are plain and approved in scope.
 */
import { siteContent } from "@/lib/content/site-content"

export const registerContent = {
  metaTitle: "Create account",
  comingSoon: siteContent.comingSoon,

  title: "Join the",
  accent: "hive",
  // Stage 8 review: the PDF subtitle promised order tracking, saved addresses
  // and faster checkout (not built); replaced with the approved wording.
  intro: "Create your account with your email address and password. We'll verify your email before your first sign-in.",

  fields: {
    firstName: { label: "First name" },
    lastName: { label: "Last name" },
    email: { label: "Email", placeholder: "you@example.com" },
    phone: { label: "Mobile number (for delivery updates)", placeholder: "+91", optional: "optional" },
    password: { label: "Password", placeholder: "At least 8 characters" },
    confirmPassword: { label: "Confirm password", placeholder: "Re-enter your password" },
  },

  marketing: "Email me about new batches and launches. No noise.",

  submit: "Create account",
  submitting: "Creating account…",

  legal: {
    before: "By creating an account you agree to our ",
    terms: "Terms",
    and: " and ",
    privacy: "Privacy policy",
    after: ".",
  },

  haveAccount: "Already have an account?",
  signIn: { label: "Sign in", href: "/login" },

  errors: {
    invalid: "Please check the highlighted fields.",
    duplicate: "We couldn't create an account with these details. If you already have an account, please sign in.",
    error: "We couldn't create your account just now. Please try again.",
  },

  success: {
    title: "Check your",
    accent: "email",
    sentTo: (email: string) => `We've sent a verification link to ${email}.`,
    detail: "Please verify your email address before signing in. The link expires in 24 hours.",
    action: { label: "Go to sign in", href: "/login" },
    // Stage 10, step 6: resend the verification email (POST /api/resend-verification).
    // The endpoint answers the same way for every address, so the confirmation
    // never says the email was sent or delivered — only that the request was received.
    resend: {
      prompt: "Didn't get the email?",
      label: "Resend verification email",
      sending: "Sending…",
      sendingStatus: "Sending a new verification email…",
      sent: "Request received. If this address still needs verifying, a new verification link will be sent. Any earlier link will stop working. Please check your inbox and spam folder.",
      error: "We couldn't send your request just now. Please try again.",
    },
  },

  panel: {
    eyebrow: "WITH AN ACCOUNT",
    title: "Your candles,",
    accent: "your way.",
    // Stage 8 review: the PDF's four claims (order tracking, saved addresses,
    // faster checkout, new-batch emails) describe features that are not built,
    // so they are replaced by statements that are true of the current account:
    // guest-cart merge on sign-in (Stage 6), email verification before the
    // first sign-in, bcrypt-hashed passwords, and the optional mobile number.
    benefits: [
      { title: "Your cart comes with you", text: "Items added before you sign in move to your account." },
      { title: "Email confirmed first", text: "We verify your address before your first sign-in." },
      { title: "Password kept private", text: "Stored securely, never as plain text." },
      { title: "Your details, your choice", text: "Adding a mobile number is optional." },
    ],
    photoLabel: "Photo coming soon: candles and gift tubes",
    // Visible, subtle tag on the empty photo slot (Stage 8 review).
    photoTag: "Photo coming soon",
  },
} as const
