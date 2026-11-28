# BeeHills Stage 9: local rate-limiting implementation plan (revised: R1–R9 approved)

**Status:**
- **Plan approved (21-11-2026), including R1–R9 and the initial scope in Part 2.**
- **Implementation is NOT authorized.** Neither are schema changes, migrations, database access or integration tests. Each needs your separate, explicit authorization.
- **Design baseline, unchanged:** `rate-limit-database-proposal.md`, **revision 4**. This plan maps it onto the current code and doesn't change or relax any approved design decision. Where an approved R-decision affects how revision 4 is applied, that is stated in Part 8.
- Nothing was touched while preparing or revising this plan: no source code, schema, migration, database, `.env`, dependency or deployment. No test or build was run.
- **Coding starts only after:**
  1. your separate explicit authorization to implement;
  2. your confirmation that the database structure exists (Part 4, DB1–DB6);
  3. for integration tests, your separate authorization of a throwaway database (DB7).

Contents:
- Part 1: approved decisions R1–R9
- Part 2: initial implementation scope
- Part 3: current code (verified against the source)
- Part 4: database prerequisites (yours)
- Part 5: Revision 4 mapped onto the application
- Part 6: implementation sequence
- Part 7: local test plan
- Part 8: operational blockers, concerns and status tracking

---

## Part 1: Approved decisions R1–R9

| # | Decision | Status |
|---|---|---|
| **R1** | **Verification resend is deferred** from the initial Stage 9 implementation: no resend endpoint, no resend UI, no change to the verification-email flow. `RESEND_VERIFICATION` and `RESEND_VERIFICATION_IP` **stay in the approved enum and model design** but aren't used by application code in this stage. Resend is a separate future feature. | **APPROVED** |
| **R2** | **Registration counts every POST that reaches `/api/register`.** The `REGISTER` IP counter is checked at the start of the handler, **before** JSON parsing, validation, account lookup or user creation. These all count: valid registrations; invalid email and other invalid input; missing fields; malformed JSON; duplicate-account requests (which would otherwise return 409). The limit is 5 per IP per 1-hour fixed window. If the trusted IP is unavailable or the counter fails: the approved generic 503, fail closed. No user is created when rate limiting fails or blocks. | **APPROVED** |
| **R3** | **Resend validation:** when resend is built later, reuse the existing email rules (trim, email format, max 254, lowercase normalization). Not implemented now. | **APPROVED, DEFERRED WITH RESEND (R1)** |
| **R4** | **Trusted IP header: one fixed candidate, `x-nf-client-connection-ip`.** Production reads only this header. There is never a fallback to `x-forwarded-for`, `x-real-ip` or any other forwarded header. Missing, malformed, whitespace-invalid or multiple-value input is treated as **unavailable**. Outside production, the approved `"local-dev"` fallback applies when no trusted header value is present. **No `RATE_LIMIT_TRUSTED_IP_HEADER`** and no configurable production header-name setting. The header is **not** claimed as trusted or verified: P1 stays blocked until the Netlify staging behaviour-only test passes, and **production use of the IP-based limits stays blocked until P1 passes**. Local production-mode tests use a narrowly scoped test injection (§5.3), never a production environment variable. | **APPROVED** |
| **R5** | **Registration 429 body:** `{ message: "We couldn't create your account just now. Please try again." }`, for every registration blocked by the limit. The register form already shows its generic error for 429 and 503 (re-verified, §3.4), so the form doesn't change. | **APPROVED** |
| **R6** | **Resend email failure** (future): don't roll back consumed counters; log safe information only; return the same neutral response whether or not an email was sent. Not implemented now. | **APPROVED, DEFERRED WITH RESEND (R1)** |
| **R7** | **Auth.js log noise accepted.** Auth.js's existing generic error logging for blocked and fail-closed sign-ins stays; no custom Auth.js logger in this stage. Application rate-limit errors carry fixed messages, with no passwords, tokens, raw emails, raw IPs, key hashes, derived keys or secrets. The sign-in message stays "We couldn't sign you in just now. Please try again." | **APPROVED** |
| **R8** | **Existing registration 409 unchanged.** The duplicate-account 409 response and the form's handling of it don't change. This is recorded as a **known, pre-existing account-enumeration consideration**. Rate limiting reduces how often it can be probed but doesn't remove the information disclosure. It is **not** fixed by this stage. | **APPROVED** |
| **R9** | **Neutral resend response** (future wording): "If an account needs verification, instructions will be sent to its email address." Not added now. | **APPROVED, DEFERRED WITH RESEND (R1)** |

