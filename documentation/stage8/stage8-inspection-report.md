# BeeHills — Stage 8 inspection and plan

**Inspection and planning only. Nothing has been implemented.**

- Date: 21-11-2026
- Status: waiting for your decisions and approval.
- Changes: no application files, schema, migrations, `.env` or dependencies were changed, and no database was read or written. The only new files are this report and two reference images in `documentation/stage8/evidence/`.

Each finding is labelled:
- **[Verified]**: confirmed by reading the code or the design PDF.
- **[Assumption]**: not confirmed.
- **[Question]**: needs your decision.

---

## 1. Executive summary

- **One designed page is left to build: 09 Create account** (`design/reference/09 Create account.pdf`). **[Verified]**
  - Every other PDF in `design/reference/` already has an approved page, including the 404 built in Stage 7.
  - The old roadmap (`G:\Freelance\BeeHills\BeeHills development progress.txt`) planned "6. Login & Registration" and "8. 404". The 404 is done. Registration was left out of Stage 6 as an approved exclusion ("registration field mismatch"), so it is still owed.
- **The backend for registration already exists.** **[Verified]**
  - `POST /api/register` (`app/api/register/route.ts`) validates input with Zod. It hashes the password and stores only a hash of a one-time verification token. It emails the verification link through Resend, and deletes the new user if the email fails.
  - `GET /api/verify-email` (`app/api/verify-email/route.ts`) uses the token once, inside a transaction.
  - Sign-in already refuses accounts whose email isn't verified (`auth.ts`).
- **The design and the backend don't fully match.** Each mismatch needs a decision before building:

  | Design field | Current support |
  |---|---|
  | First name and last name | The API takes one `name` |
  | Mobile number (+91) | Stored on `User.phone`, but the API doesn't accept it |
  | Marketing opt-in, ticked in the design | No database field exists |
  | Clicking the email link | Returns raw JSON, not a page |

- **Proposed Stage 8: "Create account and email verification".** The work:
  - Build the `/register` page from 09.
  - Connect it to the existing registration API.
  - Give the email link a proper result page.
  - Turn on the two links between Login and Create account.

  Everything else stays out of scope: checkout, payments, orders, account pages, admin, password reset. None of these has a design PDF.
- **Not in the design set at all:** checkout, payment, order confirmation, My account and admin. **[Verified]**
  - The PDFs are numbered 01–09 and 11–13; there is no 10. **[Question Q12]**

## 2. Current project status

| Stage | Scope | Status |
|---|---|---|
| 1 | Foundation: tokens, header, Footer B, shared components | Approved |
| 2 | Homepage (`app/(site)/page.tsx`) | Approved |
| 3 | Shop (`app/(site)/shop/page.tsx`) | Approved |
| 4 | Product detail (`app/(site)/shop/[slug]/page.tsx`) | Approved |
| 5 | Cart (`app/(site)/cart/page.tsx`) | Approved |
| 6 | Login, sign-out, guest-cart merge (`app/(site)/login/page.tsx`, `lib/cart/cart-merge.ts`) | Approved |
| 7 | Process, Story, Help, Contact, Gifting, custom 404 | Approved (21-11-2026) |

- **Routes in `app/`** **[Verified]**
  - Storefront pages: `/`, `/shop`, `/shop/[slug]`, `/cart`, `/login`, `/process`, `/story`, `/help`, `/contact`, `/gifting`.
  - Route groups: `(site)` and the global `not-found`.
  - Development-only pages: `/dev/cart-preview` and `/dev/product-preview`. Both return 404 in production.
  - APIs: `/api/auth/[...nextauth]`, `/api/register`, `/api/verify-email`.
- **Database schema** (`prisma/schema.prisma`, 1125 lines) is already set up for the full shop: orders, payments, shipments, coupons, reviews, wishlist, roles, audit, outbox and stock reservations. Generated models are in `app/generated/prisma/models/`.

## 3. Design references and features

