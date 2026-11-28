# BeeHills Stage 9: rate-limit database structure (revision 4, approved design baseline)

**Status:**
- **Design: approved.** Revision 4 is the approved design baseline for Stage 9 rate limiting.
- **Implementation: not authorized.** Design approval isn't authorization to implement. Implementation starts only after:
  - you've applied the database structure yourself and confirmed it;
  - you've given separate, explicit authorization to implement, and to use a throwaway database for testing.
- **Nothing has been applied.**
  - `prisma/schema.prisma` and `prisma/migrations/` are unchanged.
  - No Prisma command or SQL statement was run, and no database was connected to.
  - You perform all schema, migration and database operations yourself (`rate-limit-database-review-checklist.md`).

Revision 4 (21-11-2026), approved design baseline:
- **P5 closed and approved:** D6 applies together with Option A. After a successful sign-in, only the matching normalized email + IP `SIGN_IN` bucket is cleared (§7.3).
- **Credential-validation policy approved:** only syntactically valid credentials count toward `SIGN_IN`, judged by the existing validation rules (§7.1a).
- **Later the same day, documentation decisions closed:**
  - a blocked sign-in reuses "We couldn't sign you in just now" (§7.1);
  - the P1 test is behaviour-only (§10);
  - passwords over 128 characters aren't counted, because the unchanged `loginSchema` rejects them (§7.1a).
- **Only P1–P4 remain pending** (§16). Their source-inspection findings are in `verification/p1-p4-read-only-inspection.md`.
- **No other technical change from revision 3.** The table, SQL statements, hashing, resend transaction order, cleanup, trusted-IP rules and fail-closed behaviour are unchanged.

Revision 3 (21-11-2026):
- records the approved strict sign-in limit (Option A, §7.1);
- replaces the single two-row resend statement with **two sequential upserts in one explicit transaction** (§7.2);
- marks the Netlify client-IP header, the Auth.js `authorize(credentials, request)` integration, `after()` on Netlify and the Neon-adapter compatibility as **pending verification** (§16);
- corrects the smoke test in the checklist to use a unique primary key per insert.

Revision 2 (21-11-2026) applied your earlier review:
- four scopes;
- decisions D1–D8 settled;
- a database-clock correction;
- an atomic two-counter resend;
- bounded cleanup;
- trusted-IP rules;
- fail-closed behaviour;
- a corrected description of the hash constraint.

## 1. Rate limits

| Scope | Limit | Key (hashed, never stored raw) | Window |
|---|---|---|---|
| `SIGN_IN` | 5 attempts | normalized email + client IP | 15 minutes (900 s) |
| `REGISTER` | 5 attempts | client IP | 1 hour (3600 s) |
| `RESEND_VERIFICATION` | 3 attempts | normalized email | 1 hour (3600 s) |
| `RESEND_VERIFICATION_IP` | 10 attempts | client IP | 1 hour (3600 s) |

- **Sign-in is a strict limit (Option A, approved):**
  - at most 5 attempts per 15-minute fixed window per normalized email + IP;
  - **every syntactically valid** attempt counts, including attempts with the correct password. Missing or syntactically invalid credentials are rejected without being counted (§7.1a);
  - the counter is checked **before** the password is verified;
  - once the limit is reached, every later attempt in that window is refused, **including one with the correct password**, until the window expires;
  - a successful sign-in clears only the matching email + IP bucket (D6, §7.3).
- **Resend:** both resend limits must pass before any email is sent. If either is exceeded, no email is sent. The reply is the same neutral message for existing, nonexistent and already-verified addresses.
- **Not limited in this stage:** the verification-link endpoint (`GET /api/verify-email`, D7). Its 24-hour expiry and one-time use are unchanged.
- **Shared across instances:** counts live in PostgreSQL, so every server instance shares them. There is never an in-memory fallback.

## 2. Why a new table (existing schema checked)

Every model in `prisma/schema.prisma` and its migrations was reviewed. None fits without misuse:

| Existing model | Problem |
|---|---|
| `AuditLog` (`audit_logs`) | It's the append-only audit trail. Counting would need routine deletes of audit history and a race-prone count-then-insert, would store raw IPs next to audit data, and would need a faked `entityId`. |
| `SiteSetting` (`site_settings`) | Configuration, not high-churn security counters. JSON values can't be incremented atomically, and there's no expiry field. |
| `EmailVerificationToken` | Covers only one scope, and resend must also be limited for addresses that have no account, which have no token rows. |
| `OutboxEvent`, `Notification`, `EmailLog` | Different purposes. |

**One new table, `rate_limit_buckets`, serves all four scopes.** No second table is proposed.

## 3. Proposed Prisma model