---

## Part 2: Initial implementation scope

Included (and only these):
1. Shared rate-limit service.
2. HMAC-SHA256 identifiers and the approved HKDF key derivation.
3. Trusted client-IP resolution using the fixed candidate header (R4).
4. Sign-in rate limiting (`SIGN_IN`).
5. Registration IP rate limiting (`REGISTER`, R2).
6. After a successful sign-in, clearing only the matching email + IP `SIGN_IN` bucket.
7. Bounded expired-counter cleanup using `after()`.
8. Security and error-handling review.
9. Unit tests.
10. Integration tests, **only** after separate explicit authorization and the database prerequisites.

**Only `SIGN_IN` and `REGISTER` are consumed by application code in this stage.** `RESEND_VERIFICATION` and `RESEND_VERIFICATION_IP` stay in the database design (enum and model) but are unused.

**Deferred with R1** (not in this stage): the resend endpoint, resend UI, resend input validation (R3), resend token replacement, resend email sending, the two-counter resend transaction in application code, the resend neutral reply (R9) and resend failure handling (R6).

---

## Part 3: Current code (verified against the source on 21-11-2026)

### 3.1 Auth.js credentials sign-in: `auth.ts`
- `NextAuth({ session: { strategy: "jwt" }, providers: [Credentials({...})], callbacks: { jwt, session } })` exports `handlers`, `auth`, `signIn` and `signOut` (line 9).
- `authorize(credentials)` at **line 21** takes **one parameter**. Its steps:
  1. `loginSchema.safeParse(credentials)` (line 22). Invalid input returns `null` (lines 24–26).
  2. `emailNormalized = parsed.data.email.toLowerCase()` (line 28). The schema has already trimmed it.
  3. `prisma.user.findUnique` (lines 30–41).
  4. Unknown user, no password hash, unverified or not `ACTIVE` returns `null` (lines 43–50).
  5. `bcrypt.compare` (lines 52–55). A mismatch returns `null` (lines 57–59).
  6. Otherwise it returns `{ id, name, email, image }` (lines 61–66).
- `jwt` and `session` callbacks only copy the user id. Nothing rejects a user after `authorize` returns one.
- Auth.js (`next-auth` 5.0.0-beta.32, `@auth/core` 0.41.3) calls `authorize(credentials, new Request(url, { headers, method, body }))` with the incoming headers copied (`@auth/core/lib/actions/callback/index.js` lines 228–233; `lib/utils/web.js` line 31).
  - `null` becomes `CredentialsSignin`.
  - Any other thrown error becomes `CallbackRouteError` (lines 385–388), which is logged with its message and the cause's stack (`lib/utils/logger.js` lines 7–15).
- `app/api/auth/[...nextauth]/route.ts` re-exports the handlers. This is also the direct-POST path, `/api/auth/callback/credentials`.

### 3.2 Login form and Server Action
- `lib/auth/actions.ts` (`"use server"`), `signInWithPassword(form: FormData)` (line 26):
  - runs `loginSchema.safeParse` first (lines 28–29); invalid input returns `invalid` **without calling Auth.js**;
  - calls `signIn("credentials", { …, redirect: false })` (lines 32–36);
  - maps `CredentialsSignin` to `"credentials"` and any other `AuthError` to `"error"` (line 40).
- `next-auth/lib/actions.js` (lines 7, 41–44) copies all incoming headers into the internal request, and its raw mode rethrows `AuthError`s to the action.
- `components/auth/login-form.tsx` (lines 43–52) shows `copy.errors[result.code]`.
- `lib/content/auth.ts`, `signIn.errors`: `credentials` "That email and password don't match an account. Please try again."; `invalid` "Enter your email address and password."; **`error` "We couldn't sign you in just now. Please try again."**. The last is already reached by any non-credentials `AuthError`, so the blocked and fail-closed message needs **no** change to the action, form or content.

### 3.3 Credential validation: `schemas/auth.schema.ts`
`loginSchema` (lines 4–15):
- `email`: a string, trimmed, valid email format, at most 254 characters;
- `password`: a string, at least 1 and at most 128 characters.

It is authoritative and unchanged.

