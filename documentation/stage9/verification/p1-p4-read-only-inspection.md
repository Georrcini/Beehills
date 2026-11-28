# BeeHills Stage 9: P1–P4 compatibility inspection (read-only)

**Date:** 21-11-2026
**Scope:** read-only source, package-metadata and configuration inspection of pending items P1–P4 from the rate-limit proposal.
**Nothing was implemented, no database was accessed, no deployment was made, and no live test was run.** Each "next test" below is a recommendation only.

> **Revision note (updated 21-11-2026, documentation alignment).**
> - When this inspection was carried out, the proposal and checklist on disk were labelled **revision 3**, and the inspection was made against that text.
> - Both documents have since been aligned to **revision 4, the approved design baseline**. Revision 4 adds two approved decisions: the credential-validation policy, and P5 closed (D6 approved with Option A). It changes none of the technical content inspected here (table, SQL, hashing, resend transaction, cleanup, IP handling, fail-closed behaviour), so the findings below still apply.
> - The original findings are preserved. Text added during the alignment is marked **[Revision 4 alignment]**.

## Approved statuses [Revision 4 alignment]

| Item | Status | Evidence category |
|---|---|---|
| **P1** Trusted Netlify client IP header | **Blocked.** Requires a deployed Netlify staging or preview test. | Source inspection only. Platform verification still required; no test performed. |
| **P2** Auth.js request and header behaviour | **Partially confirmed by source inspection.** Runtime test pending. | Partially confirmed: the code path was traced, not executed. |
| **P3** Next.js `after()` on Netlify | **Framework support inspected.** Deployed platform test pending. | Framework confirmed by source inspection. Platform verification still required; no test performed. |
| **P4** Prisma Neon adapter compatibility | **Partially confirmed by source inspection.** Integration test on an authorized throwaway PostgreSQL database pending. | Partially confirmed. Database-adapter verification still needs an authorized throwaway database. |
| **P5** Clearing the counter after a successful sign-in | **Approved and closed.** | A design decision, not a verification item: after successful authentication, clear only the matching normalized email + IP `SIGN_IN` bucket. |

### How the evidence is classified
- **Source-code inspection findings:** facts read directly from repository files, installed package code and the bundled Next.js docs, such as versions, signatures, file contents and the absence of configuration. Marked CONFIRMED BY SOURCE INSPECTION below.
- **Partially confirmed:** a behaviour traced through source but never executed: the P2 header flow, and P4's adapter transaction support for the specific rate-limit statements.
- **Tests not performed:** **every** test recommended in this report. No P1–P4 test has been run, and **none has passed**.
- **Platform verification still required:**
  - P1: header presence and resistance to forging on Netlify;
  - P3: `waitUntil` support for `after()` on Netlify;
  - the Netlify part of P2.
- **Database-adapter verification still requiring an authorized throwaway database:** P4, the P2 runtime test, and local `after()` behaviour (P3, step 1).

## Approved credential-validation policy [Revision 4 alignment]

Recorded in proposal §7.1a. Only **syntactically valid** credentials count toward `SIGN_IN`, using the existing `loginSchema` (`schemas/auth.schema.ts` lines 4–15) with no new rules. Sequence:
1. Validate.
2. If credentials are missing or invalid, reject without incrementing.
3. If valid, increment and check the email + IP counter.
4. If the limit is exceeded, reject before password verification.
5. Otherwise, verify the password.

| Submitted | Counted? |
|---|---|
| Valid email + incorrect password | Yes |
| Valid email + correct password | Yes |
| Empty password | No |
| Invalid email format | No |
| Missing email or credentials | No |

- **The existing `loginSchema` remains authoritative.** It isn't changed, and no validation rules are added.
- **Approved consequence:** a password longer than 128 characters is rejected by the existing schema (`schemas/auth.schema.ts` line 14, `.max(128)`), so it does **not** increment the sign-in counter.