Conventions follow the existing schema: cuid `id`, camelCase fields, an enum for a fixed set of values, `createdAt` / `updatedAt`, and `@@map` to a snake_case table.

```prisma
enum RateLimitScope {
  SIGN_IN
  REGISTER
  RESEND_VERIFICATION
  RESEND_VERIFICATION_IP
}

/// One fixed-window counter per (scope, keyHash). keyHash is an HMAC-SHA256
/// computed by the application (see the Stage 9 proposal §8); raw emails, IP
/// addresses and secrets are never written to this table. Rows are created and
/// advanced by parameterized INSERT … ON CONFLICT statements; the CHECK
/// constraints live in the migration SQL.
model RateLimitBucket {
  id          String         @id @default(cuid())
  scope       RateLimitScope
  keyHash     String
  count       Int
  windowStart DateTime
  expiresAt   DateTime

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@unique([scope, keyHash])
  @@index([expiresAt])
  @@map("rate_limit_buckets")
}
```

- **Relations:** none to `User`, so no existing model changes.
- **Placement:** the enum with the other enums, and the model beside `EmailVerificationToken` / `PasswordResetToken`.

## 4. Proposed migration SQL

This is Prisma's output for the model, plus three hand-written CHECK constraints, the same pattern as `20261111184941_add_inventory_tables`.

```sql
-- CreateEnum
CREATE TYPE "RateLimitScope" AS ENUM ('SIGN_IN', 'REGISTER', 'RESEND_VERIFICATION', 'RESEND_VERIFICATION_IP');

-- CreateTable
CREATE TABLE "rate_limit_buckets" (
    "id" TEXT NOT NULL,
    "scope" "RateLimitScope" NOT NULL,
    "keyHash" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "windowStart" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rate_limit_buckets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "rate_limit_buckets_scope_keyHash_key" ON "rate_limit_buckets"("scope", "keyHash");

-- CreateIndex
CREATE INDEX "rate_limit_buckets_expiresAt_idx" ON "rate_limit_buckets"("expiresAt");

-- Rate-limit bucket constraints (not modelled by Prisma; kept in this migration)
ALTER TABLE "rate_limit_buckets"
ADD CONSTRAINT "rate_limit_buckets_count_positive"
CHECK ("count" >= 1);

ALTER TABLE "rate_limit_buckets"
ADD CONSTRAINT "rate_limit_buckets_window_order"
CHECK ("expiresAt" > "windowStart");

ALTER TABLE "rate_limit_buckets"
ADD CONSTRAINT "rate_limit_buckets_key_hash_format"
CHECK ("keyHash" ~ '^[0-9a-f]{64}$');
```

Proposed folder: `prisma/migrations/<timestamp>_add_rate_limit_buckets/migration.sql`. The timestamp must sort after the latest migration folder actually present. You create and apply it.

**Technical review of the table** (kept as before, no concrete problems found):
- The unique pair is the atomic upsert target and the only lookup.
- The `expiresAt` index serves cleanup.
- The CHECKs reject malformed rows.
- One point changed: the statements no longer depend on the session time zone (§6).

## 5. Fields, indexes and constraints

| Field | Type | Meaning |
|---|---|---|
| `id` | `TEXT` | Row id. Raw inserts don't pass through Prisma's `cuid()` default, so the app supplies `crypto.randomUUID()` (Node built-in, no dependency). |
| `scope` | `"RateLimitScope"` | Which limit the row belongs to. |
| `keyHash` | `TEXT` | HMAC-SHA256 of the scope's identifiers, as 64 lowercase hex characters (§8). |
| `count` | `INTEGER` | Attempts in the current window, including the current one. Allowed when `count <= limit`. |
| `windowStart` | `TIMESTAMP(3)`, UTC | Database time of the attempt that opened the window. |
| `expiresAt` | `TIMESTAMP(3)`, UTC | `windowStart + window`. The next attempt at or after this time opens a new window. |
| `createdAt` | `TIMESTAMP(3)`, UTC | First time the key was seen; set explicitly by the statements. |
| `updatedAt` | `TIMESTAMP(3)`, UTC | Latest attempt; set explicitly by the statements. |

| Object | Purpose |
|---|---|
| `rate_limit_buckets_pkey` | Primary key (convention). |
| `rate_limit_buckets_scope_keyHash_key` | **One counter per scope and key.** The `ON CONFLICT` target that serialises concurrent updates. |
| `rate_limit_buckets_expiresAt_idx` | Bounded cleanup batches (§9). |
| `rate_limit_buckets_count_positive` | `count >= 1`. |
| `rate_limit_buckets_window_order` | `expiresAt > windowStart`. |
| `rate_limit_buckets_key_hash_format` | `keyHash` is exactly 64 lowercase hexadecimal characters. **This is a format check only.** It does not prove the value is a genuine HMAC, and on its own it can't guarantee that no personal data is stored (for example, someone could write the hex encoding of an email). The guarantee comes from the application, which must always compute HMAC-SHA256 (§8) and never pass raw identifiers to the database. |