### 3.4 Registration: `app/api/register/route.ts`, `POST(request: Request)` (line 12)
- The whole body is inside one `try` (line 13), and `request.json()` is its first statement (line 14).
- After that: `registerSchema.safeParse`; 400 `{ message: "Invalid registration details.", errors }`; email lowercased; existing user gives **409** `{ message: "Unable to register with these details." }`; `bcrypt.hash`; token creation; an interactive `$transaction` creates the user and token; `AUTH_URL ?? NEXTAUTH_URL`; `sendEmail`, with the user and token deleted on email failure; **201**.
- The catch-all logs only the error name and code, and returns **500** `{ message: "Registration could not be completed." }` (lines 136–151).
- `components/auth/register-form.tsx` (lines 82–96), **re-verified for R5:**
  - `201` shows success;
  - `409` shows `copy.errors.duplicate`;
  - `400` shows field errors;
  - **every other status, including 429 and 503**, and any network error, shows `copy.errors.error` = "We couldn't create your account just now. Please try again." (`lib/content/register.ts` line 60).

  So R5 needs no form change.

### 3.5 Verification (unchanged in this stage)
- `app/api/verify-email/route.ts` (`GET`, token consumption, 303 to `/login?verified=…`) is not rate-limited (D7) and **not changed**.
- `lib/email.ts` `sendEmail` is **not changed**.
- No resend flow exists, and none is added in this stage (R1).

### 3.6 Prisma and the Neon adapter
- `lib/prisma.ts`: `new PrismaNeon({ connectionString: process.env.DATABASE_URL! })` is passed as `adapter` to `PrismaClient` (`@/app/generated/prisma/client`). All Prisma packages, the adapter and the generated client are 7.10.1. The adapter's WebSocket pool supports interactive transactions.
- Patterns to reuse:
  - tagged `tx.$queryRaw` inside `$transaction` (`lib/cart/cart-merge.ts` lines 107–125);
  - an injectable database type, `type CartDb = Pick<PrismaClient, "$transaction">` (`cart-merge.ts` line 49).
- **No `RateLimitScope` enum and no `RateLimitBucket` model exist yet.** The migrations folder holds `20261111000000_init`, `20261111184941_add_inventory_tables`, `20261112165347_update_order_address_and_status_history` and `20261118151217_add_missing_composite_indexes`.

### 3.7 Conventions, tests and security utilities
- API routes use `NextResponse.json({ message, errors? }, { status })` and log only error names and codes. Server Actions return `{ ok, code }`. User-facing text lives in `lib/content/*.ts`.
- Unit tests: `tests/**/*.test.mts` with `tests/cart/harness.mjs` (`test`, `summary`, `importProject`, a fake database). They run with `node --no-warnings <file>`; there's no `package.json` script, by design.
- Integration tests:
  - `tests/cart-pg/disposable-postgres.mjs` creates a throwaway cluster and applies the project's migration files;
  - `pg-harness.mjs` `connectTestDb()` uses the real `PrismaNeon` through `ws-relay.mjs`, refuses non-local hosts, and requires "test" in the database name;
  - `dev-server-preload.mjs` points dev and production servers at that relay;
  - `tests/auth-pg/register-verify.pg.test.mts` and `resend-stand-in.mjs` are the existing registration suite and email stand-in.
- `AuditLog` exists in the schema but is unused by app code, and this stage doesn't add audit writes. There's no HMAC or HKDF helper yet. **`server-only` isn't installed** and can't be added, so the new modules are imported only from server files.

---

## Part 4: Database prerequisites (you own all of this; Revision 4 unchanged)

The structure is exactly as in proposal §3 and §4, with **all four enum values**, even though only two are used in this stage. Claude won't edit `prisma/schema.prisma`, create migration files, run Prisma or SQL, or connect to any database.

