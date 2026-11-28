# Rate-limit table: your review and setup checklist (revision 4)

**Every step here is for you to perform. Claude doesn't run any of them** (database ownership rule).

- Design: `rate-limit-database-proposal.md`, **revision 4, the approved design baseline**:
  - four scopes;
  - D1–D8, the strict sign-in limit (Option A) and the credential-validation policy;
  - P5 closed: D6 clearing is approved with Option A;
  - pending items P1–P4 only, in its §16.
- **Design approval isn't implementation authorization.** Implementation starts only after you finish this checklist, confirm your database setup, and separately authorize implementation and throwaway-database testing (§J).
- Closed documentation decisions:
  - a blocked sign-in reuses "We couldn't sign you in just now", with no "Too many attempts" response;
  - the P1 test is behaviour-only (§H);
  - passwords over 128 characters aren't counted, because the unchanged `loginSchema` rejects them.
- Revision 4 changes no SQL in this checklist. The table, constraints and smoke-test statements are the same as revision 3.
- Commands are for **PowerShell** in `G:\Freelance\BeeHills\beehills\main`.
- The Prisma config file is **`prisma7.config.ts`**, so every Prisma command passes `--config prisma7.config.ts`.

## Before every database operation: check `DIRECT_URL`

`prisma7.config.ts` connects to whatever **`DIRECT_URL`** holds. It's loaded from `.env`, but a `DIRECT_URL` already set in your shell takes precedence. **Run this before every step that touches a database.** It prints the host and database name only, never the password:

```powershell
$u = if ($env:DIRECT_URL) { $env:DIRECT_URL } else { ((Get-Content .env | Select-String '^DIRECT_URL=').Line -replace '^DIRECT_URL=','').Trim('"') }
$m = [uri]$u; "DIRECT_URL -> host: $($m.Host)  database: $($m.AbsolutePath.TrimStart('/'))"
```

Continue only if it shows the database you intend: the **Neon branch** for §D–§F, production only in §G.

---

## A. Review (no database)
1. Read the proposal, especially:
   - §1 (four limits);
   - §6 (clock);
   - §7 (atomic statements and the resend statement);
   - §8 (key derivation);
   - §10 (IP);
   - §11 (fail closed);
   - §12 (boundary burst).
2. Decisions D1–D8, Option A and the credential-validation policy are approved (proposal §15). Review the pending items P1–P4 (§I below; proposal §16).
3. **Use a Neon branch for initial verification.** In the Neon console, create a branch from your main database, then point `DIRECT_URL` at that branch, in your shell or `.env`, for §D–§F.

## B. Update the Prisma schema (files only)
4. Keep a copy for comparison:
   ```powershell
   Copy-Item prisma\schema.prisma G:\Freelance\BeeHills\schema.before-rate-limit.prisma
   ```
5. Add the `RateLimitScope` enum, with **four** values, and the `RateLimitBucket` model exactly as in proposal §3.
6. Format and validate:
   ```powershell
   npx prisma format --config prisma7.config.ts
   npx prisma validate --config prisma7.config.ts
   ```
   **Expected:** `The schema at prisma\schema.prisma is valid 🚀`.
7. Compare the generated SQL with proposal §4. This compares two files; no database is involved:
   ```powershell
   npx prisma migrate diff --from-schema G:\Freelance\BeeHills\schema.before-rate-limit.prisma --to-schema prisma\schema.prisma --script --config prisma7.config.ts
   ```
   **Expected:**
   - `CREATE TYPE "RateLimitScope" AS ENUM ('SIGN_IN', 'REGISTER', 'RESEND_VERIFICATION', 'RESEND_VERIFICATION_IP');`
   - `CREATE TABLE "rate_limit_buckets" …`
   - the unique index `rate_limit_buckets_scope_keyHash_key`
   - the index `rate_limit_buckets_expiresAt_idx`

   Nothing else: no `ALTER` or `DROP` of existing objects. The CHECK constraints won't appear, because Prisma doesn't model them; they're added in step 9.

## C. Create the migration file (files only)
8. List the existing migration folders. **Don't assume how many there are:**
   ```powershell
   Get-ChildItem prisma\migrations -Directory | Sort-Object Name | Select-Object -ExpandProperty Name
   ```
   Choose a timestamp that sorts **after the last folder listed**, then create the folder (example name):
   ```powershell
   New-Item -ItemType Directory prisma\migrations\20261121120000_add_rate_limit_buckets
   ```
9. In it, create `migration.sql` with **the whole SQL block from proposal §4**: the enum with four values, the table, two indexes and three CHECK constraints.