## 6. Database clock

- PostgreSQL's `CURRENT_TIMESTAMP` (and `now()`) is the **start time of the current transaction**. Inside a longer transaction it can be noticeably older than the moment a statement runs.
- `clock_timestamp()` is the actual time, but **changes on every call**. Several calls in one statement could disagree around a window boundary, for example resetting `count` but keeping the old `expiresAt`.
- **Selected:** `statement_timestamp()`. It's the start time of the current statement, and it's the same for every use inside that statement. It's read **once**, into the proposed row's `windowStart`, `createdAt` and `updatedAt`. The update part reads it back through `EXCLUDED`, so one statement uses exactly one "now".
- **Converted to UTC explicitly:** `statement_timestamp() AT TIME ZONE 'UTC'` gives a UTC `timestamp without time zone`, matching how Prisma stores `DateTime` values. The comparisons don't depend on the database session's `TimeZone` setting.
- **What it's *not*:** the time a queued statement gets its row lock. A request waiting behind another request's lock still uses its own statement start time, normally milliseconds earlier. The difference only matters within a few milliseconds of a window boundary. There, the older time treats the bucket as **not yet expired**, so the attempt counts against the old window: the **stricter** outcome, never a bypass.
- Every instance uses the **database's** clock, never its own server clock.

## 7. Atomic counter statements (application SQL, all parameterized)

These run through Prisma's tagged-template `prisma.$queryRaw`. Every value is a bound parameter (`$1`, `$2` …); no SQL is built by string concatenation.

### 7.1 Single counter: `SIGN_IN` and `REGISTER`

```sql
INSERT INTO "rate_limit_buckets"
  ("id", "scope", "keyHash", "count", "windowStart", "expiresAt", "createdAt", "updatedAt")
SELECT $1, $2::"RateLimitScope", $3, 1, t.now, t.now + make_interval(secs => $4::int), t.now, t.now
FROM (SELECT statement_timestamp() AT TIME ZONE 'UTC' AS now) AS t
ON CONFLICT ("scope", "keyHash") DO UPDATE SET
  "count"       = CASE WHEN "rate_limit_buckets"."expiresAt" <= EXCLUDED."windowStart"
                       THEN 1 ELSE "rate_limit_buckets"."count" + 1 END,
  "windowStart" = CASE WHEN "rate_limit_buckets"."expiresAt" <= EXCLUDED."windowStart"
                       THEN EXCLUDED."windowStart" ELSE "rate_limit_buckets"."windowStart" END,
  "expiresAt"   = CASE WHEN "rate_limit_buckets"."expiresAt" <= EXCLUDED."windowStart"
                       THEN EXCLUDED."expiresAt" ELSE "rate_limit_buckets"."expiresAt" END,
  "updatedAt"   = EXCLUDED."updatedAt"
RETURNING "scope", "count", "expiresAt";
-- $1 random id · $2 scope name · $3 keyHash · $4 window seconds (900 or 3600)
```

How it behaves:
- **New key:** inserts `count = 1` with a fresh window.
- **Existing key, window open:** `count + 1`; the window doesn't move.
- **Existing key, window expired** (`expiresAt <= now`): resets to `count = 1` with a new window starting now.
- **Concurrent requests for the same key:** `INSERT … ON CONFLICT DO UPDATE` takes the row lock, so the updates run one at a time. Each sees the previous committed count, and the returned counts are consecutive (1, 2, 3 …). Exactly the first *limit* requests in a window get `count <= limit`.
- **Concurrent first-time inserts:** the unique index lets exactly one insert succeed. The others become updates of that row. There's never a duplicate row or a lost count.
- **Refused attempts** still increment `count` but never move `expiresAt`, so repeated attempts can't extend a block. The user is unblocked when the window ends.

**Sign-in: strict limit (Option A, approved).** The counter statement runs **before** the password is checked, for every syntactically valid attempt (§7.1a).
- `count <= 5`: the password is checked as usual.
- `count > 5`: the attempt is refused **without checking the password**, whether or not the password is correct. The refusal lasts until `expiresAt`.
- **Blocked sign-in response (approved):** the existing generic sign-in error is reused: "We couldn't sign you in just now. Please try again." (`lib/content/auth.ts`, `signIn.errors.error`).
  - There is **no** separate "Too many attempts" response.
  - The reply stays neutral: it doesn't say whether the account exists, whether the password was right, or that a limit was reached. That avoids account enumeration.
  - No application-code change is needed in `lib/auth/actions.ts` or `lib/content/auth.ts`. When the rate-limit check inside `authorize()` throws an ordinary error, Auth.js reports it as a non-credentials `AuthError`, and `signInWithPassword` already maps that to this message.
  - A direct POST to the Auth.js credentials endpoint gets Auth.js's own generic error redirect.
  - The same message is used when the counter can't be checked (fail closed, §11).