| # | What you create, approve or confirm | Detail |
|---|---|---|
| DB1 | Prisma enum `RateLimitScope` | `SIGN_IN`, `REGISTER`, `RESEND_VERIFICATION`, `RESEND_VERIFICATION_IP`. All four stay, per R1. |
| DB2 | Prisma model `RateLimitBucket` → `rate_limit_buckets` | `id`, `scope`, `keyHash`, `count`, `windowStart`, `expiresAt`, `createdAt`, `updatedAt`; `@@unique([scope, keyHash])`; `@@index([expiresAt])` |
| DB3 | Migration `prisma/migrations/<timestamp>_add_rate_limit_buckets/migration.sql` | The timestamp sorts after `20261118151217_add_missing_composite_indexes`. Contents as in proposal §4: enum; table; unique index `rate_limit_buckets_scope_keyHash_key`; index `rate_limit_buckets_expiresAt_idx`; the CHECKs `count_positive`, `window_order` and `key_hash_format`. |
| DB4 | `npx prisma generate --config prisma7.config.ts` | The generated client must match the schema. |
| DB5 | Applied to your Neon **branch** and verified | Checklist §D–§F. Production only with your separate approval (checklist §G). |
| DB6 | Your confirmation that DB1–DB5 are done | Coding against the table starts only after this. |
| DB7 | **Separate, explicit** authorization for a local throwaway PostgreSQL database | Needed for Part 7B only. `disposable-postgres.mjs up` applies your migration files, so DB3 must exist first. |

If anything is missing when implementation is authorized, I'll stop and report the exact missing item. There is no in-memory or temporary substitute.

---

## Part 5: Revision 4 mapped onto the application

### 5.1 New shared module `lib/rate-limit/`

| File | Responsibility |
|---|---|
| `config.ts` | Active limits: `SIGN_IN` 5 per 900 s; `REGISTER` 5 per 3600 s. The two resend scopes' limits (3 and 10 per 3600 s) are recorded for reference only; no code path consumes them in this stage. Cleanup constants: batch 500, 1-day grace, about 1% sampling. The fixed constant `TRUSTED_IP_HEADER = "x-nf-client-connection-ip"` (R4), not configurable. |
| `keys.ts` | `normalizeEmail`: trim and lowercase, the same rule as `users.emailNormalized`. `normalizeIp`: IPv4 kept; `::ffff:a.b.c.d` becomes `a.b.c.d`; IPv6 lowercase canonical form, via `node:net` and URL host canonicalization, with no dependency. `getRateLimitKey()`: `crypto.hkdfSync("sha256", AUTH_SECRET, "beehills", "beehills/rate-limit/hmac-key/v1", 32)`, once per process, never logged. `keyHash(scope, parts)` = hex HMAC-SHA256 over `JSON.stringify(["v1", scope, ...parts])`. |
| `client-ip.ts` | `resolveClientIp(headers, options?)` (§5.3). |
| `store.ts` | Parameterized SQL from proposal §7.1 (single-counter upsert), §7.3 (`SIGN_IN` delete) and §9 (cleanup batch), via tagged `$queryRaw` / `$executeRaw` with an injected database. Ids come from `crypto.randomUUID()`. The §7.2 resend transaction is **not** implemented in this stage (R1). |
| `service.ts` | `consumeSignIn(email, headers)`, `clearSignIn(email, headers)`, `consumeRegister(headers)` and `maybeScheduleCleanup()`. The outcome is `{ allowed: true }`, `{ allowed: false }`, or a thrown `RateLimitUnavailableError`. |
| `errors.ts` | `RateLimitUnavailableError` and `SignInRateLimitedError`, each with a **fixed, data-free** message (R7). |

### 5.2 Where each active counter is checked and updated

| Scope | Location | Exact point | Key parts | Allowed when |
|---|---|---|---|---|
| `SIGN_IN` | `auth.ts` → `authorize(credentials, request)` | After `loginSchema.safeParse` succeeds; before `prisma.user.findUnique` and `bcrypt.compare` | normalized email + IP from `request.headers` | `count <= 5` |
| `SIGN_IN` clear | `auth.ts` → `authorize` | After `bcrypt.compare` is true **and** the existing verified/`ACTIVE` checks pass, just before returning the user | same key | n/a (best-effort delete) |
| `REGISTER` | `app/api/register/route.ts` → `POST` | **First thing in the handler: before `request.json()`**, validation, lookup and creation (R2) | IP from `request.headers` | `count <= 5` |
| Cleanup | `service.ts` → `maybeScheduleCleanup()` | After each decision, about 1% of calls schedule **one** §9 batch with `after()` from `next/server`. Errors are swallowed and only the error name is logged. | n/a | n/a |
| `RESEND_VERIFICATION`, `RESEND_VERIFICATION_IP` | none | **Not used in this stage (R1).** | n/a | n/a |

### 5.3 Trusted client IP (R4)