## D. Apply to the Neon branch
10. **Check `DIRECT_URL`** (top of this document). It must be the branch.
11. Check the actual migration status. **Don't assume any number of applied migrations;** read what's reported:
    ```powershell
    npx prisma migrate status --config prisma7.config.ts
    ```
    **Expected:**
    - every folder from step 8 is reported as applied, **except** the new `…_add_rate_limit_buckets`, which is listed as not yet applied;
    - no drift or failed-migration warnings.

    If anything else is pending or failed, **stop** and resolve that first.
12. Apply:
    ```powershell
    npx prisma migrate deploy --config prisma7.config.ts
    ```
    **Expected:** `Applying migration <timestamp>_add_rate_limit_buckets` … `All migrations have been successfully applied.`
13. Regenerate the client (files only):
    ```powershell
    npx prisma generate --config prisma7.config.ts
    ```
14. **Check `DIRECT_URL` again,** then confirm the database matches the schema:
    ```powershell
    npx prisma migrate diff --from-config-datasource --to-schema prisma\schema.prisma --script --exit-code --config prisma7.config.ts
    ```
    **Expected:** an empty migration and exit code **0**. Exit code 2 means a difference; send me the output.

## E. Verify the structure (read-only SQL on the branch)
Run these in the Neon SQL editor or `psql`, connected to **the branch**.

15. Columns:
    ```sql
    SELECT column_name, data_type, is_nullable, column_default
    FROM information_schema.columns
    WHERE table_name = 'rate_limit_buckets'
    ORDER BY ordinal_position;
    ```
    **Expected:** 8 rows, all `is_nullable = NO`:
    - `id` (text)
    - `scope` (USER-DEFINED)
    - `keyHash` (text)
    - `count` (integer)
    - `windowStart`, `expiresAt`, `createdAt` and `updatedAt` (timestamp without time zone); only `createdAt` has the default `CURRENT_TIMESTAMP`
16. Indexes:
    ```sql
    SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'rate_limit_buckets' ORDER BY indexname;
    ```
    **Expected:** `rate_limit_buckets_expiresAt_idx` on `("expiresAt")`; `rate_limit_buckets_pkey` (unique, `id`); `rate_limit_buckets_scope_keyHash_key` (unique, `scope, "keyHash"`).
17. Constraints:
    ```sql
    SELECT conname, pg_get_constraintdef(oid) FROM pg_constraint
    WHERE conrelid = '"rate_limit_buckets"'::regclass ORDER BY conname;
    ```
    **Expected (4):**
    - `…_count_positive`: `CHECK ((count >= 1))`
    - `…_key_hash_format`: `CHECK (("keyHash" ~ '^[0-9a-f]{64}$'::text))`
    - `…_pkey`: `PRIMARY KEY (id)`
    - `…_window_order`: `CHECK (("expiresAt" > "windowStart"))`
18. Enum:
    ```sql
    SELECT enum_range(NULL::"RateLimitScope");
    ```
    **Expected:** `{SIGN_IN,REGISTER,RESEND_VERIFICATION,RESEND_VERIFICATION_IP}`.
19. Clock functions behave as the proposal assumes:
    ```sql
    SELECT statement_timestamp() AT TIME ZONE 'UTC' AS now_utc, current_setting('TimeZone') AS session_tz;
    ```
    **Expected:** `now_utc` is the current UTC time. `session_tz` is informational only; the statements no longer depend on it.

## F. Smoke test on the branch (rolled back; checks its own records only)

Every `INSERT` below has its **own unique primary key** (`smoke-sign-1`, `smoke-sign-2` …). The repeated inserts share the same `(scope, keyHash)`, so the second and later ones exercise the upsert (`ON CONFLICT … DO UPDATE`), not a primary-key clash. The marker hashes `eeee…` and `dddd…` are values a real HMAC is practically impossible to produce.

