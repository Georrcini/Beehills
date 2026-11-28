/**
 * Email verification confirmation page copy (Stage 10, step 5).
 *
 * Opening the link only checks it (GET /api/verify-email). The email is
 * verified only when the visitor presses "Verify Email" (POST). No design PDF
 * exists for this page; it reuses the sign-in / create-account card style.
 * Headings and button labels are the approved Stage 10 wording.
 */
export const verifyEmailContent = {
  metaTitle: "Verify your email",

  loading: {
    text: "Checking your verification link...",
  },

  valid: {
    title: "Verify your",
    accent: "email",
    text: "Your verification link is valid. Confirm below to verify the email address for your BeeHills account.",
    submit: "Verify Email",
    submitting: "Verifying…",
  },

  verified: {
    title: "Email",
    accent: "verified!",
    text: "Your account email has been verified. You can now sign in.",
    action: { label: "Sign In", href: "/login" },
  },

  alreadyVerified: {
    title: "Already",
    accent: "verified",
    text: "This email address has already been verified. You can sign in to your account.",
    action: { label: "Sign In", href: "/login" },
  },

  invalid: {
    title: "Link not",
    accent: "valid",
    text: "This verification link can't be used. It may have expired or already been used.",
    action: { label: "Create an account", href: "/register" },
  },

  error: {
    title: "Something went",
    accent: "wrong",
    text: "We couldn't complete this just now. Please try again.",
    retry: "Try again",
  },
} as const