`resolveClientIp(headers: Headers, options: { production?: boolean } = {})`, where `production` defaults to `process.env.NODE_ENV === "production"`:
- **Reads only `x-nf-client-connection-ip`.** Never `x-forwarded-for`, `x-real-ip`, `forwarded` or any other header.
- **Unavailable**, giving `{ ok: false }`, when the header is:
  - missing or empty;
  - padded with whitespace, or containing internal whitespace;
  - containing a comma, which means multiple values;
  - not a valid IPv4 or IPv6 address.
- **Production:** a valid value gives `{ ok: true, ip: normalizeIp(value) }`. Unavailable means the caller fails closed.
- **Outside production:**
  - no header value present: `"local-dev"`;
  - a valid value: that value, so local tests can exercise distinct identities;
  - a present but malformed or multiple value: treated as unavailable (fail closed), as R4 requires. See concern C1 in Part 8.
- **Test injection (narrowly scoped):**
  - Unit tests call `resolveClientIp` with an explicit `{ production: true | false }` and constructed `Headers`.
  - Local production-mode server tests (`next start`) need no special mechanism: the test client sends, or leaves out, the fixed candidate header.
  - **No environment variable** can change which header is trusted, and **no production code path** accepts another header name.
- **The candidate header is not trusted or verified** until P1 passes. Locally, any client can set it, so local tests prove only the application's behaviour. Whether Netlify overwrites the header is exactly what P1 checks.
- **Production use of these limits stays blocked until P1 passes** (a launch blocker; Part 8).

### 5.4 Behaviour

**Sign-in** (identical through the Server Action form and direct POSTs to `/api/auth/callback/credentials`):
1. `loginSchema` fails: return `null` as today. Nothing is counted (§7.1a).
   - The form path already stops in the action with `invalid`.
   - A direct POST gets Auth.js's generic `CredentialsSignin` redirect.
2. `resolveClientIp(request.headers)`. Unavailable: throw `RateLimitUnavailableError`. Auth.js turns it into `CallbackRouteError`, and the action shows "We couldn't sign you in just now. Please try again."
3. `SIGN_IN` upsert. A database failure throws `RateLimitUnavailableError`, giving the same message (fail closed, D5).
4. `count > 5`: throw `SignInRateLimitedError` **before** the user lookup and password check. Same message; no "Too many attempts" text.
5. Otherwise run the existing lookup and checks unchanged. A failure returns `null`, which shows the existing `credentials` message. The attempt stays counted and the bucket isn't cleared.
6. Success: `clearSignIn`, deleting only the matching email + IP `SIGN_IN` row (best-effort; errors swallowed, only the error name logged). Then return the user.
   - Failed and blocked attempts never clear.
   - The accepted race (proposal §7.3): an in-flight attempt may lose its increment.
7. `maybeScheduleCleanup()`.

**Registration (R2, R5):**
1. `resolveClientIp(request.headers)`. Unavailable: **503** `{ message: "We couldn't create your account just now. Please try again." }`.
2. `REGISTER` upsert. A database failure gives **503**, with the same message.
3. `count > 5`: **429** `{ message: "We couldn't create your account just now. Please try again." }`.
4. Only then does the **existing flow run, unchanged**: `request.json()` → validation (400) → duplicate check (409, unchanged per R8) → creation (201), or its existing 500.
5. `maybeScheduleCleanup()`.

In every blocked or failed case, the body is never read and no user is created.

**Placement detail:** steps 1–3 run **before** the existing `try { const body = await request.json() … }`. Rate-limit failures therefore return 503 (fail closed), not the catch-all 500, which keeps its current meaning for registration-flow errors.

### 5.5 Shared rules
- Raw emails, IPs, secrets and tokens never reach rate-limit SQL. Only the 64-character hex `keyHash` does.
- Logging is limited to error names. Never emails, IPs, key hashes, `AUTH_SECRET`, the derived key, passwords or tokens (R7).
- The database clock is always `statement_timestamp() AT TIME ZONE 'UTC'`.
- A missing `AUTH_SECRET` makes key derivation fail, so both scopes fail closed.
- There is never an in-memory counter or skip-the-check fallback.

---

## Part 6: Implementation sequence (dependency-ordered; nothing implemented)

