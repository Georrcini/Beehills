# BeeHills — Stage 8 report: Create account and email verification

**Status:** implemented and tested; the visual-review corrections (below) are applied, and it is waiting for your approval. Stage 8 is **not** marked approved, and no other stage has been started.

## Visual-review corrections (21-11-2026)

You approved the layout. Three targeted corrections followed; nothing else changed.

1. **Account benefit statements:** the PDF's four claims described features that aren't built (order tracking, saved addresses, faster checkout, new-batch emails). They're replaced with four statements that are true of the current site:

   | Title | Text | Why it's true |
   |---|---|---|
   | Your cart comes with you | Items added before you sign in move to your account. | Stage 6 guest-cart merge |
   | Email confirmed first | We verify your address before your first sign-in. | The verification flow |
   | Password kept private | Stored securely, never as plain text. | bcrypt hash only |
   | Your details, your choice | Adding a mobile number is optional. | The optional phone field |

   Layout, heading, four-item structure, check icons, spacing and colours are unchanged. Every benefit row still sits at **0px** from the PDF at 1440.
2. **Visible placeholder tag:** the photo slot now shows a subtle "Photo coming soon" tag where the PDF has its caption chip (top-left, 14px inset, at 842, 665: exact). It's a cream pill with 11.5px muted text.
   - The slot's size (508 × 300), position, `#cfc2a5` background and 20px radius are unchanged.
   - Screen readers still hear the slot's own label, so the tag is `aria-hidden`.

**Changed files:**
- `lib/content/register.ts`: benefit copy and `photoTag`;
- `app/(site)/register/page.tsx`: the tag inside the placeholder.

No registration, auth, verification, login, schema, `.env`, dependency or Stage 1–7 changes.

**Re-validation:**
- `tsc` and `eslint` clean; `next build` exits 0.
- Production browser tests: **70 / 70**. That's the original 67 plus 3 new checks: the four statements, no unbuilt-feature claims, and the tag being visible.
- The tests ran on a new throwaway PostgreSQL instance, since removed, with the Resend stand-in.
- PDF comparison at 1440: panel rows and the photo slot at 0px; the tag matches the PDF chip's position (narrower, because the text is shorter).
- New screenshots at 1280, 1440 and 1920, plus the comparison images and panel close-ups `screenshots/register-panel-1280.png` and `register-panel-1440.png`.

3. **Registration subtitle** (final content correction): "Create an account to track orders, save addresses and check out faster." is replaced with your wording: "Create your account with your email address and password. We'll verify your email before your first sign-in."
   - **Changed file:** `lib/content/register.ts` (the `intro` string only).
   - **Unchanged:** typography (15px, line height 1.2, muted ink), position, width and spacing.
   - **Effect at 1440:** the new sentence is longer than the PDF line, so at the same size and 508px width it wraps to two lines. That pushes the form below it down **18px**, one text line, and makes both cards 18px taller. The fields keep their spacing relative to each other.
   - **Re-validation:**
     - `tsc` and `eslint` clean; `next build` exits 0.
     - Production browser tests: **71 / 71** (70 plus a new subtitle check). They ran on a new throwaway PostgreSQL instance, since removed, with the Resend stand-in.
     - Updated `screenshots/register-1440.png` (page height 2332).
     - PDF comparison: title and subtitle start where the PDF puts them; the rows below are +18px, and the rows below Confirm password are +18 +102.

- Date: 21-11-2026
- Evidence: `documentation/stage8/` (`screenshots/`, `comparisons/`, `browser-tests/`, `logs/`, `evidence/`)

## 1. Summary

**Completed**
- **New `/register` page** built from `09 Create account.pdf`, using the existing header and Footer B. At 1440 it matches the PDF within 1px. The approved Confirm password field moves everything below it down by 102px.
- **Working registration form** connected to the existing `POST /api/register`:
  - first and last name are joined into the single `name`;
  - it is checked in the browser and again on the server;
  - errors are shown by field, with a neutral message for an email that's already registered;
  - a clear loading state;
  - double submission is prevented.