| PDF | Built page | Status |
|---|---|---|
| 01 Homepage | `/` | Approved (Stage 2) |
| 02 Shop | `/shop` | Approved (Stage 3) |
| 03 Product — Pillar Candle | `/shop/[slug]` | Approved (Stage 4) |
| 04 Our Process | `/process` | Approved (Stage 7) |
| 05 Our Story | `/story` | Approved (Stage 7) |
| 06 Gifting | `/gifting` | Approved (Stage 7) |
| 07 Cart | `/cart` | Approved (Stage 5) |
| 08 Login | `/login` | Approved (Stage 6) |
| **09 Create account** | **none** | **Not built: proposed Stage 8** |
| 11 Contact | `/contact` | Approved (Stage 7) |
| 12 Help, FAQ & care | `/help` | Approved (Stage 7) |
| 13 404 | global 404 | Approved (Stage 7) |

**What 09 Create account contains** (1440 × 2209 px, one page) **[Verified]**:
- Reference images: `documentation/stage8/evidence/09-create-account-reference-1440.png` and `09-create-account-top-half.png`.
- **Left card:**
  - brand mark;
  - heading "Join the *hive*";
  - intro: "Create an account to track orders, save addresses and check out faster.";
  - fields: First name and Last name side by side, Email (`you@example.com`), "Mobile number (for delivery updates)" (`+91`), and Password ("At least 8 characters");
  - checkbox "Email me about new batches and launches. No noise." (**shown ticked**);
  - "Create account" button;
  - "By creating an account you agree to our Terms and Privacy policy.";
  - "Already have an account? Sign in".
- **Right panel (forest green):**
  - eyebrow "WITH AN ACCOUNT", heading "Your candles, *your way.*";
  - four ticked benefits: "Track every order", "Save addresses", "Faster checkout", "First word on new batches";
  - a photo slot captioned "Photo: candle and gift tubes". No such photo exists. By the Stage 1 convention the caption isn't shown, and the slot becomes a labelled placeholder.
- **Shared parts:** announcement bar, header with Cart 0, newsletter band and Footer B, all already built.
  - The PDF still shows "Mon–Sat, 10am–6pm" in the footer. Your approved `[Opening hours]` placeholder takes priority.

**Features with no design PDF** (from `beehills_project_blueprint/docs/knowledge/BUSINESS_REQUIREMENTS.md`) **[Verified]**:
- checkout;
- Razorpay and cash-on-delivery payment;
- order confirmation, history and tracking;
- My account and saved addresses;
- password reset;
- admin dashboard, product, stock, order and shipment management;
- reports.

None of these can be built to a design yet.

## 4. Functionality: complete, partial, missing, "Coming soon"

### 4.1 Complete **[Verified]**
- Product catalogue and filtering (`lib/data/`, `lib/shop-filters.ts`).
- Product detail with variants and stock-aware add-to-cart.
- Guest cart and signed-in cart with quantity rules (`lib/cart/`).
- Email-and-password sign-in, sign-out, and a concurrency-safe guest-cart merge (Stage 6, policies D2–D5).
- Static content pages and the custom 404.

### 4.2 Partly built **[Verified]**

| Feature | Exists | Missing |
|---|---|---|
| Registration | `app/api/register/route.ts`, `schemas/register.schema.ts`, `lib/email.ts` (Resend) | The page; first/last name and mobile inputs; opt-in storage |
| Email verification | `app/api/verify-email/route.ts` | A readable result page (it returns JSON); a way to resend the email |
| Signing in after verifying | `auth.ts` refuses unverified accounts | A message for unverified users. Today they see the generic "That email and password don't match an account." (`lib/content/auth.ts`), which is deliberate so the form never reveals whether an email exists |
| Adding to cart from Shop cards | Works on the product page | The quick "+" on shop cards is Coming soon (`components/shop/product-card.tsx`) |

### 4.3 Missing **[Verified]**
- The Create account page (09).
- Checkout, orders, payments, shipments, coupons in use, reviews in use, wishlist, account pages, password reset, admin.
- No API routes exist for any of these. Only the schema models exist.

### 4.4 Shown disabled with "Coming soon" **[Verified]**