| Step | Files expected to change | Functions/modules | Depends on | Expected behaviour | Tests | Risks / open points |
|---|---|---|---|---|---|---|
| **1. Database readiness** | none (yours) | n/a | DB1–DB6; DB7 for integration | The table, enum (all four values) and generated client exist | Checklist §E–§F (yours) | Implementation blocked until DB6 |
| **2. Shared service, HMAC/HKDF** | **new** `lib/rate-limit/config.ts`, `keys.ts`, `store.ts`, `service.ts`, `errors.ts` | `getRateLimitKey`, `keyHash`, `normalizeEmail`, `normalizeIp`, `upsertCounter`, `deleteSignInBucket`, `deleteExpiredBatch`, `consumeSignIn`, `clearSignIn`, `consumeRegister` | Authorization to implement; DB6 before any real database use | Proposal §6–§9 exactly, for `SIGN_IN` and `REGISTER` only | U1–U8, U13, U14; I1–I6 | P4 (adapter conversion of `RETURNING "expiresAt"`) |
| **3. Trusted client IP** | **new** `lib/rate-limit/client-ip.ts`; `config.ts` | `resolveClientIp` | Step 2 | §5.3 | U9–U12; I11 | P1 unverified; production blocked until P1 passes; C1 |
| **4. Sign-in** | `auth.ts`: `authorize` only, which becomes `authorize(credentials, request)` | `consumeSignIn`, error classes | Steps 2–3 | §5.4 sign-in, steps 1–5 | U15; I7–I9, I11, I12 | P2; Auth.js log noise accepted (R7) |
| **5. Registration** | `app/api/register/route.ts`: a new block **before** the existing `try`; the rest unchanged | `consumeRegister` | Steps 2–3 | §5.4 registration | U16; I10, I11 | NAT or shared networks share one 5/hour budget (inherent in the approved design) |
| **6. Clear after successful sign-in** | `auth.ts` (part of step 4) | `clearSignIn` | Step 4 | Deletes only the matching `SIGN_IN` row; best-effort | I8, I9 | Accepted in-flight race (§7.3) |
| **7. Expired-row cleanup** | `lib/rate-limit/service.ts` | `maybeScheduleCleanup` (injectable random source) → `after(() => deleteExpiredBatch(500))` | Steps 2, 4, 5 | One bounded batch after the response; errors swallowed | U13; I13–I15 | P3 (Netlify); `after()` inside `authorize` unverified until I15 |
| **8. Security and error-handling review** | Review; fixes only inside the new files and the two integration points | all of the above | Steps 2–7 | Fixed error messages; parameterized SQL only; no raw identifiers in SQL or logs; neutral responses | U14; I16 | none known |
| **9. Unit tests** | **new** `tests/rate-limit/*.test.mts` | n/a | Steps 2–7 | Part 7A, no database | U1–U16 | none |
| **10. Integration tests** | **new** `tests/rate-limit-pg/*.pg.test.mts`; evidence under `documentation/stage9/` | n/a | DB6 + **DB7 (separate authorization)** | Part 7B | I1–I17 | Never run without DB7 |

**Not planned to change** (unless a fresh source inspection shows an actual necessary change and you separately approve it):
- `app/api/verify-email/route.ts`, `lib/email.ts`
- `components/auth/login-form.tsx`, `components/auth/register-form.tsx`
- `schemas/auth.schema.ts`, `schemas/register.schema.ts`
- `lib/auth/actions.ts`, `lib/content/auth.ts`, `lib/content/register.ts`
- `lib/prisma.ts`, `prisma/**`, `package.json`, `.env*`

No resend route, UI, schema or copy is created (R1, R3, R9).

---

## Part 7: Local test plan (nothing run)

### A. Unit tests: no database (they can eventually run with `node --no-warnings tests/rate-limit/<file>.test.mts`)