This resolves the "decision point" raised in the P2 behaviour analysis and in blocker 4 below.

**Blocked sign-in response (approved):** reuse the existing "We couldn't sign you in just now. Please try again."; no separate "Too many attempts" response; neutral, with no account enumeration; no application-code change (proposal §7.1). This resolves blocker 3 below.

## Summary (original inspection)

| Item | Status | One-line finding |
|---|---|---|
| **P1** Netlify client IP | **REQUIRES DEPLOYED TEST** (also **BLOCKED** until Netlify deployment is configured) | The repository has no Netlify configuration or Netlify package, and no code reads `x-nf-client-connection-ip`. The extraction points are Node.js handlers, not Edge Middleware. |
| **P2** Auth.js request integration | **PARTIALLY CONFIRMED** | In beta.32, Auth.js passes a reconstructed `Request` to `authorize()`, carrying a copy of the incoming request headers on both sign-in paths. The current `authorize` takes only one parameter. A distinct "too many attempts" message would need an auth-code change. |
| **P3** Next.js `after()` | Framework: **CONFIRMED BY SOURCE INSPECTION**. Platform: **REQUIRES DEPLOYED TEST** | `after()` is stable in the installed Next.js 16.4.5 but unused. The Next.js docs list Netlify as an unverified third-party integration, so platform support for `after()` isn't established. |
| **P4** Prisma Neon adapter | **PARTIALLY CONFIRMED** (full test: **REQUIRES AUTHORIZED DATABASE TEST**) | The project uses the WebSocket/Pool `PrismaNeon` adapter, which supports interactive transactions. `$queryRaw` and interactive `$transaction` are already used in application code. |

## Installed versions (from `node_modules/<pkg>/package.json`)

| Package | Declared in `package.json` | Installed |
|---|---|---|
| `next` | `16.4.5` | 16.4.5 |
| `next-auth` | `^5.0.0-beta.32` | 5.0.0-beta.32 |
| `@auth/core` (transitive) | n/a | 0.41.3 |
| `prisma` (dev) | `^7.10.1` | 7.10.1 |
| `@prisma/client` | `^7.10.1` | 7.10.1 |
| `@prisma/adapter-neon` | `^7.10.1` | 7.10.1 |
| `@neondatabase/serverless` (transitive) | n/a | 1.2.0 |
| `@prisma/driver-adapter-utils` (transitive) | n/a | 7.10.1 |
| Generated client (`app/generated/prisma/internal/class.ts` lines 19–22) | n/a | `clientVersion` 7.10.1, `activeProvider` postgresql, no preview features |
| `@netlify/plugin-nextjs` or any `@netlify/*` | **not declared** | **not installed** (no `node_modules/@netlify`, no `netlify` entry in `package-lock.json`) |
| Local Node.js | n/a | v24.18.0. No `engines` field, `.nvmrc` or `.node-version`, so the Netlify build's Node version isn't pinned in the repository. |

No version incompatibility was found between `prisma`, `@prisma/client`, `@prisma/adapter-neon` and the generated client: all are 7.10.1.

---

## P1: Netlify client IP

### Findings