| Area | Disabled controls (file) |
|---|---|
| Header | Search (`components/site/site-header.tsx`) |
| Homepage | Tapers and Tea lights tiles (`lib/content/home.ts`), gift set "Add set" (`components/home/gift-set.tsx`), WhatsApp FAQ button (`components/home/home-faq.tsx`), Real stories button, testimonial arrows, video story, Instagram |
| Shop | Card "+" quick add (`components/shop/product-card.tsx`), Coming-soon card button (`components/shop/coming-soon-card.tsx`), some filter chips (`components/shop/shop-filters.tsx`) |
| Product | "Buy now" (`components/product/purchase-panel.tsx`), "Write a review" (`components/product/product-reviews.tsx`) |
| Cart | Checkout, coupon field and Apply (`components/cart/cart-summary.tsx`) |
| Login | Forgot password, Keep me signed in, one-time email code, **"Create an account" link** (`components/auth/login-form.tsx`) |
| Content pages | Help search and policy cards, Contact form, Gifting Add to cart, Add a note and corporate form, Story "Notify me" |
| Footer | Newsletter (`components/site/newsletter-form.tsx`), social links, "Track your order", Privacy, Terms, Shipping policy, Refund policy (`lib/content/navigation.ts`) |

Stage 8 would turn on only the login page's **"Create an account" link**. Everything else stays disabled.

### 4.5 Existing code Stage 8 can reuse **[Verified]**
- **APIs:**
  - `POST /api/register`: returns 400 for invalid fields, 409 "Unable to register with these details." for an existing email, 201 on success, and 500 with rollback.
  - `GET /api/verify-email`.
- **Helpers:**
  - `lib/email.ts` `sendEmail()`: throws if `RESEND_API_KEY` or `RESEND_FROM_EMAIL` is missing.
  - `lib/auth/safe-redirect.ts`: redirect-target validation, reusable for any post-verification redirect.
  - `schemas/register.schema.ts`: name 2–100 characters, valid email up to 254, password 8–128. Matches the design's "At least 8 characters".
- **Components:**
  - the login page layout and parts in `components/auth/*`, which share the two-panel layout with 09;
  - `components/ui/input`, `checkbox`, `button`;
  - `ComingSoonTag` and `UnavailableButton`;
  - `ImagePlaceholder`.
- **Test tooling:**
  - `tests/cart-pg/*`: throwaway PostgreSQL, WebSocket relay, dev-server preload and seed;
  - the Stage 7 PDF comparison tools (`documentation/stage7/browser-tests/`).

### 4.6 Existing technical limitations **[Verified]**
1. **The verification link returns JSON.** A customer who clicks it sees a raw `{"message": …}` response.
2. **No way to recover a lost verification email.** If the email is lost or the 24-hour link expires, signing up again returns 409, and there's no "resend verification" option. The customer is stuck.
3. **No rate limiting on `/api/register` or login.** The blueprint (`SECURITY_REQUIREMENTS.md` §11) requires it. Login rate limiting was explicitly excluded in Stage 6 (D8).
4. **The 409 reply for an existing email** says only "Unable to register with these details". It still shows that the email is taken, which partly reveals which emails are registered.
5. **A build-time log message from the verify-email route.** `next build` prints "Email verification error: Route /api/verify-email needs to bail out of prerendering…": Next.js tries to pre-render the GET handler at build time, and the route's try/catch logs the result. The build still succeeds, and runtime behaviour is unaffected. The likely fix is `await connection()` at the top of the handler, but that is a change to an auth API.
6. **Missing name pieces.** The API takes a single `name`. There's no `firstName`/`lastName`, and no field to store marketing consent.

## 5. Database models relevant to Stage 8

Prisma schema and migrations stay unchanged.

| Model | Fields used | Notes |
|---|---|---|
| `User` | `name` (single, optional), `email`, `emailNormalized` (unique), `emailVerified`, `phone` (optional), `passwordHash`, `status` (default ACTIVE) | No first/last name and no marketing-consent field. **[Verified]** |
| `EmailVerificationToken` | `identifier` (email), `tokenHash` (unique), `expiresAt`, `consumedAt` | Only the hash is stored; the raw token is only in the email. **[Verified]** |
| `Cart` / `CartItem` | existing | Merged at first sign-in after verification (Stage 6). Registration doesn't touch carts. **[Verified]** |
| `EmailLog` | exists | `register/route.ts` doesn't use it. **[Verified]** |
| `PasswordResetToken`, `CustomerAddress`, `Order*`, `Payment*`, `Shipment*`, `Coupon*`, `Wishlist*`, `ProductReview*`, `Role`/`Permission` | exist | For later stages; not used in Stage 8. **[Verified]** |