- Successful attempts count toward the 5 like any other. This behaviour must not be loosened in the implementation (for example, by not counting correct passwords) without your approval.
- A successful sign-in then clears the matching bucket (D6, §7.3; P5 closed and approved).

### 7.1a Sign-in credential validation (approved in revision 4)

Only **syntactically valid** credentials count toward `SIGN_IN`. "Syntactically valid" means they pass the **existing** validation rules unchanged: `loginSchema` in `schemas/auth.schema.ts`. No new validation rules are introduced. As written today, those rules are:
- email: a string, trimmed, valid email format, at most 254 characters;
- password: a string, at least 1 and at most 128 characters.

Required sequence in `authorize()`:
1. Validate the submitted credentials with `loginSchema`, as `auth.ts` already does.
2. Missing or syntactically invalid credentials: reject **without** touching the counter.
3. Valid credentials: increment and read the matching normalized email + IP `SIGN_IN` counter (§7.1 statement).
4. Limit exceeded (`count > 5`): reject **before** password verification.
5. Otherwise: verify the password as today.

| Submitted | Counted? |
|---|---|
| Valid email + incorrect password | Yes |
| Valid email + correct password | Yes |
| Empty password | No |
| Invalid email format | No |
| Missing email or missing credentials | No |

Notes:
- **The existing `loginSchema` stays authoritative.** It isn't changed, and no validation rules are added for rate limiting.
- **Consequence (approved):** a password longer than 128 characters is rejected by the existing schema (`.max(128)`), so it does **not** increment the sign-in counter. The same applies to anything else the existing schema rejects.
- The site's sign-in form already validates with `loginSchema` before calling Auth.js (`lib/auth/actions.ts` lines 28–29), so invalid input from the form never reaches `authorize()`. Direct POSTs to the Auth.js credentials endpoint are validated by the same schema inside `authorize()` (`auth.ts` lines 22–26).
- Valid-format attempts for **unknown, unverified or inactive** accounts are counted like any other valid attempt, because the counter runs before the account lookup and password check. This avoids revealing which emails are registered.

### 7.2 Resend: two sequential upserts in one explicit transaction

The two resend counters are updated by **two separate single-counter statements** (the §7.1 statement, with the scope fixed in the SQL text) inside **one explicit transaction**. They always run in this order: **email counter first, IP counter second**.

```ts
// Application code (illustrative only; written during implementation, not now)
const [emailRow, ipRow] = await prisma.$transaction(async (tx) => {
  const email = await tx.$queryRaw`<§7.1 statement, scope 'RESEND_VERIFICATION',    key = emailKeyHash, window 3600>`
  const ip    = await tx.$queryRaw`<§7.1 statement, scope 'RESEND_VERIFICATION_IP', key = ipKeyHash,    window 3600>`
  return [email[0], ip[0]]
})
// Decide only after the transaction has committed.
```

- **Both or neither.** Both increments commit together or roll back together. If either statement or the commit fails, PostgreSQL rolls back the whole transaction: no partial counter update remains, no email is sent, and the request fails closed (503, §11).
- **Locks and ordering.**
  - Each upsert holds its row lock until the transaction ends.
  - Every resend request takes the email row first and the IP row second. So two requests that share both rows wait in the same order, and no lock cycle can form between resend requests.
  - The transaction is kept short: two statements, with no email sending or other I/O inside it.
- **Clock:** each statement takes its own `statement_timestamp()` (§6), and each counter keeps its own window.
- **Decision rule, applied after commit:** send only if the email count is ≤ 3 **and** the IP count is ≤ 10; otherwise send nothing. The user always sees the same neutral reply.
- **Both attempts are always counted**, even when one limit is already exceeded. For example, with the email counter at 3 and the IP counter at 4, the next request moves them to 4 and 5: refused, both counted. This is simpler, gives an attacker nothing to probe, and errs on the strict side.
- **Order of operations:**
  1. Run the transaction.
  2. Decide.
  3. Only if allowed, look up the account. Send only for an existing, unverified account; replace its unused tokens with a new one.
  4. Reply neutrally.

  The limits run **before** the account lookup, so unknown, verified and unverified addresses go through the same steps.