| Question | Answer | Status |
|---|---|---|
| Is BeeHills configured for Netlify? | **No configuration exists in the repository.** There is no `netlify.toml` and no file whose name contains "netlify" outside `node_modules`/`.next`. `next.config.ts` (lines 3–18) has no adapter or output setting. Netlify is the intended host only per ADR-013, which is cited in `documentation/stage9/stage9-inspection-report.md` (lines 175, 193, 275). | CONFIRMED BY SOURCE INSPECTION |
| Does it use the current Netlify Next.js runtime? | **Can't be determined from the repository.** No `@netlify/plugin-nextjs` is declared or installed, and no `adapterPath` is set in `next.config.ts`. Netlify can supply its Next.js runtime at build time without a repository dependency, but which runtime version a Netlify build would use is set in the Netlify site, not here. **Not verified.** | REQUIRES DEPLOYED TEST |
| Does any code read `x-nf-client-connection-ip`? | **No.** A search of all source and tests (excluding `node_modules`, `.next`, `documentation`, generated code) found no `x-nf-`, `x-forwarded-for`, `x-real-ip` or `headers()` usage. The header appears only in the Stage 9 documentation. | CONFIRMED BY SOURCE INSPECTION |
| Where would the IP be extracted: Node.js Route Handler or Edge Middleware? | **Node.js.** There is no `middleware.*` or `proxy.*` file, and no route exports a `runtime` setting, so the handlers use the default Node.js runtime. The proposed extraction points (proposal §10) are:<br>• `app/api/register/route.ts` line 12, `POST(request: Request)`, a Node.js Route Handler;<br>• a future resend Route Handler;<br>• inside Auth.js `authorize()` (see P2), which runs in the `/api/auth/[...nextauth]` Route Handler (`app/api/auth/[...nextauth]/route.ts`) or inside the `signInWithPassword` Server Action (`lib/auth/actions.ts` line 26).<br>All of these run in Node.js. Next 16 also renamed Middleware to Proxy and made it default to Node.js (`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md` lines 255, 806), but no Proxy is used or proposed. | CONFIRMED BY SOURCE INSPECTION |

**Inferred, not verified:** if Netlify sets `x-nf-client-connection-ip` on the incoming request, Next.js Route Handlers and `headers()` would expose it like any other header. Nothing in the repository proves that Netlify sets this header, that it overwrites a client-supplied value, or that it survives to a Node.js function on the runtime version Netlify would use.

### Evidence
- `next.config.ts` lines 3–18: only `experimental.agentFeedback`, `cacheComponents`, `partialPrefetching` and Turbopack rules.
- `node_modules/next/dist/docs/01-app/01-getting-started/17-deploying.md` lines 87–98: "Cloudflare and Netlify are working on verified adapters built on the Adapter API. In the meantime, they offer their own Next.js integrations… These are not built on the public Adapter API and are not verified by the Next.js team, so feature support and compatibility may vary."

### Remains unverified
- Whether Netlify sets `x-nf-client-connection-ip` for Next.js 16.4.5 Node.js functions.
- Whether a client-supplied `x-nf-client-connection-ip` is stripped or overwritten.
- The value format (IPv4, IPv6, IPv4-mapped IPv6), which matters for normalising the key.
- Which Netlify Next.js runtime version would build this project.

### Recommended next test (deployed; needs your Netlify setup)
This follows checklist §H and is **not** a diagnostic endpoint in the app:
1. Deploy a **non-production** Netlify preview or branch deploy that you configure, using a throwaway database you authorize. This doubles as the Q9 staging deploy.
2. Exercise the IP-dependent behaviour without echoing headers or IPs back to the client. Two ways to do that:
   - **(a)** Rely on rate-limit behaviour only: 6 registrations from one machine should produce a 429. Then repeat with a forged `x-nf-client-connection-ip` and `x-forwarded-for` set to rotating values. The 429 must still occur, which proves the forged values were ignored.
   - **(b)** Check from a second network that the counters are separate.
3. Optionally, with your approval, inspect the bucket rows on the throwaway database to confirm one key hash per real client IP. Only hashes are stored.
4. Record the Netlify runtime version shown in the deploy log.

**Blocker:** this test can't run until a Netlify site exists for the project. That's your operational step.

**[Revision 4 alignment] Approved P1 test method: behaviour-only.**
- It runs on a deployed Netlify staging or preview environment.
- No application diagnostic endpoint is created, and actual IP or header values are never shown in the UI or written to logs.
- It must verify:
  1. different client IPs produce separate rate-limit identities;
  2. the implementation uses only the trusted Netlify-provided client IP header (forged `x-nf-client-connection-ip` and `x-forwarded-for` values neither create a new identity nor escape a limit);
  3. it fails closed when the trusted IP is unavailable.
