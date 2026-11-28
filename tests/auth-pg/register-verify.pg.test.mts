// Stage 8 registration + email verification — REAL PostgreSQL + real server.
//
// RUNS ONLY AGAINST THE DISPOSABLE TEST SETUP:
//   BEEHILLS_TEST_DATABASE_URL  local database whose name contains "test"
//                               (tests/cart-pg/disposable-postgres.mjs)
//   BEEHILLS_TEST_BASE_URL      http://localhost:<port> — a `next dev`/`next start`
//                               started with tests/cart-pg/dev-server-preload.mjs
//                               AND tests/auth-pg/resend-stand-in.mjs
//   BEEHILLS_TEST_OUTBOX        the stand-in's outbox file (no real emails)
//
//   node --no-warnings tests/auth-pg/register-verify.pg.test.mts
//
// Goes through the real HTTP API (POST /api/register, GET /api/verify-email)
// and checks the database rows with the generated Prisma client.
import assert from "node:assert/strict"
import { createHash, randomBytes } from "node:crypto"
import { existsSync, readFileSync } from "node:fs"

import { summary, test } from "../cart/harness.mjs"
import { connectTestDb } from "../cart-pg/pg-harness.mjs"

const BASE = process.env.BEEHILLS_TEST_BASE_URL ?? ""
const OUTBOX = process.env.BEEHILLS_TEST_OUTBOX ?? ""
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(BASE)) throw new Error("BEEHILLS_TEST_BASE_URL must be a local http URL.")
if (!OUTBOX) throw new Error("BEEHILLS_TEST_OUTBOX must be set (Resend stand-in outbox).")

const { db, close } = await connectTestDb()
const PASSWORD = "Bee-test-Pass-8"
let counter = 0
const newEmail = (tag = "user") => `${tag}.${Date.now()}.${++counter}@example.test`

