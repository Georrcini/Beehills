/**
 * Where to go after signing in. Only same-site relative paths are accepted
 * (no other origin, no protocol-relative "//", no backslash tricks, no loop
 * back to /login); anything else falls back to the home page.
 */
export function safeRedirectPath(value: unknown, fallback = "/"): string {
  if (typeof value !== "string" || value.length === 0 || value.length > 512) return fallback
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback
  if (/[\u0000-\u001f\u007f]/.test(value)) return fallback

  const url = new URL(value, "http://same-origin.invalid")
  if (url.origin !== "http://same-origin.invalid") return fallback
  if (url.pathname === "/login" || url.pathname.startsWith("/api/")) return fallback
  return `${url.pathname}${url.search}${url.hash}`
}