- **Optional Indian mobile number:** validated, normalized to `+91XXXXXXXXXX` and saved in the existing `users.phone` column.
- **"Check your email" confirmation** after sign-up. There's no automatic sign-in, and it links back to Sign in.
- **Readable verification result:** the email link now redirects to `/login` with a plain-language notice for success, for an invalid or expired link, or for an error. Raw JSON is no longer shown. Token checks, expiry, one-time use and the transaction are unchanged.
- **Navigation:** the login page's "Create an account" now links to `/register`, and the register page's "Sign in" links to `/login`.
- **Signed-in visitors** opening `/register` are redirected to the home page.
- **Marketing email checkbox** is unticked, disabled and labelled "Coming soon". Nothing is submitted for it.
- **Terms and Privacy policy** are shown muted, not as links, with a "Coming soon" tag. No legal text was invented.
- **Build message fixed:** the verification route's spurious "Email verification error" message during the build is gone.

**Remaining**
- Your visual review and approval.
- The pre-launch items in §13.

## 2. New files

| File | Purpose |
|---|---|
| `app/(site)/register/page.tsx` | `/register` page. Cream form card and forest benefits panel. Signed-in visitors are redirected to `/` (checked per request, behind `<Suspense>`). |
| `components/auth/register-form.tsx` | Client form: validation, JSON POST to `/api/register`, error, loading and success states, focus handling. |
| `components/auth/verification-notice.tsx` | The verification notice on the login page; only `success`, `invalid` or `error` are accepted. |
| `lib/content/register.ts` | All page copy: PDF text plus the approved additions. |
| `schemas/phone.schema.ts` | Indian mobile validation and normalization, shared by browser and server. |
| `schemas/register-form.schema.ts` | Browser-side form schema: names, email, phone, password, confirmation. |
| `tests/auth/registration-schema.test.mts` | Unit tests: phone rules, server schema, form validation. |
| `tests/auth-pg/register-verify.pg.test.mts` | Integration tests through the real API on the throwaway PostgreSQL instance. |
| `tests/auth-pg/resend-stand-in.mjs` | Test-only Resend stand-in. Records emails locally; never sends any. |

## 3. Modified files

| File | Change | Authorization |
|---|---|---|
| `schemas/register.schema.ts` | Adds optional `phone` (validated and normalized). Name, email and password rules unchanged. | Phone support (§4 of the brief) |
| `app/api/register/route.ts` | Saves `phone` to `users.phone`. The error log now records only the error type and code, never the error object, which could quote the email, phone or password hash. Hashing, token creation, the transaction, rollback and all responses are unchanged. | Phone support; "no passwords in server logs" |
| `app/api/verify-email/route.ts` | Redirects (303) to `/login?verified=success`, `invalid` or `error` instead of returning JSON. Adds `await connection()` before the `try` to fix the build message. The error log records only the error type. Token validation, expiry, one-time use and the transaction are line-for-line unchanged. | Verification UX (§6) |
| `app/(site)/login/page.tsx` | Shows `VerificationNotice` when `?verified=` holds one of the three known values. | Login integration (§6–7) |
| `components/auth/login-form.tsx` | "Create an account" is now a `Link` to `/register` (it was a disabled "Coming soon" text). Nothing else changed. | Navigation (§7) |
| `lib/content/auth.ts` | Adds `createAccountHref` and the three verification messages; header comment updated. | Login integration |

Nothing else changed. No Stage 1–7 component, style, schema or configuration file was touched.

## 4. Design comparison with PDF 09 (1440px)

The measurements come from text-line centres and element boxes compared with the PDF (`logs/pdf-comparison-1440.log`). The side-by-side image is `comparisons/register-1440-pdf-vs-build.png`.

| Area | Result |
|---|---|
| Brand mark, title, intro, all labels and inputs (First/Last name, Email, Mobile, Password) | Within **1px** |
| Right panel: eyebrow, heading, 4 benefits, check icons, photo slot | **0px** (exact). The benefit wording was replaced after review (see the top of the report). |
| Rows below the added Confirm password field: checkbox, button, legal line, Sign in line, card bottom, footer | **+103 / +104px**: the approved field adds exactly 102px, plus 1–2px |
| Card widths and positions (700 + 24 + 636) | Exact |
| Page height | 2314 (PDF 2209 + 102 for the added field + 3) |

