// Stage 6: where the login form may send the customer after signing in.
// Run: node tests/cart/login-redirect.test.mts
import assert from "node:assert/strict"

import { importProject, summary, test } from "./harness.mjs"

const { safeRedirectPath } = (await importProject("lib/auth/safe-redirect.ts")) as typeof import("../../lib/auth/safe-redirect")

console.log("[login-redirect]")

await test("same-site paths are kept (with query and hash)", async () => {
  assert.equal(safeRedirectPath("/cart"), "/cart")
  assert.equal(safeRedirectPath("/shop/pillar-candle?size=2x3#reviews"), "/shop/pillar-candle?size=2x3#reviews")
})

await test("other origins, protocol-relative, backslash and scheme tricks fall back to /", async () => {
  for (const value of ["https://evil.example", "//evil.example", "/\\evil.example", "\\\\evil.example", "javascript:alert(1)", "evil.example", "/%0d%0aLocation:x", "/\u0000x"]) {
    const result = safeRedirectPath(value)
    assert.ok(result === "/" || (result.startsWith("/") && !result.startsWith("//")), `${JSON.stringify(value)} → ${result}`)
  }
  assert.equal(safeRedirectPath("https://evil.example"), "/")
  assert.equal(safeRedirectPath("//evil.example"), "/")
  assert.equal(safeRedirectPath("/\\evil.example"), "/")
})

await test("no loop back to /login or into /api; non-strings and empty values fall back", async () => {
  assert.equal(safeRedirectPath("/login?callbackUrl=/cart"), "/")
  assert.equal(safeRedirectPath("/api/auth/signout"), "/")
  for (const value of [undefined, null, "", ["/cart"], 42, "/" + "a".repeat(600)]) assert.equal(safeRedirectPath(value), "/")
})

summary()