| # | Test |
|---|---|
| U1 | HMAC consistency: the same scope and parts give the same 64-character lowercase hex. |
| U2 | Scope separation: the same email under `SIGN_IN` and `REGISTER`-style parts gives different hashes. |
| U3 | No delimiter collisions: emails with `\|` or `"` stay distinct (JSON-array encoding). |
| U4 | HKDF uses the approved salt and info string; a different info string gives a different key; a changed `AUTH_SECRET` changes every hash. |
| U5 | A missing `AUTH_SECRET` fails closed (`RateLimitUnavailableError`). |
| U6 | `normalizeEmail` matches the trim-and-lowercase rule used by `auth.ts` and the register route. |
| U7 | `normalizeIp`: IPv4 unchanged; IPv4-mapped IPv6 converted; IPv6 canonical lowercase; invalid input rejected. |
| U8 | Fixed-window decision logic: `count <= limit` allows; `count > limit` refuses (5 for both active scopes). |
| U9 | Trusted header: only `x-nf-client-connection-ip` is read; `x-forwarded-for`, `x-real-ip` and `forwarded` are ignored even when they're the only headers. |
| U10 | Unavailable cases: missing, empty, surrounding or internal whitespace, comma-separated or other multiple values, and a non-IP value. All give `{ ok: false }` with `production: true`. |
| U11 | Outside production: no header gives `"local-dev"`; a valid header gives its normalized value. |
| U12 | No code path accepts a different header name; the trusted header is a constant, not read from the environment. |
| U13 | Cleanup sampling: with an injected random source, cleanup is scheduled about 1% of the time and never changes a decision; cleanup errors are swallowed. |
| U14 | Safe errors and logging: error classes have fixed messages; captured log output from the service contains no email, IP, key hash, secret, derived key, password or token. |
| U15 | Invalid sign-in credentials don't count: with a fake store, an empty password, an invalid email, a missing email or credentials, or a password over 128 characters never call the store. Valid credentials call the store **before** any user lookup or password comparison. |
| U16 | Registration counts before parsing: with a fake store and stubbed request, the counter is consumed before `request.json()` is called. A 429 or 503 is returned without reading the body. |

### B. Integration tests: require DB6 and your separately authorized throwaway PostgreSQL database (DB7)

Local throwaway cluster via `disposable-postgres.mjs`; the real `PrismaNeon` through the relay; the Resend stand-in only. They run on `next dev`, and on `next start` where marked. In production mode the test client sends `x-nf-client-connection-ip` to simulate distinct clients, or leaves it out for fail-closed cases.

| # | Test |
|---|---|
| I1 | Atomic upsert: a new key gives `count = 1`; `count` comes back as a number and `expiresAt` as the correct UTC instant (P4). |
| I2 | Fixed window: increments inside the window; refused attempts increment but never move `expiresAt`. |
| I3 | Expiry: with `expiresAt` moved into the past by the test, the next attempt returns `count = 1` and a new window. |
| I4 | Boundary burst stays at or below 2 × limit − 1. |
| I5 | Concurrent increments on one key: N parallel calls return the distinct counts 1…N; one row; exactly 5 allowed. |
| I6 | Concurrent first inserts: exactly one row, with `count = N`. |
| I7 | Sign-in counting: valid email with a wrong password counts; with the correct password it counts; invalid or missing credentials change no row. Through **both** the form and direct POSTs (`dev` and `start`). |
| I8 | Option A: the 6th attempt with the **correct** password is refused without a password check, with exactly "We couldn't sign you in just now. Please try again."; sign-in works after expiry. Success clears only the matching email + IP row (other emails, other IPs and `REGISTER` rows untouched). |
| I9 | Failed and blocked attempts never clear; the success-versus-in-flight race behaves as described in §7.3. |
| I10 | Registration limit across valid, invalid (400), malformed-JSON, missing-field and duplicate (409) requests: all count. The 6th request per IP in the hour returns 429 with the R5 body. No user is created on 429. Another IP is unaffected. Existing 400/409/201 behaviour is unchanged within the limit (`dev` and `start`). |
| I11 | Missing trusted IP and fail closed (`start`, header left out or malformed): sign-in shows the neutral message; registration returns 503 with the R5 text; no counter changes; no user. Database unreachable: the same outcomes. |
| I12 | **P2 runtime:** the request Auth.js passes to `authorize` carries `x-nf-client-connection-ip` on both the Server Action path and the direct POST path. The test asserts on bucket behaviour (separate counts for different header values), never by echoing the header. |
| I13 | Cleanup batch: with more than 500 rows expired over a day ago, one run deletes exactly 500, oldest first. Recently expired and live rows stay. |
| I14 | Cleanup skips locked rows and never changes a decision; a cleanup error is swallowed. |
| I15 | **P3 local:** cleanup scheduled with `after()` runs after the response on `next start`, including when triggered from inside `authorize` on both sign-in paths and from the register route. |
| I16 | Logs from the dev and production servers contain no email, IP, `keyHash`, `AUTH_SECRET`, derived key, password or token. The table holds only 64-character hex key hashes, and only `SIGN_IN` and `REGISTER` rows. |
| I17 | Regression: `register-verify.pg.test.mts`, the cart and merge suites, and the Stage 6 and Stage 8 browser scripts still pass. |