Where the page intentionally differs from the PDF (all approved):
- **Confirm password** added after Password, in the same style.
- **Marketing checkbox** shown unticked and disabled, with "Coming soon". The PDF shows it ticked.
- **"Terms" and "Privacy policy"** muted and dotted-underlined, with a "Coming soon" tag.
- **Photo slot:** the designer caption "Photo: candle and gift tubes" isn't rendered. The slot is a labelled placeholder (`role="img"`, "Photo coming soon: candles and gift tubes") with a visible "Photo coming soon" tag.
- **Benefits:** four truthful statements replace the PDF's unbuilt-feature claims (review correction).
- **Footer** shows `[Opening hours]`, as approved in Stage 7.
- **The 1–2px extra** below the checkbox: the "Coming soon" tag is 19px tall, so its row grows from 18px to 19px. The row was allowed to grow so the label can wrap at 1280 without overlapping.

**Screenshots:**
- Full page at three widths: `screenshots/register-1280.png`, `register-1440.png`, `register-1920.png`.
- At 1280 the layout stays two-column. Long lines wrap: the intro, the marketing label and the panel heading.

**State screenshots** (all at 1440):
- `register-validation-empty-1440.png`
- `register-validation-fields-1440.png`
- `register-success-1440.png`
- `register-duplicate-1440.png`
- `verify-success-1440.png`
- `verify-invalid-1440.png`
- `register-signed-in-redirect-1440.png`

## 5. Registration workflow
1. **Visitor arrives.** The visitor opens `/register` from the login page's "Create an account" link or directly. A signed-in visitor is redirected to `/` before the form renders.
2. **Browser checks** (`schemas/register-form.schema.ts`):
   - first and last name are required, up to 49 characters each, so the joined name fits the server's 100-character limit;
   - a valid email;
   - an optional Indian mobile;
   - a password of 8–128 characters;
   - the confirmation must match.

   Errors appear under each field, linked to it with `aria-describedby`. A summary is announced with `role="alert"`, and focus moves to the first field to fix. Names, email and mobile are kept; both password fields are cleared.
3. **Sending.** The form is sent as a JSON POST to `/api/register` with `{ name: "First Last", email, password, phone? }`. The confirmation never leaves the browser.
   - The form uses a React form action, so before hydration it can't be submitted natively and a password can't end up in a URL.
   - While sending, the button shows "Creating account…" and is disabled, and further submits are ignored. A triple click sends exactly one request.
4. **Server.** The existing route re-validates everything with `registerSchema` and ignores unknown fields. It then:
   - returns **409** "Unable to register with these details." for an existing email in any letter case;
   - hashes the password with bcrypt (cost 12);
   - creates an **unverified** user and stores only the SHA-256 hash of a random 32-byte token, valid for 24 hours;
   - sends the link through Resend;
   - deletes the user and token if the email fails.
5. **Result in the browser:**

   | Server response | What the visitor sees |
   |---|---|
   | 201 | "Check your email": names the address, explains the account must be verified before signing in and that the link expires in 24 hours, and links to Sign in. Focus moves to the heading. No session is created. |
   | 400 | Errors on the matching fields |
   | 409 | "We couldn't create an account with these details. If you already have an account, please sign in." |
   | Anything else | "We couldn't create your account just now. Please try again." |

6. **Leaving the page.** Next.js 16 with Cache Components keeps the page just left in the DOM, hidden with `display: none` (React `<Activity>`). The form therefore clears both password fields whenever it's hidden; names and email stay as a draft. This is tested.

## 6. Optional phone
- **Existing field:** `users.phone` is `TEXT`, nullable, with no unique constraint or index (`prisma/migrations/20261111000000_init/migration.sql`, `User.phone String?`). It holds the normalized value, so no schema change was needed and there's no blocker.
- **Accepted:** a 10-digit mobile number starting with 6–9.
  - Optional prefixes: `+91`, `0091`, `91` or `0`.
  - Spaces, hyphens, dots and brackets are allowed anywhere.
  - Stored as `+91` followed by the 10 digits, e.g. `+919876543210`.
- **Rejected:** with "Enter a valid 10-digit Indian mobile number, or leave this blank." This covers landlines and numbers starting 0–5, too short or too long, other countries, letters, and more than 20 characters.
- **Blank or missing:** stored as `null`. The field is never required.
- **Same rules in both places:** the browser and server share `schemas/phone.schema.ts`.
- **On the page:** the visible label is the PDF's "Mobile number (for delivery updates)". Screen readers also hear "(optional)". The placeholder is "+91".