- Step 3 of the method above (inspecting bucket rows) is optional and outcome-only: it shows hashes, never IPs.
- Detailed steps are in checklist §H.
- **P1 remains blocked** until a staging or preview deployment is available. **No part of it has been performed.**

---

## P2: Auth.js request integration

### Findings

| Question | Answer | Status |
|---|---|---|
| Installed version | `next-auth` 5.0.0-beta.32, `@auth/core` 0.41.3 | CONFIRMED BY SOURCE INSPECTION |
| Current `authorize()` signature | `async authorize(credentials)`, a **single parameter** (`auth.ts` line 21). The `request` argument isn't currently declared. | CONFIRMED BY SOURCE INSPECTION |
| Is the original request available? | **A reconstructed request is available, not the original.** `@auth/core/lib/actions/callback/index.js` lines 228–233 call `provider.authorize(credentials, new Request(url, { headers, method, body: JSON.stringify(body) }))`, with the comment "TODO: Forward the original request as is, instead of reconstructing it". `headers` comes from the internal request, built by `Object.fromEntries(req.headers)` (`@auth/core/lib/utils/web.js` line 31). The type docs show the two-argument form (`@auth/core/providers/credentials.d.ts` line 45). | CONFIRMED BY SOURCE INSPECTION |
| Can request headers be accessed there? | **Yes, on both paths, as copies:**<br>• **Direct POST** to `/api/auth/callback/credentials` (`app/api/auth/[...nextauth]/route.ts` exports the Auth.js handlers): the incoming request's headers are copied into the internal request and then into the `Request` passed to `authorize`.<br>• **Site form (Server Action):** `signInWithPassword` (`lib/auth/actions.ts` lines 26–45) calls `signIn("credentials", …)`. `next-auth/lib/actions.js` line 7 copies **all** incoming headers with `new Headers(await nextHeaders())`, sets only `Content-Type` (line 41), and builds `new Request(url, { method: "POST", headers, body })` (line 43). So the Server Action's incoming headers, including any platform IP header, would reach `authorize`. | PARTIALLY CONFIRMED (source path traced, not executed) |
| Are those headers *trusted*? | **Not by Auth.js.** Auth.js copies whatever arrives, client-supplied headers included. Trust depends entirely on P1, whether Netlify overwrites the header. | REQUIRES DEPLOYED TEST |
| Can existing validation and error handling absorb the limit without unexpected behaviour changes? | Mostly yes. See the behaviour analysis below for one gap. | PARTIALLY CONFIRMED |

### Behaviour analysis (current code paths)

- `auth.ts` lines 22–26: invalid input returns `null` **before** any database access. The proposal counts every attempt, so the implementation must decide where the counter sits relative to this parse. If invalid input isn't counted, it never reaches the bucket. A normalised email is needed for the key in any case, so counting after parsing is the natural place. **Decision point for you during implementation.** **[Revision 4 alignment] Resolved:** only syntactically valid credentials are counted; the counter runs after `loginSchema` validation and before the password check (proposal §7.1a).
- `auth.ts` lines 43–59: unknown user, unverified, inactive and wrong password all return `null`, which becomes `CredentialsSignin`.
  - `lib/auth/actions.ts` line 40 maps `CredentialsSignin` to code `"credentials"`.
  - The form shows "That email and password don't match an account. Please try again." (`lib/content/auth.ts` line 42).
- **Fail-closed (database error):** if the rate-limit call throws an ordinary `Error` inside `authorize`, Auth.js wraps it as `CallbackRouteError` (`@auth/core/lib/actions/callback/index.js` lines 385–388).
  - In Server Action (raw) mode, Auth.js rethrows it (`@auth/core/index.js` lines 123–125).
  - `actions.ts` line 40 maps any non-`CredentialsSignin` `AuthError` to `"error"`, which shows "We couldn't sign you in just now. Please try again." (`lib/content/auth.ts` line 44).
  - **This matches proposal §11 without changing `actions.ts`.**