20. **Check `DIRECT_URL`** (the branch). Then run this whole block in one session:
    ```sql
    BEGIN;

    -- (a) first attempt → count 1
    INSERT INTO "rate_limit_buckets" ("id","scope","keyHash","count","windowStart","expiresAt","createdAt","updatedAt")
    SELECT 'smoke-sign-1', 'SIGN_IN'::"RateLimitScope", repeat('e',64), 1, t.now, t.now + make_interval(secs => 900), t.now, t.now
    FROM (SELECT statement_timestamp() AT TIME ZONE 'UTC' AS now) AS t
    ON CONFLICT ("scope","keyHash") DO UPDATE SET
      "count"       = CASE WHEN "rate_limit_buckets"."expiresAt" <= EXCLUDED."windowStart" THEN 1 ELSE "rate_limit_buckets"."count" + 1 END,
      "windowStart" = CASE WHEN "rate_limit_buckets"."expiresAt" <= EXCLUDED."windowStart" THEN EXCLUDED."windowStart" ELSE "rate_limit_buckets"."windowStart" END,
      "expiresAt"   = CASE WHEN "rate_limit_buckets"."expiresAt" <= EXCLUDED."windowStart" THEN EXCLUDED."expiresAt" ELSE "rate_limit_buckets"."expiresAt" END,
      "updatedAt"   = EXCLUDED."updatedAt"
    RETURNING "id","scope","count","expiresAt";

    -- (b) same (scope, keyHash), NEW id → upsert: count 2, same expiresAt, id still 'smoke-sign-1'
    INSERT INTO "rate_limit_buckets" ("id","scope","keyHash","count","windowStart","expiresAt","createdAt","updatedAt")
    SELECT 'smoke-sign-2', 'SIGN_IN'::"RateLimitScope", repeat('e',64), 1, t.now, t.now + make_interval(secs => 900), t.now, t.now
    FROM (SELECT statement_timestamp() AT TIME ZONE 'UTC' AS now) AS t
    ON CONFLICT ("scope","keyHash") DO UPDATE SET
      "count"       = CASE WHEN "rate_limit_buckets"."expiresAt" <= EXCLUDED."windowStart" THEN 1 ELSE "rate_limit_buckets"."count" + 1 END,
      "windowStart" = CASE WHEN "rate_limit_buckets"."expiresAt" <= EXCLUDED."windowStart" THEN EXCLUDED."windowStart" ELSE "rate_limit_buckets"."windowStart" END,
      "expiresAt"   = CASE WHEN "rate_limit_buckets"."expiresAt" <= EXCLUDED."windowStart" THEN EXCLUDED."expiresAt" ELSE "rate_limit_buckets"."expiresAt" END,
      "updatedAt"   = EXCLUDED."updatedAt"
    RETURNING "id","scope","count","expiresAt";

    -- (c) force the window into the past
    UPDATE "rate_limit_buckets"
    SET "windowStart" = "windowStart" - interval '2 hours', "expiresAt" = "expiresAt" - interval '2 hours'
    WHERE "scope" = 'SIGN_IN' AND "keyHash" = repeat('e',64);

    -- (d) same (scope, keyHash), NEW id → expired-window reset: count 1, NEW expiresAt
    INSERT INTO "rate_limit_buckets" ("id","scope","keyHash","count","windowStart","expiresAt","createdAt","updatedAt")
    SELECT 'smoke-sign-3', 'SIGN_IN'::"RateLimitScope", repeat('e',64), 1, t.now, t.now + make_interval(secs => 900), t.now, t.now
    FROM (SELECT statement_timestamp() AT TIME ZONE 'UTC' AS now) AS t
    ON CONFLICT ("scope","keyHash") DO UPDATE SET
      "count"       = CASE WHEN "rate_limit_buckets"."expiresAt" <= EXCLUDED."windowStart" THEN 1 ELSE "rate_limit_buckets"."count" + 1 END,
      "windowStart" = CASE WHEN "rate_limit_buckets"."expiresAt" <= EXCLUDED."windowStart" THEN EXCLUDED."windowStart" ELSE "rate_limit_buckets"."windowStart" END,
      "expiresAt"   = CASE WHEN "rate_limit_buckets"."expiresAt" <= EXCLUDED."windowStart" THEN EXCLUDED."expiresAt" ELSE "rate_limit_buckets"."expiresAt" END,
      "updatedAt"   = EXCLUDED."updatedAt"
    RETURNING "id","scope","count","expiresAt";

    -- (e) resend: two sequential upserts in this same transaction, email counter FIRST, IP counter SECOND
    INSERT INTO "rate_limit_buckets" ("id","scope","keyHash","count","windowStart","expiresAt","createdAt","updatedAt")
    SELECT 'smoke-resend-email-1', 'RESEND_VERIFICATION'::"RateLimitScope", repeat('d',64), 1, t.now, t.now + make_interval(secs => 3600), t.now, t.now
    FROM (SELECT statement_timestamp() AT TIME ZONE 'UTC' AS now) AS t
    ON CONFLICT ("scope","keyHash") DO UPDATE SET
      "count"       = CASE WHEN "rate_limit_buckets"."expiresAt" <= EXCLUDED."windowStart" THEN 1 ELSE "rate_limit_buckets"."count" + 1 END,
      "windowStart" = CASE WHEN "rate_limit_buckets"."expiresAt" <= EXCLUDED."windowStart" THEN EXCLUDED."windowStart" ELSE "rate_limit_buckets"."windowStart" END,
      "expiresAt"   = CASE WHEN "rate_limit_buckets"."expiresAt" <= EXCLUDED."windowStart" THEN EXCLUDED."expiresAt" ELSE "rate_limit_buckets"."expiresAt" END,
      "updatedAt"   = EXCLUDED."updatedAt"
    RETURNING "id","scope","count","expiresAt";

    INSERT INTO "rate_limit_buckets" ("id","scope","keyHash","count","windowStart","expiresAt","createdAt","updatedAt")
    SELECT 'smoke-resend-ip-1', 'RESEND_VERIFICATION_IP'::"RateLimitScope", repeat('d',64), 1, t.now, t.now + make_interval(secs => 3600), t.now, t.now
    FROM (SELECT statement_timestamp() AT TIME ZONE 'UTC' AS now) AS t
    ON CONFLICT ("scope","keyHash") DO UPDATE SET
      "count"       = CASE WHEN "rate_limit_buckets"."expiresAt" <= EXCLUDED."windowStart" THEN 1 ELSE "rate_limit_buckets"."count" + 1 END,
      "windowStart" = CASE WHEN "rate_limit_buckets"."expiresAt" <= EXCLUDED."windowStart" THEN EXCLUDED."windowStart" ELSE "rate_limit_buckets"."windowStart" END,
      "expiresAt"   = CASE WHEN "rate_limit_buckets"."expiresAt" <= EXCLUDED."windowStart" THEN EXCLUDED."expiresAt" ELSE "rate_limit_buckets"."expiresAt" END,
      "updatedAt"   = EXCLUDED."updatedAt"
    RETURNING "id","scope","count","expiresAt";

    -- (f) inside the transaction: exactly three marker rows exist
    SELECT "id","scope","count" FROM "rate_limit_buckets"
    WHERE "keyHash" IN (repeat('e',64), repeat('d',64)) ORDER BY "scope";

    ROLLBACK;
    ```
    **Expected inside the block:**

    | Step | Expected |
    |---|---|
    | (a) | `id = smoke-sign-1`, `count = 1` |
    | (b) | `id = smoke-sign-1` (the existing row was updated, so the new id wasn't used), `count = 2`, **same** `expiresAt` as (a) |
    | (d) | `id = smoke-sign-1`, `count = 1`, **new** `expiresAt` about 15 minutes after now |
    | (e) | email row `smoke-resend-email-1` with `count = 1`, then IP row `smoke-resend-ip-1` with `count = 1` |
    | (f) | three rows: `SIGN_IN` (count 1), `RESEND_VERIFICATION` (1), `RESEND_VERIFICATION_IP` (1) |
21. **Confirm the smoke-test records are gone after the rollback.** This checks only the test's own ids and marker hashes, not whether the whole table is empty:
    ```sql
    SELECT count(*) FROM "rate_limit_buckets"
    WHERE "keyHash" IN (repeat('e',64), repeat('d',64))
       OR "id" IN ('smoke-sign-1','smoke-sign-2','smoke-sign-3','smoke-resend-email-1','smoke-resend-ip-1');
    ```
    **Expected:** `0`.
22. Constraint check (also rolled back). Expected error: `violates check constraint "rate_limit_buckets_key_hash_format"`:
    ```sql
    BEGIN;
    INSERT INTO "rate_limit_buckets" ("id","scope","keyHash","count","windowStart","expiresAt","updatedAt")
    VALUES ('smoke-bad-1','REGISTER','not-a-hash',1,statement_timestamp() AT TIME ZONE 'UTC',(statement_timestamp() AT TIME ZONE 'UTC') + interval '1 hour',statement_timestamp() AT TIME ZONE 'UTC');
    ROLLBACK;
    ```
    Then confirm: `SELECT count(*) FROM "rate_limit_buckets" WHERE "id" = 'smoke-bad-1';` returns **0**.

    *The smoke test checks the SQL itself in `psql` or the Neon SQL editor. It does **not** replace testing through the application's Neon adapter (P4), which needs an authorized throwaway database.*

## G. Production: only with your separate, explicit approval
23. **Applying this migration to production is a separate decision.** Do it only after §D–§F pass on the branch and you have deliberately approved the production change. Claude will never do this, or prompt it as an automatic next step.
24. When approved, point `DIRECT_URL` at production, **check `DIRECT_URL`**, and repeat steps 11–14 and the read-only checks 15–19. **Don't** run the smoke test (§F) on production unless you choose to; it's designed for the branch.

## H. Verify the client-IP header on a deployed Netlify environment (P1: blocked until a Netlify staging or preview deploy exists)
25. **Status: `x-nf-client-connection-ip` is UNVERIFIED and not trusted.** No header is configured as trusted until this test passes. `x-forwarded-for` and other forwarded headers are **not** used as substitutes.

    **The test is behaviour-only (approved).** It runs on a deployed Netlify **staging or preview** environment that you configure, connected to a throwaway database you've authorized.
    - **No application diagnostic endpoint** is created.
    - **Actual IP or header values are never shown** in the UI or written to logs, including Netlify function logs.
    - Only outcomes are observed: HTTP status, the neutral message, and whether a request was allowed or refused.

    Use the `REGISTER` limit (5 per hour per IP), with test email addresses you control:
    1. **Separate identities.** From connection A (for example, your home network), send registration requests until the 6th returns **HTTP 429**. Then, from connection B with a different public IP (for example, a mobile hotspot), send one registration request. **Pass:** B is allowed; A's limit didn't affect B.
    2. **Only the trusted header is used.** While A is still limited, send further requests from A with forged headers, a different value each time:
       ```powershell
       curl.exe -X POST -H "Content-Type: application/json" -H "x-nf-client-connection-ip: 198.51.100.99" -H "x-forwarded-for: 198.51.100.99" --data "<test registration body>" https://<your-preview-site>/api/register
       ```
       **Pass:** every forged request is still refused with **429**, so forged values neither create a new identity nor escape the limit.
    3. **Fail closed without the trusted IP.** When the trusted client IP isn't available, `SIGN_IN`, `REGISTER` and `RESEND_VERIFICATION_IP` must be refused:
       - **503** for registration and resend;
       - "We couldn't sign you in just now. Please try again." for sign-in.

       **Pass:** refused, and never counted under a shared or guessed identity. A client can't remove a header the platform adds, so this case is exercised by the implementation's automated production-mode test on the authorized throwaway database. It's also exercised on the preview only if it can be done **without** code changes or a diagnostic endpoint. How to do that is decided at implementation time, with your approval.

    **P1 stays blocked** until a Netlify staging or preview deployment is available.

    **Until it passes:** a production deployment refuses `SIGN_IN`, `REGISTER` and `RESEND_VERIFICATION_IP` checks (fail closed). This is a launch blocker for these limits.

## I. Pending verification (not assumed)

Source-inspection findings are in `verification/p1-p4-read-only-inspection.md`. **No P1–P4 test has been performed or passed.**
- **P1:** trusted Netlify client IP header. ***Blocked.*** *There's no Netlify configuration or deployment yet. It needs the behaviour-only test on a deployed Netlify staging or preview environment (§H): no diagnostic endpoint, and no header values in the UI or logs.*
- **P2:** Auth.js request and header behaviour in `authorize(credentials, request)`, through both the server-action sign-in form and direct credentials POSTs. ***Partially confirmed by source inspection; runtime test pending*** *(throwaway database, during implementation). If it fails, I'll stop and report.*
- **P3:** Next.js `after()` cleanup on Netlify. ***Framework support inspected; deployed platform test pending.***
- **P4:** Prisma Neon adapter compatibility. ***Partially confirmed by source inspection; integration test on an authorized throwaway PostgreSQL database pending.*** *All rate-limit SQL (single upsert, the two-upsert transaction, success clearing, cleanup batch) must be tested through `@prisma/adapter-neon`. The branch smoke test (§F) doesn't replace this.*
- **P5:** D6 clear-after-success together with Option A. ***Approved and closed*** *(revision 4; proposal §7.3).*

## J. Tell me when it's done
26. Reply with:
    - the migration applied to the **branch**, and the checks in §D–§F passing (or any differences found);
    - whether production has been migrated, under your separate approval in §G;
    - that `npx prisma generate` has been run;
    - the result of §H (P1) when available;
    - **explicit authorization to implement** Stage 9 rate limiting. Design approval alone doesn't authorize implementation;
    - **explicit authorization** to use an isolated throwaway database for Stage 9 tests. That database would apply the project's migration files, including your new one.

**If any result differs from what's expected here, stop and send me the output. Don't adjust the table by hand to fit the app.**