What this means for the design's fields:
- **First and last name:** joined into `name` as "First Last".
- **Mobile:** can go in `User.phone` with no schema change, but only if the API accepts it (Q2).
- **Marketing opt-in:** can't be stored without a schema change, so it can't be honoured now (Q3).

## 6. Customer and admin workflows

### 6.1 Sign-up and verification (Stage 8)

**Already works [Verified]:** steps 1–4 and 6.

1. A visitor opens `/register`, from the login page's "Create an account" link or directly.
2. They submit the form. The page sends it to `POST /api/register`.
3. The server creates an **unverified** user and stores the token hash, then emails the link. If the email can't be sent, the user is deleted.
4. The customer clicks the link and `/api/verify-email` marks the email as verified.
5. The customer signs in at `/login`.
6. Signing in runs the existing guest-cart merge (Stage 6 D2–D5).

**Gaps:**

| Step | Gap | Question |
|---|---|---|
| 1 | The page and both cross-links | Q1 |
| 2 | Sending the name and mobile | Q2 |
| 3 | The "check your email" confirmation copy | Q5 |
| 4 | Readable result page | Q6 |
| 5 | Message for unverified accounts | Q7 |
| — | Recovery when the email is lost or the link expires | Q8 |

A guest's cart survives sign-up. It stays tied to the guest cookie until the first sign-in, when the existing merge runs. **[Verified, Stage 6]**

### 6.2 Customer workflows without a design (later stages)
Checkout with delivery details, Razorpay or cash on delivery, order confirmation emails, order history and tracking, saved addresses, password reset.

These come from `BUSINESS_REQUIREMENTS.md` §3.1 and §6–§11. **[Verified as requirements; no designs]**

### 6.3 Admin workflows (later stages)
- Products and categories, images through Cloudinary, stock, orders, payments, shipments, customers, discounts, reports (`BUSINESS_REQUIREMENTS.md` §3.2 and §12).
- No admin design exists. No admin route, role check or seed exists in the app. The `Role`, `Permission` and `UserRole` models exist. **[Verified]**

### 6.4 Approved decisions that still apply
- No schema or migration changes.
- `[₹ PRICE]` placeholder; the price unit is undecided.
- Unbuilt controls look disabled and say "Coming soon".
- Footer B; desktop only.
- Stage 6 D8 exclusions: re-checking account status per request, "keep me signed in" duration, login rate limiting, the registration field mismatch. Stage 8 now has to resolve the last one (Q2 and Q3).
- `[Opening hours]` placeholder.
- No test data in the personal or production Neon database.

## 7. Dependencies and technical risks

| Feature | Requires | Database | Auth | External services | Tests |
|---|---|---|---|---|---|
| `/register` page (09) | Stage 1 shell, `components/auth/*` layout, ui inputs | none from the page itself | Signed-in visitors handled (Q9) | none | PDF comparison at 1440; screenshots at 1280/1440/1920; keyboard and accessibility |
| Submitting the form | `POST /api/register` (unchanged, or extended per Q2) | writes `User` and `EmailVerificationToken` | creates an unverified account | **Resend**: valid `RESEND_API_KEY`, verified `RESEND_FROM_EMAIL` domain, `AUTH_URL` | throwaway database; Resend **stubbed** in tests |
| Verification result page | `GET /api/verify-email` (unchanged, or redirecting per Q6) | updates `User.emailVerified` and `consumedAt` | sign-in allowed once verified | none | expired, reused, invalid and success cases |
| Login ↔ register links | `components/auth/login-form.tsx` (approved in Stage 6) | none | none | none | Stage 6 regression |
| First sign-in after verifying | existing `auth.ts`, `lib/cart/cart-merge.ts` | `Cart` merge | existing | none | Stage 6 end-to-end merge after a new registration |

Environment variable **names** present in `.env`: `DATABASE_URL`, `DIRECT_URL`, `MIGRATION_TEST_URL`, `AUTH_SECRET`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `AUTH_URL`. **[Verified; values not read]**