- **Adapter support:** interactive transactions through the Neon adapter are already used by the Stage 6 cart merge (`lib/cart/cart-merge.ts`). This specific two-upsert transaction still has to be tested with the actual adapter on an authorized throwaway database (**P4, §16**).

### 7.2-old (revision 2): withdrawn

Revision 2 proposed one statement inserting two `VALUES` rows. **It is withdrawn and must not be implemented.** The order in which a multi-row `INSERT` takes its row locks was assumed, not documented, so it is replaced by the explicit transaction in §7.2.

### 7.3 Sign-in clearing after success (D6, approved; P5 closed)

```sql
DELETE FROM "rate_limit_buckets" WHERE "scope" = 'SIGN_IN' AND "keyHash" = $1;
-- $1 = the keyHash of the email + IP that just authenticated successfully
```

- Runs only after successful authentication of that email. It deletes **only** the matching normalized email + IP `SIGN_IN` row, and never touches other scopes, emails or IPs.
- **Approved together with Option A (P5 closed):**
  - a successful sign-in resets that email + IP bucket, so its five-attempt budget starts again;
  - clearing can only follow an attempt that was **within** the limit (`count <= 5`) and had the correct password;
  - failed attempts and blocked attempts **never** clear a counter. An attempt refused by the limit never reaches the password check, so a blocked user stays blocked, even with the correct password, until `expiresAt`.
- **Concurrency (known and accepted):**
  - If another attempt for the same key is in flight, the delete and that attempt's upsert serialise on the row lock.
  - If the delete runs first, the other attempt creates a new row (`count = 1`).
  - If the upsert runs first, the delete removes the row, including that attempt's count.

  Either way, an in-flight attempt for the same email and IP can race with the clearing, and its increment may be removed. Only attempts racing with a successful sign-in for that same email and IP are forgotten. An attacker would need the account's password to cause it, so the effect is negligible.
- **Failure handling:** clearing is best-effort. If the delete fails, the user is still signed in, and only the error type is logged. The bucket expires on its own.

## 8. Key derivation and hashing (D2)

- **Derived key:** `rateLimitKey = HKDF-SHA256(ikm = AUTH_SECRET, salt = "beehills", info = "beehills/rate-limit/hmac-key/v1", length = 32 bytes)`, using Node's built-in `crypto.hkdfSync`, with no dependency.
  - **Domain separation:** the `info` string is unique to this purpose, so the derived key is unrelated to Auth.js's own keys from the same secret (Auth.js uses its own HKDF info strings).
  - **The raw `AUTH_SECRET` is never used directly as the HMAC key**, and neither the secret nor the derived key is stored or logged.
- **Hash:** `keyHash = hex(HMAC-SHA256(rateLimitKey, JSON.stringify(["v1", scope, ...parts])))`.
  - The parts are encoded as a JSON array, which is unambiguous: an email may legally contain `|`, so a delimiter-joined string could produce the same input for two different email+IP pairs.
  - The scope is included, so the same email or IP gives different hashes in different scopes.
- **Normalization:**
  - **email:** trimmed and lowercased, the same rule as `users.emailNormalized`;
  - **IP:** an IPv4 address stays dotted-decimal; an IPv4-mapped IPv6 address (`::ffff:a.b.c.d`) becomes `a.b.c.d`; other IPv6 addresses are written in lowercase canonical form.
- **Rotation:** changing `AUTH_SECRET` changes the derived key. Every existing `keyHash` then stops matching, which means **all current rate-limit buckets are effectively reset**, and the old rows are removed by cleanup. Rotating `AUTH_SECRET` also signs every user out (Auth.js), so plan rotations deliberately.
- **Raw identifiers:** the application must never pass a raw email, IP address or secret into any rate-limit SQL. Only the 64-hex `keyHash` (§5) is passed.

## 9. Cleanup (D3): bounded, best-effort

```sql
DELETE FROM "rate_limit_buckets"
WHERE "id" IN (
  SELECT "id" FROM "rate_limit_buckets"
  WHERE "expiresAt" < (statement_timestamp() AT TIME ZONE 'UTC') - INTERVAL '1 day'
  ORDER BY "expiresAt"
  LIMIT $1                 -- batch size, proposed 500
  FOR UPDATE SKIP LOCKED
);
```

- **Trigger:** on about **1% of rate-limit checks**, chosen at random, run **one batch**. Only rows that expired **more than a day ago** are deleted, which keeps a short history for diagnosing abuse.
- **Bounded:** `LIMIT` caps each batch, so a delete never becomes a long table-wide operation. Repeated triggers clear any backlog over time.
- **Never in the way:**
  - The cleanup runs **after** the rate-limit decision. It's scheduled with Next.js `after()`, so it doesn't delay the response.
  - Its errors are swallowed; only the error type is logged.
  - `SKIP LOCKED` means it never waits for, or blocks, a row that a live request is updating.