## 7. Email verification workflow
1. **Clicking the link.** The emailed link is unchanged: `<AUTH_URL>/api/verify-email?token=…&email=…`.
2. **Checks (unchanged):**
   - the token format (64 characters);
   - its SHA-256 hash must exist and match the email;
   - it must not be used or expired, and the user must not already be verified.

   Then, in one transaction, the token is marked used with a conditional `updateMany` (count must be 1), and `emailVerified` is set.
3. **The response is now a 303 redirect** to the sign-in page. The token and email are never put into the redirect URL. The sign-in page shows:

   | Redirect | Notice |
   |---|---|
   | `/login?verified=success` | "Your email address is verified. You can now sign in." (`role="status"`) |
   | `/login?verified=invalid` | "This verification link is invalid, has expired or has already been used. If your email is already verified, please sign in." (`role="alert"`) |
   | `/login?verified=error` | "We couldn't verify your email just now. Please try the link again later." |

   Any other `?verified=` value shows nothing.
4. **Signing in.** It's refused before verification, with the existing generic message, and works after it. The Stage 6 guest-cart merge then runs as before.

## 8. Security checks (all automated, all passing)
- **Passwords and tokens:**
  - The password never appears in request URLs, the page, `localStorage` or `sessionStorage`, the database (bcrypt `$2` hash only) or API responses.
  - The verification token never reaches the browser page. Only its SHA-256 hash is stored.
- **Server logs** (dev and production) contain no password, no password hash, no bcrypt string and no email address. The production log contains no token either.
  - The new error logs record only the error type and code.
  - The only other lines are the existing Auth.js "CredentialsSignin" line for the refused unverified sign-in, and `lib/email.ts`'s "Resend API error" line for the simulated send failure.
  - **Dev only:** `next dev` prints each request URL. That includes the verification link, so its token appears in the dev terminal. The token is single-use and already used by then. `next start` doesn't log requests.
- **Field and data integrity:**
  - Extra fields (`emailVerified`, `status`, `id`, `passwordHash`) can't be set through the API.
  - Three parallel registrations with the same email create exactly one account. One gets 201; the others get 409 or 500 (a database unique-constraint error, which existed before Stage 8).
  - Three simultaneous clicks on one link give exactly one success.
- **Rejected links:** reused, tampered, wrong-email, short, missing and expired links are all rejected, and nothing changes in the database.
- **Email failure** rolls back both the user and the token.
- **No real emails were sent.**
  - Test servers ran with `RESEND_API_KEY=re_test_stand_in`, which the real Resend would reject.
  - `RESEND_BASE_URL` pointed at the local stand-in, which records emails to `G:\Freelance\BeeHills\stage8-work\outbox.jsonl`.
  - A guard blocks any request to `resend.com`.
  - The values used are in `browser-tests/test-env.example.sh` (test values only, no secrets).

## 9. Test results

| Suite | Environment | Result | Log |
|---|---|---|---|
| Registration unit tests (phone, server schema, form) | none | **8 / 8** | `logs/registration-unit-tests.log` |
| API + database integration (validation, phone storage, duplicates, races, rollback, verification, reuse, tampering, expiry, double click) | dev server + throwaway PostgreSQL | **13 / 13** | `logs/api-integration-dev.log` |
| Same | production build + throwaway PostgreSQL | **13 / 13** | `logs/api-integration-production.log` |
| Browser end-to-end, real mouse and keyboard (page, keyboard order, validation, success, sign-in before and after verification, verification notices, signed-in redirect, navigation, duplicate and failure messages, console) | dev | **67 / 67**, no console errors | `logs/browser-register-dev.log` |
| Same | production build | **71 / 71** after the review corrections (67 before), no console errors | `logs/browser-register-production.log` |

## 10. Production build
- `npx tsc --noEmit` exits 0.
- `npx eslint app components lib schemas tests/auth tests/auth-pg` shows 0 errors and 0 warnings (`logs/static-checks.log`).
- `npx next build` exits 0 with no errors (`logs/build.log`).
  - Routes: `/register` and `/login` are partially prerendered (◐); `/api/register` and `/api/verify-email` render per request (ƒ).
  - The earlier "Email verification error … bail out of prerendering" message is gone.
- **Production route status codes** (`logs/production-status.log`):
  - 200: `/`, `/shop`, `/cart`, `/login`, `/register`, `/process`, `/story`, `/help`, `/contact`, `/gifting`.
  - `/api/verify-email` with no parameters: 303 to `?verified=invalid`.
  - 404: an unknown URL and `/dev/cart-preview`.

## 11. Regression results