### C. Netlify staging tests: postponed until client staging access is available

| # | Test |
|---|---|
| N1 | **P1:** the behaviour-only trusted-IP test (checklist §H): separate identities per client IP; only `x-nf-client-connection-ip` used (forged headers still get 429); fail closed without it. No diagnostic endpoint, no header values in the UI or logs. |
| N2 | **P2 deployed:** sign-in limits apply on Netlify through both the form and direct POSTs. |
| N3 | **P3 deployed:** `after()`-scheduled cleanup deletes expired marker rows on the staging throwaway database after responses return. |
| N4 | Auth.js host trust: `AUTH_URL` (or `AUTH_TRUST_HOST`) set on staging, and sign-in works. |

### D. Deferred with R1 (not part of this stage)
Resend endpoint and UI; the two-counter email-first transaction and its rollback, ordering and deadlock tests; resend neutral-response tests (R9 wording); token replacement; resend email sending and failure handling (R6); resend input validation (R3).

---

## Part 8: Operational blockers, concerns and status tracking

### 8.1 Verification status (none passed)

| Item | Status |
|---|---|
| **P1** Netlify trusted-IP verification | **Blocked / postponed** until client staging access exists. `x-nf-client-connection-ip` is a candidate only, not trusted or verified. |
| **P2** Auth.js runtime verification | **Pending.** Partly confirmed by source only. I12 needs DB7; N2 needs staging. |
| **P3** Netlify `after()` verification | **Postponed.** Framework support inspected only. I15 needs DB7; N3 needs staging. |
| **P4** Neon adapter integration | **Requires separate authorization** for a throwaway database (DB7). Partly confirmed by source only. |
| **P5** Clear after successful sign-in | **Approved and closed.** |
| Netlify `AUTH_URL` / `AUTH_TRUST_HOST` | **Unverified.** |
| Client GitHub and Netlify access | **Not available.** The code is also uncommitted, with no remote. |
| **Production use of the IP-based limits** | **Blocked until P1 passes (launch blocker).** |

### 8.2 Contradictions and technical concerns (for your awareness; nothing changed)

- **C1: outside production, a header that is present but malformed.** R4 says missing, malformed or multiple values are "unavailable", and also that outside production `"local-dev"` applies "when no trusted header is configured". This plan reads that as:
  - absent: `"local-dev"`;
  - present but malformed or multiple: unavailable, so fail closed, even in development.

  If you'd prefer malformed values to fall back to `"local-dev"` in development, say so. Production is the same either way.
- **C2: production deployment safeguard for the trusted client IP header (approved clarification, 21-11-2026).**
  - **Header:** the fixed candidate production header remains `x-nf-client-connection-ip` (R4).
  - **Staging:** a staging deployment may use this candidate header to run the P1 verification test (checklist §H, test N1).
  - **Production:** deploying Stage 9 rate limiting to production is **prohibited until P1 passes**.
  - **Local tests don't count:** local tests, including production-mode `next start` runs, are **not** P1 verification. Locally any client can set the header, so they prove only the application's behaviour.
  - **After P1 passes:** production readiness must be **reviewed** before any production deployment.
  - **This is a deployment-process safeguard, not code enforcement.** The application doesn't detect whether P1 has passed, and it doesn't prevent its own deployment to production. Under R4 it reads the candidate header in any production environment. Compliance depends on following this deployment process.
  - **Relation to revision 4:** revision 4 §10 described the pre-P1 state as "no header configured as trusted". Under R4, that protection is provided by this process safeguard instead. The revision 4 proposal and checklist stay unchanged.
- **C3: shared networks.** `REGISTER` counts every POST per IP (R2), so visitors behind one shared IP (an office, a mobile carrier) share 5 attempts per hour, invalid submissions included. This is inherent in the approved design and noted for awareness only.
- **C4: R8.** The duplicate-account 409 still reveals whether an account exists. Rate limiting only slows probing. It is recorded as a known pre-existing consideration, not fixed.
- **C5: Auth.js logs (R7).** Every blocked or fail-closed sign-in produces an Auth.js `CallbackRouteError` log line containing the fixed message and a stack trace. This is accepted. U14 and I16 check that no sensitive value appears.