- **Race:** if cleanup deletes an expired row just before an attempt for that key, the attempt simply inserts a fresh row. That's the same result as the in-statement reset (`count = 1`).

## 10. Client IP (D4)

- **Arbitrary forwarding headers are never trusted.** `x-forwarded-for` and similar headers can be sent by any client and are used only where the platform is confirmed to overwrite them.
- **Proposed source on Netlify: `x-nf-client-connection-ip`. This is UNVERIFIED (P1, §16).** It isn't treated as trusted until a test on a deployed Netlify staging or preview environment confirms it (checklist §H). Until then, **no header is configured as trusted**.
- **The P1 test is behaviour-only (approved):**
  - **No exposure of header values:** no application diagnostic endpoint is created, and actual IP or header values are never shown in the UI or written to logs. Only outcomes are observed: HTTP status, the neutral message, and whether a request was allowed or refused.
  - **What it must show:**
    1. **Separate identities:** requests from different client IPs are counted separately. One client reaching a limit doesn't block another.
    2. **Only the trusted header is used:** forged `x-nf-client-connection-ip`, `x-forwarded-for` or similar headers sent by the client don't create a new identity and don't escape a limit.
    3. **Fail closed:** when the trusted IP isn't available, the IP-based checks are refused (§11), not run under a shared or guessed identity.
  - **P1 stays blocked** until a Netlify staging or preview deployment exists.
- **No substitution:** `x-forwarded-for` or any other forwarded header is **not** used as a substitute while the Netlify header is unverified. Another header could only be considered after the same deployed test proves the platform overwrites it, and only with your approval. The trusted header name is a single configuration point in the code.
- **Consequence while P1 is pending:** with no trusted header configured, a production deployment refuses every check that needs an IP (`SIGN_IN`, `REGISTER`, `RESEND_VERIFICATION_IP`) with the fail-closed response below. That would block sign-in, registration and resend, so **P1 must be resolved before these limits go to production.**
- **No trustworthy IP:**
  - **Production:** the check **fails closed** with the 503 "temporarily unavailable" response (§11), and a configuration warning is logged (no header values). This makes a misconfigured header visible immediately instead of silently merging every visitor into one bucket.
  - **Local development and tests** (`NODE_ENV !== "production"`): the fixed placeholder `"local-dev"` is used as the IP part, so the limits can still be exercised. It's never active in production.
- **Where the IP is read:**
  - registration and resend: from the request headers in their route handlers;
  - sign-in: inside Auth.js `authorize(credentials, request)`, from the request Auth.js passes in. That covers both the site's sign-in form and direct POSTs to the public Auth.js credentials endpoint, so the limit can't be bypassed.
    - **Integration test pending (P2, §16):** it isn't yet proven in BeeHills that the `request` passed to `authorize()` carries the client's headers on both paths, including the site's server-action sign-in.

## 11. Database outage (D5): fail closed for all four scopes

If the counter statement fails (connection error, timeout, constraint error), the request is **refused**. There's no in-memory or skip-the-check fallback.

| Scope | Response when the rate-limit statement fails |
|---|---|
| `REGISTER` | HTTP **503** with "We couldn't create your account just now. Please try again." No user is created. |
| `RESEND_VERIFICATION` / `_IP` | HTTP **503** with a neutral "Please try again later." No email is sent. The explicit transaction (§7.2) rolls back, so neither counter changed. |
| `SIGN_IN` | Sign-in refused with the existing temporary message, "We couldn't sign you in just now. Please try again." The password is not checked. (Auth.js's credentials flow can't return a custom 503 status from `authorize()`, so the form shows this message.) |

Only the error type is logged.

## 12. Fixed window (D1)

- **Fixed windows, anchored at the first attempt of each window**, not a rolling window.
- **Boundary burst:** a window opens at an attempt and lasts exactly 900 or 3600 seconds. Attempts at the very end of one window and the start of the next fall in different windows. So in a short span around a boundary, up to **2 × limit − 1** attempts can be allowed:

  | Scope | Most allowed around a boundary |
  |---|---|
  | `SIGN_IN` | 9 |
  | `REGISTER` | 9 |
  | `RESEND_VERIFICATION` | 5 |
  | `RESEND_VERIFICATION_IP` | 19 |

  This is accepted for D1. A rolling window would remove it, at the cost of more rows or more complex SQL.

## 13. Example records (illustrative hashes, UTC)

**`SIGN_IN`**: key `HMAC(k, ["v1","SIGN_IN","asha@example.com","203.0.113.7"])`, window 900 s.