- **Blocked by the limit (Option A):** the proposal (§13, line 350) says "refused (generic message)" but doesn't name which message. With the current code there are three possibilities:
  - Returning `null`, or throwing a `CredentialsSignin` subclass, shows the "don't match an account" message. For a user who typed the correct password, that's misleading, though it reveals nothing.
  - Throwing an ordinary `Error` shows "We couldn't sign you in just now".
  - A distinct "too many attempts" message would require changing `lib/auth/actions.ts` (for example, reading `error.code`) and `lib/content/auth.ts`. That's auth code, which needs your explicit authorisation.

  **Which message a blocked sign-in shows is unresolved and needs your decision.** **[Revision 4 alignment] Decided:**
  - The existing "We couldn't sign you in just now. Please try again." is reused, with no separate "Too many attempts" response, so the reply stays neutral and doesn't allow account enumeration.
  - As traced above, an ordinary error thrown from `authorize()` already produces this message through `actions.ts` line 40, so no application-code change is needed.
- **Direct-POST path:** `CallbackRouteError` isn't in Auth.js's client-safe list (`@auth/core/errors.js` lines 412–421). A direct POST therefore gets redirected to the error page with `error=Configuration`, and to `error=CredentialsSignin&code=…` for credential failures (`@auth/core/index.js` lines 130–139). A custom `CredentialsSignin` `code` is placed in the URL, so it must contain no sensitive detail.
- **Logging:** Auth.js logs every error with its message and the cause stack (`@auth/core/lib/utils/logger.js` lines 7–15). Any error thrown from the rate-limit code must therefore carry no email, IP, hash or connection detail in its message.
- **Deployment prerequisite (found while inspecting):** `@auth/core/lib/utils/env.js` lines 40–44 default `trustHost` to false in production unless `AUTH_URL` or `AUTH_TRUST_HOST` is set. `VERCEL` and `CF_PAGES` are auto-detected; Netlify is not. Whether either variable is set for a Netlify deploy wasn't checked (`.env` files weren't read). Without it, all Auth.js sign-in on Netlify would fail with an untrusted-host error, independent of rate limiting.

### Remains unverified
- That the reconstructed `Request` actually carries the IP header at run time on both paths. This is traced in source only.
- How Next.js 16.4.5's `headers()` behaves inside a Server Action under Netlify's runtime.

### Recommended next test
- **Local, on an authorized throwaway database (during implementation):** an integration test that posts through both paths, the Server Action form and a direct `POST /api/auth/callback/credentials` with a CSRF token. It asserts that a test-only, non-production header value reaches the rate-limit key: the bucket count increments under the expected key hash, with no header echoed to any response. The test also covers the Option A cases: the 6th attempt with a correct password is refused, and an outage shows the temporary message.
- **Deployed:** repeat the sign-in part of the P1 test on the Netlify preview.

---

## P3: Next.js `after()`

### Findings

| Layer | Finding | Status |
|---|---|---|
| **Framework API availability** | `after` is stable since Next.js 15.1.0 (`node_modules/next/dist/docs/01-app/03-api-reference/04-functions/after.md` line 302). It's usable in Route Handlers and Server Functions (line 8). The installed version is 16.4.5. | CONFIRMED BY SOURCE INSPECTION |
| Current usage | **None.** No `after(` or `unstable_after` appears in application source or tests. | CONFIRMED BY SOURCE INSPECTION |
| **Adapter/platform support** | `after.md` lines 236–246 list "Adapters: **Platform-specific**". Serverless platforms must provide `waitUntil` through `globalThis[Symbol.for('@next/request-context')]` (lines 247–290). `deploying-to-platforms.md` line 47 says `after()` "Requires graceful shutdown support". `17-deploying.md` lines 87–98 list Netlify as an unverified, non-Adapter-API integration. Nothing in the repository configures a Netlify runtime (see P1), so **it can't be established from source whether the Netlify runtime provides `waitUntil` for this Next.js version.** | REQUIRES DEPLOYED TEST |
| **Deployed runtime verification** | Not done. There's no Netlify deployment. | REQUIRES DEPLOYED TEST |
| Other constraints | `after` runs within the route's maximum duration (`after.md` line 50). Under Cache Components, request APIs can't be called inside an `after` callback in Server Components (lines 120, 170). That's not relevant here because the cleanup would be scheduled from Route Handlers and `authorize()`. | CONFIRMED BY SOURCE INSPECTION |