| Suite | Result | Notes |
|---|---|---|
| Stage 5 cart (preview scenarios + real `/cart`) | **52 / 52** | `logs/stage5-cart-regression-dev.log`. Dev server on the throwaway database. One check assumes the database has no active products, as yours did at Stage 5, so the run used an emptied test catalogue. The first run, with seeded test products, failed only that check, because suggestions then appear correctly. |
| Stage 6 guest-cart merge on real PostgreSQL | **10 / 10** | `logs/stage6-pg-integration-tests.log` |
| Stage 6 login, sign-out, merge browser end-to-end | **55 / 55** | `logs/stage6-browser-e2e-production.log`. Run from `browser-tests/cdp-auth-merge-stage8.mjs`, a copy of the approved Stage 6 script (left unchanged). Only the checks for the old "Create an account — Coming soon" behaviour were updated, to 3 tags plus a link to `/register`. 54 original checks + 1 new. |
| Cart unit tests | **66 / 66** | `logs/cart-unit-tests.log` |
| Stage 7 content pages (production build) | **98 / 98** | `logs/stage7-browser-production.log` |

All database tests ran only on a new throwaway PostgreSQL 18 instance on G: (`G:\Freelance\BeeHills\stage8-work\pgdata`, port 55432, database `beehills_test`). It has been removed. Every script refuses any database that isn't local and named with "test".

## 12. Known limitations
1. **No way to recover a lost or expired verification email.** Signing up again gives the neutral "already registered" message. Accepted for this stage.
2. **Duplicate-email message:** 409 still shows the email is registered, as before.
3. **Parallel identical sign-ups:** a second request that races past the duplicate check gets a 500 ("try again"), not a 409. This is existing route behaviour, and only one account is ever created.
4. **Token in the link URL:** the token travels in the query string, as designed before Stage 8. The dev request log shows it; hosting access logs may record it. It's single-use and expires after 24 hours.
5. **Unverified sign-in message:** an unverified account trying to sign in sees the generic "That email and password don't match an account." (Stage 6 behaviour, so it never reveals which emails exist).
6. **Hidden login page keeps typed password:** Next.js keeps up to three previous pages in the DOM, hidden. The register form clears its password fields when hidden. The approved Stage 6 login form doesn't. Recommendation for a later change: give the login form the same clean-up.
7. **Desktop only:** at 1280 the layout is correct but wraps more lines. Mobile isn't built.
8. **Resend sending domain not verified by me:** checking it would mean sending a real email. `RESEND_API_KEY`, `RESEND_FROM_EMAIL` and `AUTH_URL` are present in `.env` (names checked, values not read). If the domain isn't verified with Resend, every real sign-up fails and is rolled back (the visitor sees "try again"). `AUTH_URL` must be the public site address, because the email link is built from it.

## 13. Outstanding pre-launch requirements
- **Rate limiting (mandatory, not built):** for `/api/register`, sign-in, `/api/verify-email` and other sensitive endpoints (`SECURITY_REQUIREMENTS.md` §11).
- **Resend:** confirm the sending domain and from-address before launch.
- **`AUTH_URL`:** set to the production site address.
- **Legal pages:** Terms and Privacy policy content, then link them from the register page and the footer.
- **Marketing consent:** needs a schema change and a newsletter provider before the checkbox can be enabled.
- **Resend verification email:** a recovery flow, plus password reset (no designs yet).

## 14. Boundaries confirmed
- **Prisma schema and migrations:** unchanged (`schema.prisma` 13-11-2026; newest migration file 18-11-2026). No new database fields.
- **`.env`:** unchanged (18-11-2026). Test values were passed only as process environment variables to the test servers.
- **Dependencies:** `package.json` and the lock file unchanged (19-11-2026); none added or removed.
- **Auth.js configuration (`auth.ts`):** unchanged (19-11-2026). Session strategy, the credentials provider and the verified-only sign-in rule are as before.
- **Databases:** no writes to your Neon database or your own PostgreSQL service. Only page rendering on the normal dev server was used for the layout check, with no form submissions. All registrations and verifications ran on the throwaway database.
- **Emails:** none sent.
- **Git:** no commits and no pushes.
- **Scope:** checkout, payments, orders, My Account, addresses, password reset, resend verification, keep me signed in, one-time codes, newsletter, admin, search, wishlist, reviews, coupons and mobile layouts were not touched.