| Time | `count` / `windowStart` / `expiresAt` after the statement | Result |
|---|---|---|
| 10:00:00 attempt 1 | 1 / 10:00:00 / 10:15:00 | allowed |
| 10:01–10:04 attempts 2–5 | 5 / 10:00:00 / 10:15:00 | allowed |
| 10:05 attempt 6 | 6 / 10:00:00 / 10:15:00 | refused: "We couldn't sign you in just now. Please try again." |
| 10:06 correct password | refused, count 7 (the limit is checked before the password) | refused |
| 10:16 attempt | reset: 1 / 10:16:00 / 10:31:00 | allowed; success then deletes the row |
| any time: empty password or invalid email format | unchanged (no statement runs) | rejected, not counted (§7.1a) |

**`REGISTER`**: key `HMAC(k, ["v1","REGISTER","203.0.113.7"])`, window 3600 s.

```text
scope    | count | windowStart         | expiresAt
REGISTER | 5     | 2026-11-21 09:30:00 | 2026-11-21 10:30:00   5th request: allowed
REGISTER | 6     | 2026-11-21 09:30:00 | 2026-11-21 10:30:00   6th request at 09:58: HTTP 429
```

**Resend**: email key `HMAC(k, ["v1","RESEND_VERIFICATION","asha@example.com"])` and IP key `HMAC(k, ["v1","RESEND_VERIFICATION_IP","203.0.113.7"])`. One transaction (§7.2) returns both rows, email counter first:

```text
request | RESEND_VERIFICATION.count | RESEND_VERIFICATION_IP.count | email sent?
1       | 1                         | 1                            | yes (if an unverified account exists)
2       | 2                         | 2                            | yes
3       | 3                         | 3                            | yes
4       | 4  (over 3)               | 4                            | no; same neutral reply
--- same IP, other addresses b@…, c@… … ---
… 10th IP request | (that address) 1  | 10                         | yes
11th IP request   | (new address) 1   | 11 (over 10)               | no; same neutral reply
```

A nonexistent or already-verified address produces exactly the same rows and the same reply, but never an email.

## 14. Testing guidance (for implementation, run only on a throwaway database you have authorized)

| Area | What the tests prove |
|---|---|
| Concurrent requests, same key | N parallel attempts return counts 1…N, exactly *limit* are allowed, and there's one row. |
| Concurrent first-time inserts | Parallel first attempts for a new key create exactly one row with `count = N`. |
| Expired bucket reset | After `expiresAt` (set in the past by the test), the next attempt returns `count = 1` and a new window. |
| Fixed-window boundary | Attempts just before and just after `expiresAt` are counted in separate windows; the burst is bounded at 2 × limit − 1. |
| Resend, both limits | One explicit transaction updates the email counter then the IP counter; the email is sent only when both are within limit. |
| Resend transaction order | Concurrent resend requests sharing both rows complete without deadlock (email row locked first in every request). |
| One limit exceeded | Email over and IP under (and vice versa): no email, neutral reply, **both** counters incremented. |
| Atomicity | A forced failure after the email upsert, before commit (test-only), leaves **both** counters unchanged. |
| Strict sign-in (Option A) | Attempts 1–5 are checked normally. The 6th attempt in the window, **with the correct password**, is refused without a password check. Sign-in works again only after `expiresAt`. |
| Credential validation (§7.1a) | Valid email with a wrong or a correct password is counted. Empty password, invalid email format and missing email or credentials are rejected with no row created or changed. Tested through both the form and direct credentials POSTs. |
| Auth.js integration (P2) | `authorize(credentials, request)` receives the client IP header through both the server-action form and direct credentials POSTs. |
| Adapter compatibility (P4) | Every statement in §7 and §9, and the §7.2 transaction, run correctly through the actual Neon adapter (`@prisma/adapter-neon`) against an authorized throwaway PostgreSQL database. |
| Database outage (fail closed) | With the database unreachable: registration and resend return 503, sign-in shows the temporary message, no user is created, no email is sent. |
| Sign-in success clearing | A success deletes only the matching email+IP `SIGN_IN` row; other emails, IPs and scopes are untouched; failed and blocked attempts never clear; parallel attempts during the delete behave as in §7.3. |
| Sign-in bypass | Direct POSTs to the Auth.js credentials endpoint are limited the same as the form. |
| Cleanup batches | With more expired rows than the batch size, one run deletes exactly the batch size, oldest first. Rows expired under a day ago and live rows stay. Locked rows are skipped. Cleanup errors never change the rate-limit decision. |
| IP handling | Forged headers don't change the key; in production mode, no trusted IP gives 503 (and the neutral sign-in message for sign-in); in development mode, `"local-dev"` is used. Tests assert on outcomes only, never on logged header values. |
| Blocked sign-in response | The 6th attempt in a window shows exactly "We couldn't sign you in just now. Please try again.", whether the password was right or wrong; no "too many attempts" wording appears. |
| Over-long password | A 129-character password is rejected by `loginSchema` and leaves the counter unchanged. |
| No raw identifiers or secrets | The table contains only 64-hex `keyHash` values; dev and production logs contain no email, IP, `keyHash`, `AUTH_SECRET`, derived key, password or token. |
| Hashing | The same inputs give a stable hash; different scopes give different hashes; emails containing `|` don't collide. |