**Inferred:** if the platform lacks `waitUntil`, the cleanup may be cut off when the function freezes. Proposal §9 already states that cleanup "doesn't affect rate-limit decisions either way", so a P3 failure would let expired rows build up, not weaken the limits.

**Open sub-question:** `authorize()` runs inside Auth.js's handler and, on the form path, inside a Server Action. Both are request scopes where `after` is documented as allowed. That it works from inside the Auth.js call stack isn't verified, and should be covered by the local test.

### Recommended next test
1. **Local (during implementation, authorized throwaway database):** check that an `after()`-scheduled cleanup batch runs after the response on a `next start` production build. Seed expired rows, trigger checks with the 1% sampling overridden in tests only, and confirm the rows are deleted.
2. **Deployed (Netlify preview):** seed expired marker rows in the throwaway database, trigger checks, and confirm by querying the throwaway database that rows were deleted after responses returned. Record the Netlify runtime version.

---

## P4: Prisma Neon adapter

### Findings

| Question | Answer | Status |
|---|---|---|
| Versions | `prisma`, `@prisma/client`, `@prisma/adapter-neon` and the generated client are all 7.10.1. `@neondatabase/serverless` is 1.2.0. | CONFIRMED BY SOURCE INSPECTION |
| Generated client configuration | `prisma/schema.prisma` lines 1–8: generator `prisma-client`, output `../app/generated/prisma`, provider `postgresql`, no URL in the schema. Generated output is git-ignored (`.gitignore` line 43). `prisma7.config.ts` lines 4–12 use `DIRECT_URL` for CLI or migrations only. | CONFIRMED BY SOURCE INSPECTION |
| Client initialisation | `lib/prisma.ts` lines 1–16: `new PrismaNeon({ connectionString: process.env.DATABASE_URL! })` passed as `adapter` to `PrismaClient`, with a global singleton outside production (lines 18–20). | CONFIRMED BY SOURCE INSPECTION |
| Does it use the Neon adapter, and which mode? | **Yes, the WebSocket/Pool mode.** `@prisma/adapter-neon/dist/index.mjs`:<br>• line 716 exports `PrismaNeonAdapterFactory as PrismaNeon`;<br>• line 659 creates `new neon.Pool(...)`;<br>• the Pool adapter implements `startTransaction` with `BEGIN` (around lines 603–620);<br>• only the separate **HTTP** adapter rejects transactions ("Transactions are not supported in HTTP mode", lines 676–677), and it isn't used.<br>The Pool mode needs a WebSocket implementation: Node 24 has a global `WebSocket`, and no `neonConfig.webSocketConstructor` is set in app code. | CONFIRMED BY SOURCE INSPECTION |
| Is `$queryRaw` used in application code? | **Yes.** `lib/cart/cart-merge.ts` lines 113–117 and 125 use tagged-template `tx.$queryRaw` with `FOR UPDATE` inside an interactive transaction. | CONFIRMED BY SOURCE INSPECTION |
| Is interactive `$transaction` used? | **Yes:**<br>• `app/api/register/route.ts` line 58 (interactive) and line 117 (batch);<br>• `app/api/verify-email/route.ts` line 44;<br>• `lib/cart/cart-core.ts` line 76;<br>• `lib/cart/cart-merge.ts` line 107, with `{ maxWait: 5000, timeout: 15000 }` at line 199;<br>• `lib/cart/cart-mutations.ts` lines 75 and 118. | CONFIRMED BY SOURCE INSPECTION |
| Earlier evidence with this adapter | `tests/cart-pg/pg-harness.mjs` lines 28–40 run the real `PrismaNeon` adapter against a **local throwaway PostgreSQL** through a WebSocket relay. Interactive transactions with `$queryRaw … FOR UPDATE` passed there in earlier stages (cart merge; Stage 8 register/verify). This is evidence for the adapter's transaction path, **not** for Neon's hosted endpoint. | PARTIALLY CONFIRMED |