### Risks
1. **Real emails during testing.** If tests ran with the real Resend key, they would send real emails. Mitigation: the throwaway test server replaces the outgoing call to Resend's servers with a stub that records the message, so the verification link can be read from the stub. Real emails are never sent. **[Proposed]**
2. **The Resend sending domain may not be verified.** If not, every live sign-up fails with a 500 and is rolled back. **[Assumption: not checked, because checking would mean sending an email]**
3. **No rate limiting** on registration. Bots could create accounts and spend email quota. **[Verified gap; Q10]**
4. **Pre-ticked marketing consent.** The PDF shows the box ticked. Pre-ticked consent is generally not considered valid consent, and nothing can store it anyway. **[Verified design / Q3]**
5. **Benefit claims with nothing behind them.** "Track every order", "Save addresses" and "Faster checkout" describe features that don't exist yet. The intro sentence says the same. **[Verified / Q4]**
6. **Terms and Privacy pages don't exist.** The agreement sentence would point to "Coming soon" policies. **[Verified / Q11]**
7. **Changes to an auth API or to approved Stage 6 files.** Q2, Q6 and Q7 would change `app/api/register/route.ts`, `app/api/verify-email/route.ts` or `components/auth/login-form.tsx` and `lib/content/auth.ts`. Your standing rule forbids this without approval, so each is a separate question.
8. **Passwords in logs.** Stage 6 found that `next dev` logs Server Action arguments. Sending to the existing API route as a JSON POST avoids that. Tests will search the dev and production logs to confirm no password or token appears.

## 8. Proposed Stage 8 scope: Create account and email verification

1. **`/register` page from 09 at 1440 desktop.**
   - Shared shell and Footer B.
   - Labelled photo placeholder. The "Photo: …" caption is hidden, as in Stage 1.
2. **Working registration form** sent to the existing `POST /api/register`:
   - First and last name are joined into `name`;
   - client-side checks follow `registerSchema`: 8+ character password, valid email, both names required;
   - errors come back by field, plus the API's generic messages for 409 and 500;
   - the button is disabled while sending, so it can't be submitted twice;
   - no password ever goes into a URL or a log.
3. **Mobile number**, as decided in Q2.
4. **Marketing checkbox**, as decided in Q3. Recommended: shown **unticked and disabled** with "Coming soon".
5. **Confirmation after a successful sign-up:** "Check your email to verify your account", with your wording or a bracketed placeholder (Q5).
6. **Verification result**, as decided in Q6. Recommended: `/api/verify-email` redirects to `/login` with a status. The login page then shows "Your email is verified. Please sign in." or "This link is invalid or has expired."
7. **Cross-links:** the login page's "Create an account" goes to `/register`, and the register page's "Sign in" goes to `/login`. The redirect target is kept when valid (`safe-redirect.ts`).
8. **Signed-in visitors** opening `/register`, as decided in Q9.
9. **Everything else on the page:**
   - The Terms and Privacy sentence stays as plain text with no links (Q11).
   - The benefit list is shown as designed, unless Q4 says otherwise.

No schema, migration, `.env` or dependency changes. No checkout, cart or payment changes.

## 9. Explicitly excluded from Stage 8
- Checkout, Buy now, Razorpay or cash on delivery, order creation, order emails, order history and tracking.
- My account page, saved addresses, profile editing. "My account" in the footer still goes to `/login`.
- Password reset ("Forgot password?" stays Coming soon), "Keep me signed in", one-time email code sign-in.
- Storing marketing consent and the newsletter (schema change and newsletter provider needed).
- A "resend verification email" flow, unless you approve it in Q8.
- Rate limiting, unless you approve it in Q10.
- Admin area, roles, product or stock management, reports.
- Search, wishlist, reviews, coupons, the Shop quick "+", gift-set purchase, contact and corporate forms, policy pages, social links.
- Mobile layouts.

## 10. Recommended implementation order
1. Content file `lib/content/register.ts`: all copy from 09, plus the copy approved in Q4 and Q5.
2. The `/register` page and its sections. Static layout first, compared with the PDF at 1440.
3. The form: client validation, sending to `/api/register`, error and confirmation states, disabled while sending.
4. The mobile field and the API change, only if Q2 = A.
5. The verification redirect and the login notices, only if Q6 and Q7 are approved.
6. The login ↔ register cross-links.
7. Test setup: throwaway database and Resend stub.
8. Full tests, regression and evidence, then the report. Stop for your review.

## 11. Testing and verification plan
- **Static checks:** `tsc`, `eslint app components lib`, `next build`.
- **Design check:**
  - PDF comparison at 1440 using the Stage 7 anchor tools (target ~3px);
  - screenshots at 1280, 1440 and 1920;
  - side-by-side comparison image.