## 15. Decisions (approved, revision 4 baseline)

| # | Decision |
|---|---|
| D1 | Fixed window anchored at the first attempt; boundary burst documented (§12). |
| D2 | HKDF-derived HMAC key from `AUTH_SECRET` with domain separation; rotation resets buckets (§8). |
| D3 | About 1% opportunistic cleanup, 1-day grace, bounded batches, best-effort (§9). |
| D4 | Only a header verified on the deployed Netlify runtime is trusted; production fails closed without it; development uses `"local-dev"` (§10). |
| D5 | Fail closed for all four scopes: 503 for the APIs, the temporary message for sign-in (§11). |
| Option A | **Strict sign-in limit (approved):** 5 attempts per 15-minute fixed window per normalized email + IP; every syntactically valid attempt counts, including correct passwords; the counter is checked before the password; once reached, every later attempt is refused, including the correct password, until the window expires (§7.1). |
| Credential validation | **Approved in revision 4:** only credentials that pass the existing `loginSchema` are counted; missing or invalid credentials are rejected without incrementing (§7.1a). |
| D6 | **Approved together with Option A (P5 closed):** after successful authentication, delete only the matching normalized email + IP `SIGN_IN` bucket; failed or blocked attempts never clear a counter; the in-flight race is accepted (§7.3). |
| D7 | The verification-link endpoint isn't rate-limited in this stage; token expiry and one-time use unchanged. |
| D8 | PostgreSQL enum. Any future scope needs a migration (`ALTER TYPE "RateLimitScope" ADD VALUE …`) that you perform. |

## 16. Pending verification (not assumed)

Source-inspection findings for P1–P4 are in `verification/p1-p4-read-only-inspection.md`. **None of these tests has been performed, and none has passed.**

| # | Item | Status | How it gets resolved |
|---|---|---|---|
| **P1** | Trusted Netlify client IP header (`x-nf-client-connection-ip`) | **Blocked.** Unverified and not trusted. There's no Netlify configuration or deployment yet. | A behaviour-only test on a deployed Netlify staging or preview environment you configure (§10, checklist §H): separate identities per client IP, only the trusted header used, fail closed without it. No diagnostic endpoint and no header values in the UI or logs. No forwarded-header substitute in the meantime. Blocks production use of the IP-based limits. |
| **P2** | Auth.js request and header behaviour in `authorize(credentials, request)` | **Partially confirmed by source inspection.** Runtime test pending. | Integration test during implementation on an authorized throwaway database, through both the server-action form and direct credentials POSTs. If it fails, I'll stop and report before changing the approach. |
| **P3** | Next.js `after()` on Netlify (cleanup) | **Framework support inspected.** Deployed platform test pending. | Checked on a deployed Netlify staging or preview environment. Until verified, cleanup is unproven in production; it doesn't affect rate-limit decisions either way. |
| **P4** | Prisma Neon adapter compatibility | **Partially confirmed by source inspection.** Integration test on an authorized throwaway PostgreSQL database pending. | Tested with `@prisma/adapter-neon` against an **authorized throwaway PostgreSQL** database: §7.1, the §7.2 transaction, §7.3 and §9. |
| **P5** | D6 clear-after-success together with Option A | **Approved and closed** (revision 4) | §7.3. |

### Implementation details noted by the P1–P4 inspection (not design changes)

These came up in the source inspection. They don't change the approved design.
- **Message shown for a sign-in blocked by the limit: decided.** The existing "We couldn't sign you in just now. Please try again." is reused, with no separate "Too many attempts" response and no application-code change (§7.1).
- **P1 test method: decided.** Behaviour-only on a deployed Netlify staging or preview environment, with no diagnostic endpoint and no header values in the UI or logs (§10, checklist §H).
- **Passwords over 128 characters: decided.** They are rejected by the unchanged `loginSchema` and don't increment the counter (§7.1a).
- **Still needs your action — Auth.js host trust on Netlify.** `AUTH_URL` or `AUTH_TRUST_HOST` must be set in the Netlify environment, or Auth.js sign-in fails there regardless of rate limiting. This is a deployment setting for you; `.env` wasn't inspected.