### Compatibility of the proposal's SQL approach (inferred from APIs, not executed)
- **§7.1 single upsert** (`INSERT … SELECT … ON CONFLICT … DO UPDATE … RETURNING`) via tagged `$queryRaw`: the parameterised template form is supported and already used. Points the database test must check:
  - The `$2::"RateLimitScope"` enum cast with a text parameter.
  - `make_interval(secs => $4::int)` with a JS number parameter.
  - How `RETURNING "expiresAt"` (a `timestamp(3)` without time zone, compared to `statement_timestamp() AT TIME ZONE 'UTC'`) comes back through the adapter: as a JS `Date` interpreted as UTC or not. This matters for any `Retry-After` calculation.
  - `count` returned as a JS number (`int4`).
- **§7.2 two sequential upserts in one explicit transaction:** this matches the interactive `prisma.$transaction(async (tx) => …)` pattern already used with this adapter. Prisma's default interactive-transaction limits (maxWait 2 s, timeout 5 s) would apply unless overridden as in `cart-merge.ts` line 199. With two short statements this is expected to be enough, but that's not verified under load.
- **§7.3 delete** and **§9 cleanup** (`DELETE … WHERE id IN (SELECT … LIMIT $1 FOR UPDATE SKIP LOCKED)`) via `$executeRaw`: the API is supported. `SKIP LOCKED` behaviour is PostgreSQL-side and adapter-independent.
- **No incompatibility found** in the installed client or adapter APIs.

### Remains unverified
- Every statement above running through `PrismaNeon` against a database holding the `rate_limit_buckets` structure you apply.
- Behaviour against the hosted Neon endpoint (pooler, TLS, latency) as opposed to the local relay.

### Recommended next test (REQUIRES AUTHORIZED DATABASE TEST)
After you apply the structure and explicitly authorise a throwaway database, run the rate-limit statements through the actual `lib/prisma.ts`-style `PrismaNeon` client. Check:
- insert, increment and window reset;
- returned types (`count` as a number, `expiresAt` as a correct UTC instant);
- Option A refusal at 6;
- the §7.2 transaction committing or rolling back both rows together, including a forced failure on the second upsert;
- two concurrent resend transactions completing without deadlock;
- the §9 cleanup batch.

Optionally, with your separate approval, repeat the same suite against a throwaway **Neon branch** to cover the hosted endpoint.

---

## Blockers and incompatibilities