- **Registration tests:**
  - Run on a **new throwaway PostgreSQL** instance on G: (`tests/cart-pg/disposable-postgres.mjs`), with Resend stubbed. Never Neon, and never a database assumed to be throwaway.
  - Valid sign-up creates one unverified user and one token **hash**.
  - The raw token appears only in the captured email.
  - Validation errors are shown for each field.
  - A duplicate email gets the generic 409 message.
  - A failed email send rolls back the user, with a clear error shown.
  - Verification succeeds, and a second click is rejected.
  - Expired or tampered links are rejected.
  - Sign-in is refused before verification and works after.
  - A guest cart is merged on the first sign-in after sign-up (Stage 6 policy).
- **Browser tests:**
  - Dev and production builds, with real mouse and keyboard.
  - Tab order, labels, error announcements, no double submit.
  - Signed-in visitor behaviour.
  - Disabled controls show "Coming soon".
- **Security checks:** dev and production logs, URLs and browser history contain no password, raw token, token hash or internal ID.
- **Regression:**
  - Stage 5 cart (52), Stage 4 (35, same baseline), cart unit tests (66);
  - Stage 6 on the throwaway database (10 + 54);
  - Stage 7 browser (98) and footer (29).
- **Evidence:** `documentation/stage8/` (`screenshots/`, `comparisons/`, `browser-tests/`, `logs/`, `stage8-final-report.md`).

## 12. Decisions needed from you

| # | Question | Options (recommendation first) |
|---|---|---|
| **Q1** | Approve the Stage 8 scope in §8, and the route `/register`? | A: approve as written (recommended) · B: change the scope or route name |
| **Q2** | The design asks for a mobile number, which the API doesn't accept. | **A: extend `/api/register` to accept an optional Indian mobile (+91, 10 digits starting 6–9) and store it in `User.phone`.** This is an auth API change; no schema change. · B: show the field disabled with "Coming soon". · C: hide the field. (Collecting it and discarding it is not offered.) |
| **Q3** | The design shows the marketing box ticked, but nothing can store consent. | **A: show it unticked and disabled, with "Coming soon"** (recommended) · B: hide it |
| **Q4** | Benefits ("Track every order", "Save addresses", "Faster checkout") and the intro describe features that don't exist yet. | **A: show as designed; it's marketing copy for features to come** · B: replace them with bracketed placeholders · C: you supply new wording |
| **Q5** | Wording of the confirmation after sign-up (not in the design). | **A: "Check your email — we've sent a link to verify your account. It expires in 24 hours."** · B: a bracketed placeholder · C: your wording |
| **Q6** | The verification link currently shows raw JSON. | **A: change `/api/verify-email` to redirect to `/login?verified=success`, `expired` or `invalid`, and add `await connection()` so the build message goes away.** Auth API change. · B: leave the API, add a separate result page, and change the link in `register/route.ts` to point to it (also an auth API change) · C: leave as is |
| **Q7** | Show a verification notice on `/login` (a change to the approved Stage 6 login page)? | **A: yes, notice only; sign-in logic unchanged** · B: no |
| **Q8** | No recovery for lost or expired verification emails (re-registering gives 409). | **A: keep it excluded and list it as a known limitation for a later stage** · B: add a minimal "Resend verification email" action now (it has no design) |
| **Q9** | A signed-in visitor opens `/register`. | **A: show the same signed-in state as `/login` (Stage 6)** · B: redirect to `/cart` |
| **Q10** | Rate limiting on registration (required by the blueprint, excluded for login in Stage 6). | **A: keep it excluded; record it as a pre-launch requirement** · B: add it now (needs a storage choice, possibly a new dependency or service) |
| **Q11** | The Terms and Privacy pages don't exist. | **A: plain text, no links** · B: muted "Coming soon" links, like the footer |
| **Q12** | There's no PDF numbered 10, and no designs for checkout, account or admin. | Please confirm whether a "10" design exists, and when the remaining designs will arrive. The plan for Stage 9 and later depends on it. |

### Verified, assumed and open
- **Verified:** every finding marked [Verified] above, from reading the files and PDFs named.
- **Assumptions:**
  - the Resend sending domain is verified and `AUTH_URL` is the deployed site address;
  - "10" may be a removed or unsupplied design.
- **Open:** Q1–Q12.