type Mail = { to: string[]; subject: string; html: string; text: string }
function mailsTo(email: string): Mail[] {
  if (!existsSync(OUTBOX)) return []
  return readFileSync(OUTBOX, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Mail)
    .filter((mail) => mail.to.includes(email))
}
function linkFor(email: string): string {
  const mail = mailsTo(email).at(-1)
  assert.ok(mail, `a verification email was recorded for ${email}`)
  const link = mail.text.match(/https?:\/\/\S+/)?.[0]
  assert.ok(link, "the email contains the verification link")
  return link
}
const register = (body: unknown) =>
  fetch(`${BASE}/api/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
async function follow(url: string) {
  const response = await fetch(url, { redirect: "manual" })
  return { status: response.status, location: response.headers.get("location") ?? "" }
}
const userBy = (email: string) => db.user.findUnique({ where: { emailNormalized: email.toLowerCase() } })
const tokensFor = (email: string) => db.emailVerificationToken.findMany({ where: { identifier: email } })

try {
  await db.$executeRawUnsafe(`TRUNCATE "users", "email_verification_tokens" CASCADE`)

  // ---------------------------------------------------------------- validation
  await test("400 with field errors for missing / invalid fields; nothing stored", async () => {
    const response = await register({ name: "A", email: "not-an-email", password: "short" })
    assert.equal(response.status, 400)
    const body = await response.json()
    assert.ok(body.errors.name && body.errors.email && body.errors.password)
    assert.equal(JSON.stringify(body).includes("short"), false, "the submitted password is not echoed back")
    assert.equal(await db.user.count(), 0)
  })

  await test("invalid mobile numbers are rejected with a phone error (400)", async () => {
    for (const phone of ["12345", "5876543210", "+1 2025550123", "98765432101", "abcdefghij", "+91 98765"]) {
      const response = await register({ name: "Test User", email: newEmail("badphone"), password: PASSWORD, phone })
      assert.equal(response.status, 400, `phone ${phone}`)
      assert.ok((await response.json()).errors.phone, `phone error for ${phone}`)
    }
    assert.equal(await db.user.count(), 0)
  })

  // ---------------------------------------------------------------- success
  let verifiedEmail = ""
  let verifiedLink = ""
  await test("201: unverified user + hashed password + hashed one-time token; email via the stand-in", async () => {
    const email = newEmail("ok")
    const response = await register({ name: "Asha Rao", email, password: PASSWORD, phone: "+91 98765 43210" })
    assert.equal(response.status, 201)
    const body = await response.json()
    assert.equal(JSON.stringify(body).includes(PASSWORD), false)

    const user = await userBy(email)
    assert.ok(user)
    assert.equal(user.name, "Asha Rao")
    assert.equal(user.phone, "+919876543210", "phone normalised and stored in users.phone")
    assert.equal(user.emailVerified, null, "not verified yet")
    assert.equal(user.status, "ACTIVE")
    assert.ok(user.passwordHash?.startsWith("$2") && user.passwordHash !== PASSWORD, "bcrypt hash, never the password")
    assert.equal(JSON.stringify(user).includes(PASSWORD), false)

    const tokens = await tokensFor(email)
    assert.equal(tokens.length, 1)
    assert.match(tokens[0].tokenHash, /^[0-9a-f]{64}$/)
    assert.equal(tokens[0].consumedAt, null)
    const hours = (tokens[0].expiresAt.getTime() - Date.now()) / 36e5
    assert.ok(hours > 23.9 && hours <= 24, "token expires in 24 hours")

    const link = linkFor(email)
    const raw = new URL(link).searchParams.get("token") ?? ""
    assert.match(raw, /^[0-9a-f]{64}$/)
    assert.notEqual(raw, tokens[0].tokenHash, "the database never holds the raw token")
    assert.equal(createHash("sha256").update(raw).digest("hex"), tokens[0].tokenHash)
    assert.equal(new URL(link).origin, BASE, "link points at the configured site URL")
    verifiedEmail = email
    verifiedLink = link
  })

  await test("phone formats normalise to +91XXXXXXXXXX; blank or missing phone stores null", async () => {
    const cases: [unknown, string | null][] = [
      ["9876543210", "+919876543210"],
      ["09876543210", "+919876543210"],
      ["919876543210", "+919876543210"],
      ["+91-98765-43210", "+919876543210"],
      ["(+91) 6123 456 789", "+916123456789"],
      ["", null],
      [undefined, null],
    ]
    for (const [phone, stored] of cases) {
      const email = newEmail("phone")
      const response = await register({ name: "Phone Case", email, password: PASSWORD, ...(phone === undefined ? {} : { phone }) })
      assert.equal(response.status, 201, `phone ${String(phone)}`)
      assert.equal((await userBy(email))?.phone, stored, `phone ${String(phone)}`)
    }
  })

  await test("extra fields cannot set verification, status or id", async () => {
    const email = newEmail("extra")
    const response = await register({
      name: "Extra Fields", email, password: PASSWORD,
      emailVerified: new Date().toISOString(), status: "SUSPENDED", id: "attacker-chosen", passwordHash: "x",
    })
    assert.equal(response.status, 201)
    const user = await userBy(email)
    assert.equal(user?.emailVerified, null)
    assert.equal(user?.status, "ACTIVE")
    assert.notEqual(user?.id, "attacker-chosen")
    assert.notEqual(user?.passwordHash, "x")
  })

  // ---------------------------------------------------------------- duplicates
  await test("duplicate email (any case) → 409 with a neutral message; still one account, no second email", async () => {
    const before = mailsTo(verifiedEmail).length
    const response = await register({ name: "Someone Else", email: verifiedEmail.toUpperCase(), password: "Another-pass-9" })
    assert.equal(response.status, 409)
    const body = await response.json()
    assert.equal(body.message, "Unable to register with these details.")
    assert.equal(await db.user.count({ where: { emailNormalized: verifiedEmail } }), 1)
    assert.equal(mailsTo(verifiedEmail).length, before)
  })

  await test("parallel duplicate submissions create exactly one account", async () => {
    const email = newEmail("race")
    const results = await Promise.all([1, 2, 3].map(() => register({ name: "Race Case", email, password: PASSWORD })))
    const statuses = results.map((r) => r.status).sort()
    assert.equal(statuses.filter((s) => s === 201).length, 1, `statuses ${statuses}`)
    assert.ok(statuses.every((s) => s === 201 || s === 409 || s === 500), `statuses ${statuses}`)
    assert.equal(await db.user.count({ where: { emailNormalized: email } }), 1)
  })

  await test("email send failure → 500, user and token rolled back", async () => {
    const email = newEmail("user+fail")
    const response = await register({ name: "Mail Fails", email, password: PASSWORD })
    assert.equal(response.status, 500)
    assert.equal((await response.json()).message, "Registration could not be completed.")
    assert.equal(await userBy(email), null)
    assert.equal((await tokensFor(email)).length, 0)
  })

  // ---------------------------------------------------------------- verification
  await test("valid link → 303 to /login?verified=success; user verified, token consumed", async () => {
    const result = await follow(verifiedLink)
    assert.equal(result.status, 303)
    assert.equal(new URL(result.location, BASE).pathname + new URL(result.location, BASE).search, "/login?verified=success")
    assert.equal(result.location.includes("token"), false, "token not carried into the redirect")
    assert.equal(result.location.includes("@"), false, "email not carried into the redirect")
    assert.ok((await userBy(verifiedEmail))?.emailVerified instanceof Date)
    assert.ok((await tokensFor(verifiedEmail))[0].consumedAt instanceof Date)
  })

  await test("re-using the same link → /login?verified=invalid (one-time use)", async () => {
    const result = await follow(verifiedLink)
    assert.equal(new URL(result.location, BASE).search, "?verified=invalid")
  })

  await test("tampered, wrong-email, short and missing links → invalid; nothing changes", async () => {
    const email = newEmail("tamper")
    assert.equal((await register({ name: "Tamper Case", email, password: PASSWORD })).status, 201)
    const link = new URL(linkFor(email))
    const variants = [
      (() => { const u = new URL(link); u.searchParams.set("token", randomBytes(32).toString("hex")); return u })(),
      (() => { const u = new URL(link); u.searchParams.set("email", newEmail("other")); return u })(),
      (() => { const u = new URL(link); u.searchParams.set("token", "abc"); return u })(),
      new URL("/api/verify-email", BASE),
    ]
    for (const url of variants) {
      const result = await follow(url.toString())
      assert.equal(result.status, 303)
      assert.equal(new URL(result.location, BASE).search, "?verified=invalid", url.search)
    }
    assert.equal((await userBy(email))?.emailVerified, null)
    assert.equal((await tokensFor(email))[0].consumedAt, null)
  })

  await test("expired link → invalid; user stays unverified", async () => {
    const email = newEmail("expired")
    assert.equal((await register({ name: "Expired Case", email, password: PASSWORD })).status, 201)
    await db.emailVerificationToken.updateMany({ where: { identifier: email }, data: { expiresAt: new Date(Date.now() - 60_000) } })
    const result = await follow(linkFor(email))
    assert.equal(new URL(result.location, BASE).search, "?verified=invalid")
    assert.equal((await userBy(email))?.emailVerified, null)
  })

  await test("two simultaneous clicks on one link → exactly one success", async () => {
    const email = newEmail("double")
    assert.equal((await register({ name: "Double Click", email, password: PASSWORD })).status, 201)
    const link = linkFor(email)
    const results = await Promise.all([follow(link), follow(link), follow(link)])
    const outcomes = results.map((r) => new URL(r.location, BASE).search).sort()
    assert.deepEqual(outcomes, ["?verified=invalid", "?verified=invalid", "?verified=success"])
  })
} finally {
  await db.$executeRawUnsafe(`TRUNCATE "users", "email_verification_tokens" CASCADE`).catch(() => {})
  await close()
}

summary()