1. **BLOCKED: no Netlify deployment or configuration exists** (no `netlify.toml`, no Netlify runtime package). P1 and P3 can't move past source inspection until you set up a non-production Netlify site. This also covers the Q9 staging deploy.
2. **Deployment prerequisite (not a version incompatibility):** Auth.js `trustHost` isn't auto-enabled on Netlify (`@auth/core/lib/utils/env.js` lines 40–44). `AUTH_URL` or `AUTH_TRUST_HOST` must be set in the Netlify environment, or sign-in will fail there regardless of rate limiting. Whether it's set wasn't checked.
3. ~~**Decision needed (P2):** which message a sign-in blocked by Option A shows. Returning the existing "credentials" or "error" messages needs no auth-code change. A distinct message needs changes to `lib/auth/actions.ts` and `lib/content/auth.ts`, which require your authorisation.~~ **[Revision 4 alignment] Decided:** reuse "We couldn't sign you in just now. Please try again."; no "Too many attempts" response; no application-code change.
4. ~~**Decision needed (P2):** whether attempts with invalid input (failing `loginSchema`) count towards `SIGN_IN`.~~ **[Revision 4 alignment] Resolved:** they don't count (approved credential-validation policy, proposal §7.1a).
5. **No package version incompatibilities found.**
6. ~~**P5** (whether D6, clearing the counter on a successful sign-in, still applies with Option A) remains open from revision 3 and wasn't part of this inspection.~~ **[Revision 4 alignment] P5 is approved and closed:**
   - after successful authentication, only the matching normalized email + IP `SIGN_IN` bucket is cleared;
   - failed or blocked attempts never clear a counter;
   - an in-flight attempt racing with the clearing may have its increment removed (accepted; proposal §7.3).

## Statement of what was not done
No live test was run or passed. No database, Neon project, Netlify site or network service was contacted. `.env`, `.env.backup` and any other environment files weren't opened. No header or IP value was printed or exposed.

## Inspection record

**Files inspected (read-only):**
- `package.json`, `package-lock.json` (searched for "netlify"), `next.config.ts`, `prisma7.config.ts`, `prisma/schema.prisma` (lines 1–20), `.gitignore` (via `git check-ignore`)
- `auth.ts`, `app/api/auth/[...nextauth]/route.ts`, `lib/auth/actions.ts`, `lib/content/auth.ts`, `components/auth/login-form.tsx` (searched)
- `lib/prisma.ts`, `lib/cart/cart-merge.ts` (lines 105–130), `app/api/register/route.ts` and `app/api/verify-email/route.ts` (searched), `lib/cart/*.ts` (searched)
- `app/generated/prisma/internal/class.ts` (searched for version fields)
- `tests/cart-pg/pg-harness.mjs` (lines 20–45), `tests/**` (searched)
- `documentation/stage9/rate-limit-database-proposal.md`, `rate-limit-database-review-checklist.md`, `stage9-inspection-report.md` (searched)
- In `node_modules`:
  - `next-auth/lib/actions.js`
  - `@auth/core/lib/actions/callback/index.js`, `@auth/core/lib/utils/web.js`, `@auth/core/lib/utils/env.js`, `@auth/core/lib/utils/logger.js`, `@auth/core/index.js`, `@auth/core/errors.js`, `@auth/core/providers/credentials.d.ts`
  - `@prisma/adapter-neon/dist/index.mjs`
  - package versions from `package.json` of `next`, `next-auth`, `@auth/core`, `prisma`, `@prisma/client`, `@prisma/adapter-neon`, `@neondatabase/serverless`, `@prisma/driver-adapter-utils`, `@prisma/client-runtime-utils`
  - Next.js docs: `01-app/03-api-reference/04-functions/after.md`, `01-app/02-guides/deploying-to-platforms.md`, `01-app/01-getting-started/17-deploying.md`, `01-app/03-api-reference/03-file-conventions/proxy.md`

**Files created:** `documentation/stage9/verification/p1-p4-read-only-inspection.md` (this file).
**Files modified:** none.

**[Revision 4 alignment] update (21-11-2026):**
- Documentation only. This file, `rate-limit-database-proposal.md` and `rate-limit-database-review-checklist.md` were updated.
- `schemas/auth.schema.ts` was additionally read, to cite the existing validation rules.
- No source code, schema, migration, database, environment file, dependency or deployment was touched.

**Commands run (all read-only):** `cat`, `sed -n`, `grep`, `ls`, `find`, `git ls-files`, `git check-ignore`, `node -p "require('./node_modules/<pkg>/package.json').version"`, `node -v`, `node -e "typeof WebSocket"`, plus the Grep tool. No Prisma, SQL, npm, Netlify or network commands.

**Database access:** none.
