# BeeHills — Stage 9 inspection and plan

**Inspection and planning only. Nothing has been implemented.**

- Date: 21-11-2026
- Status: waiting for your decisions and approval.
- Changes: no application files, schema, migrations, `.env` or dependencies were changed. No database was used (no reads, no writes, no servers). This report is the only new file.

Each finding is labelled:
- **[Verified]**: confirmed by reading the code, schema, PDF or blueprint.
- **[Assumption]**: not confirmed.
- **[Question]**: needs your decision.

---

## 1. Executive summary

- **Every design is built.** All 12 PDFs in `design/reference/` now have an approved page (01–09, 11–13); there is no PDF numbered 10. **[Verified]**
- **The rest of the shopping journey has no designs.** The business requirements still call for checkout, order placement, payment, order confirmation, order tracking, My account, saved addresses, password reset and the whole admin area. **[Verified]**
  - Requirements: `beehills_project_blueprint/docs/knowledge/BUSINESS_REQUIREMENTS.md` §3, §6–§12.
  - The database already models all of it. The app has no code for any of it.
- **Checkout is blocked by unmade decisions as well as missing designs.**
  - **Price unit:** prices and totals are integers (`Int`), and whether they mean paise or rupees is undecided, so the storefront shows `[₹ PRICE]`.
  - **Stock reservation policy:** the requirements say it "must be finalized before implementing checkout" (§9).
  - **Not defined:** shipping charges (the announcement bar shows "free shipping above `[₹ AMOUNT]`"), tax, cash-on-delivery rules and the order number format.
- **Proposed Stage 9: "Pre-launch security hardening for accounts".** It's the only remaining work that is fully specified, needs no new design, and is already listed as owed from Stage 8:
  - rate limiting for sign-in, registration and verification;
  - a "send a new verification link" option;
  - hiding the verification link from the dev request log;
  - clearing password fields on the login page when you leave it.

  Rate limiting needs one decision first: where to keep the attempt counts (Q1). Netlify's serverless hosting makes in-memory counting unreliable.
- **Alongside it:** a non-code design and decision pack for checkout, orders and My account, so a later stage can be built to an approved design (§11.2).

## 2. Status of Stages 1–8 **[Verified]**

| Stage | Delivered | Main files |
|---|---|---|
| 1 Foundation | Tokens, header, Footer B, shared UI, "Coming soon" pattern | `app/globals.css`, `components/site/*`, `components/ui/*` |
| 2 Homepage | `/` | `app/(site)/page.tsx`, `components/home/*`, `lib/content/home.ts` |
| 3 Shop | `/shop` with category filters | `app/(site)/shop/page.tsx`, `lib/data/products.ts`, `lib/shop-filters.ts` |
| 4 Product detail | `/shop/[slug]`, variants, stock-aware add to cart | `app/(site)/shop/[slug]/page.tsx`, `lib/data/product-detail.ts` |
| 5 Cart | `/cart`, guest and user carts, quantity rules (max 10 per line, 30-day guest cart) | `lib/cart/*`, `lib/data/cart.ts`, `schemas/cart.schema.ts` |
| 6 Auth and merge | `/login`, sign-out, transactional guest-cart merge | `auth.ts`, `lib/auth/*`, `lib/cart/cart-merge.ts` |
| 7 Content | `/process`, `/story`, `/help`, `/contact`, `/gifting`, custom 404 | `app/(site)/*`, `lib/content/*` |
| 8 Registration | `/register`, optional +91 mobile, email verification result on `/login` | `app/(site)/register/page.tsx`, `app/api/register/route.ts`, `app/api/verify-email/route.ts`, `schemas/*` |

Stage reports and evidence are in `documentation/stage4-final`, `stage5`, `stage6`, `stage7` and `stage8`.

## 3. Design references

| PDF | Route | Status |
|---|---|---|
| 01 Homepage | `/` | Done (Stage 2) |
| 02 Shop | `/shop` | Done (Stage 3) |
| 03 Product — Pillar Candle | `/shop/[slug]` | Done (Stage 4) |
| 04 Our Process | `/process` | Done (Stage 7) |
| 05 Our Story | `/story` | Done (Stage 7) |
| 06 Gifting | `/gifting` | Done (Stage 7) |
| 07 Cart | `/cart` | Done (Stage 5) |
| 08 Login | `/login` | Done (Stage 6) |
| 09 Create account | `/register` | Done (Stage 8) |
| 11 Contact | `/contact` | Done (Stage 7) |
| 12 Help, FAQ & care | `/help` | Done (Stage 7) |
| 13 404 | global | Done (Stage 7) |

**No designed page is left.** **[Verified]**

**Missing designs** (needed before building, not invented here):
- checkout: delivery details, payment method, review;
- payment pending, failed and success screens;
- order confirmation;
- order tracking;
- My account: profile, addresses, order history and detail;
- forgot password and reset password;
- policy pages: Terms, Privacy, Shipping, Refund;
- all admin screens;
- the 10th PDF, if it exists (Q8).

## 4. Customer workflow

| Step | Status | Evidence |
|---|---|---|
| Product discovery | **Done**; search is **Coming soon** | `/shop`, homepage; header search disabled (`components/site/site-header.tsx`) |
| Product selection | **Done**; "Buy now" and shop-card quick add are **Coming soon** | `components/product/purchase-panel.tsx`, `components/shop/product-card.tsx` |
| Cart | **Done**; coupon and Checkout are **Coming soon** | `components/cart/cart-summary.tsx` |
| Registration | **Done** | Stage 8 |
| Email verification | **Done**; no "resend link" option | `app/api/verify-email/route.ts` |
| Login | **Done**; forgot password, keep me signed in and one-time code are **Coming soon** | `components/auth/login-form.tsx` |
| Checkout | **Missing** (no design, no code) | Checkout button disabled |
| Order placement | **Missing** | No `/api/checkout`; `Order*` models unused |
| Payment (Razorpay / cash on delivery) | **Missing** | No Razorpay package or keys in `.env` (names checked); `Payment*` models unused |
| Order confirmation | **Missing** | No email template; `EmailLog` unused |
| Order tracking | **Missing**; footer "Track your order" is **Coming soon** | `lib/content/navigation.ts`; `Shipment*` models unused |
| Account management | **Missing**; footer "My account" goes to `/login` | No account routes; `CustomerAddress` unused |

## 5. Admin workflow

**Everything here is missing, and there's no design.** **[Verified]**

| Area | Required by | Database support | App code |
|---|---|---|---|
| Admin sign-in and authorization | §3.2, `SECURITY_REQUIREMENTS.md` | `Role`, `Permission`, `RolePermission`, `UserRole` (unique pairs, indexed) | None. Sessions are JWTs that carry only the user id; no role check anywhere (`auth.ts`). |
| Products and variants | §3.2, §12 | `Product`, `ProductVariant` (unique `sku`, `price >= 0` check), `ProductImage`, `ProductCategory` | Read-only storefront queries only (`lib/data/*`). No seed script in `prisma/`. |
| Categories | §3.2 | `Category` (unique `slug`, `parentId`, not its own parent) | Read only |
| Inventory | §9 | `InventoryBalance` (one per variant), `StockMovement` (unique `idempotencyKey`), `StockReservation` | Read only (available = on hand − reserved; the cart never reserves stock) |
| Orders, payments, shipments | §8, §7, §10 | `Order` (unique `orderNo`, separate `status` and `paymentStatus`), `Payment` (one per order), `PaymentTransaction` (unique `idempotencyKey` and `providerReference`), `PaymentWebhookEvent` (unique provider + eventId), `Refund`, `Shipment` | None |
| Customers | §3.2 | `User` + `status` | None |
| Coupons | §3.2 | `Coupon` (unique `code`), `CouponRedemption` | None |
| Content and settings | — | `SiteSetting` (unique `key`) | Content lives in code (`lib/content/*`) |
| Images | ADR-011 (Cloudinary) | `ProductImage.imageUrl` | No Cloudinary setup. `next.config.ts` has no remote image patterns, and product images are local files. |

## 6. Complete, partial and missing

- **Complete:** catalogue, product detail, cart, guest-cart merge, registration, verification, login and logout, content pages, 404.
- **Partial:**
  - verification: no resend option;
  - login: three "Coming soon" options;
  - cart: no coupon or checkout;
  - shop: no quick add;
  - footer: newsletter and policy pages.
- **Missing:** checkout, orders, payments, shipping, account, password reset, admin, Cloudinary, rate limiting.
- **"Coming soon" controls:** listed in full in `documentation/stage8/stage8-inspection-report.md` §4.4. Since then, only "Create an account" has been turned on (Stage 8).

## 7. Database models for the remaining work **[Verified]**

Schema: `prisma/schema.prisma`; CHECK constraints are in `prisma/migrations/20261111000000_init/migration.sql`.

- **Orders:**
  - `Order` allows guest checkout (optional `userId` plus `guestEmail` and `guestPhone`).
  - It has `currency` (default INR) and integer totals (`subtotal`, `discountTotal`, `taxTotal`, `shippingTotal`, `grandTotal`).
  - The database enforces `discountTotal <= subtotal`.
  - Indexed by user and date, by status and date, by payment status, and by guest email.
- **Order snapshots:** `OrderItem` keeps a line snapshot with quantity > 0 and discount ≤ unit price × quantity. `OrderAddress` allows one shipping and one billing address per order. `OrderStatusHistory` keeps an audit trail.
- **Payments:** `Payment` has one row per order and a `method` of `ONLINE` or `COD`. `PaymentTransaction` and `PaymentWebhookEvent` have the uniqueness needed for idempotent webhook handling (ADR-016). Amounts must be greater than 0.
- **Stock:** `StockReservation` has one reservation per order item, with status and expiry indexes, which supports a reserve-then-release policy (ADR-015). `StockMovement` keeps an idempotent movement history.
- **Guest order access:** `GuestOrderAccessToken` stores token hashes with expiry, used and revoked times.
- **Addresses:** `CustomerAddress` stores the recipient, phone, address lines, landmark, city, state, `postalCode`, country (default India) and a default flag.
- **Background work:** `OutboxEvent` (unique `idempotencyKey`, status and `availableAt` index) and `EmailLog` support reliable emails and webhooks.
- **Missing capabilities:**
  - **No table suited to rate limiting** (needed in Stage 9, see Q1).
  - **No marketing-consent field** (known since Stage 8).
  - **Money is integer-only** with an undecided unit (paise recommended, Q6).
  - **No order-number sequence:** `orderNo` is unique but its format is undefined (Q6).
  - **No CHECK constraint keeping `reservedQuantity` ≤ `onHandQuantity`.** Not verified line by line; the cart treats available stock as `onHand − reserved`. **[Assumption]**

## 8. Existing code to reuse **[Verified]**

- **API routes:**
  - `app/api/auth/[...nextauth]/route.ts` (Auth.js);
  - `app/api/register/route.ts`;
  - `app/api/verify-email/route.ts`.
- **Server actions:**
  - `lib/auth/actions.ts`: `signInWithPassword` (takes FormData), `signOutAction`;
  - `lib/cart/actions.ts`: `addToCart`, `updateCartItem`, `removeCartItem`, `mergeGuestCart`.
- **Services:**
  - `lib/cart/cart-core.ts` (`addItemToCart`), `cart-mutations.ts`, `cart-read.ts` (`readCart`), `cart-merge.ts` (row-locking, retries on conflicts), `owner.ts` (session and guest cookie);
  - `lib/data/*` (catalogue, product, availability, related products; `use cache`);
  - `lib/email.ts` (`sendEmail` via Resend);
  - `lib/auth/safe-redirect.ts`.
- **Validation:**
  - `schemas/auth.schema.ts`, `cart.schema.ts`, `register.schema.ts`, `register-form.schema.ts`;
  - `phone.schema.ts`: Indian mobile, reusable for checkout and address phone numbers.
- **Authorization:** session id only (`auth.ts` JWT callback). Ownership checks exist for carts. There is no role or permission layer.
- **Payments:** none in code; only the schema and ADR-009 and ADR-016.
- **Test tooling:**
  - `tests/cart-pg/*`: throwaway PostgreSQL, relay, preload, seed;
  - `tests/auth-pg/resend-stand-in.mjs`: no real emails;
  - the PDF comparison tools in `documentation/stage7/browser-tests/`.

## 9. Outstanding items from Stage 8

| # | Item | Type | Belongs to | Notes |
|---|---|---|---|---|
| 1 | Rate limiting for sign-in, registration and verification | **Implementation** (needs a storage decision) | **Stage 9** (proposed) | Blueprint `SECURITY_REQUIREMENTS.md` §11 and `API_DESIGN.md` (HTTP 429). Hosting is Netlify serverless (ADR-013), so in-memory counters don't hold across function instances. Options in Q1. |
| 2 | Resend verification email | **Implementation** (small UI, no design) | **Stage 9** (proposed) | Depends on item 1, or it could be abused to send floods of email. `EmailVerificationToken` already allows several tokens per email (identifier indexed, not unique). |
| 3 | Resend sending-domain verification | **Operational configuration** | Pre-launch checklist | In the Resend dashboard; no code. `DEPLOYMENT_ARCHITECTURE.md` §13. |
| 4 | Production `AUTH_URL` | **Operational configuration** | Pre-launch checklist | Netlify environment variables. |
| 5 | Verification token in logs | **Implementation (dev) + operational (production)** | **Stage 9** for dev | Dev: `next.config.ts` `logging.incomingRequests.ignore` can hide `/api/verify-email` (Next.js docs: "only logged in development"). Production: Netlify request logs can't be controlled from the app; the risk is reduced by single-use, 24-hour tokens. Fully removing the token from URLs would mean changing the email link format: a future improvement, Q4. |
| 6 | Clear login password fields when leaving the page | **Implementation** (small, approved Stage 6 file) | **Stage 9** | Same clean-up as the register form (Stage 8). The page stays hidden by React `<Activity>` and keeps its values. |
| — | Other items carried from Stage 6 (D8) | Future improvement | Q5 | "Keep me signed in" duration; re-checking account status. A JWT session isn't re-checked if a user is later suspended. |

## 10. Dependencies and risks

| Feature | Requirements | Design | Depends on | Database | Auth | External | Security | Tests |
|---|---|---|---|---|---|---|---|---|
| Rate limiting | Security §11 | none needed (429 / error text) | `auth.ts` authorize, `/api/register`, `/api/verify-email`, `signInWithPassword` | **Q1**: new table (migration) or none | Must not reveal which accounts exist | Possibly Upstash or a Netlify feature (Q1) | Key by IP + normalized email; generic messages; never log secrets | Limits, window reset, parallel requests, keyed separately per email and IP, on the throwaway DB |
| Resend verification | Security §2 "verify email" | none: minimal UI with existing components (Q2) | `/api/register` token logic, `lib/email.ts` | Insert a new token and expire older ones; no schema change | Same reply whether or not the account exists | Resend (stand-in in tests) | Rate-limited; never reveals account existence | Old link stops working, new link works, already-verified accounts, limits |
| Dev log redaction | Stage 8 note | — | `next.config.ts` | — | — | — | — | Request log has no `token=` |
| Login password clearing | Stage 8 note | — | `components/auth/login-form.tsx` | — | — | — | Fewer passwords left in the DOM | Browser check, as done for `/register` |

**Wider risks:**
1. **Netlify with Next.js 16.4.5 is unproven** for Cache Components, partial prerendering, Auth.js and the Neon WebSocket driver. ADR-013 asks for this to be verified before launch. **[Assumption: not tested]** A staging deploy is recommended before checkout work.
2. **Checkout prerequisites are open:** price unit, reservation policy, shipping fees, tax, cash-on-delivery rules, order number format, guest checkout yes or no.
3. **Admin is a large, security-critical area with no design.** Roles exist only in the schema.
4. **Cloudinary isn't wired in yet** (ADR-011): no remote image config, and images are local files.

## 11. Proposed Stage 9 scope

### 11.1 Stage 9: Pre-launch security hardening for accounts (no new pages)
1. **Rate limiting** with the storage chosen in Q1:
   - **sign-in:** by email + IP, inside the existing credentials sign-in, with the same generic error;
   - **`POST /api/register`:** by IP, returning 429 with a friendly message on the form;
   - **`GET /api/verify-email`:** by IP;
   - **resend verification:** by email + IP.

   Limits are set in one place. Proposed starting values are in Q3.
2. **"Send a new verification link"** (Q2 for where it appears):
   - an email field and button using existing components;
   - always the same neutral reply;
   - creates a new 24-hour token and expires any older unused ones;
   - only for accounts that exist and aren't verified yet;
   - rate-limited.
3. **Dev log redaction:** `logging.incomingRequests.ignore` for `/api/verify-email` in `next.config.ts`.
4. **Login password clearing:** the login form clears its password field when the page is hidden. Nothing else on the approved login page changes.

### 11.2 Alongside Stage 9 (decisions and designs, no code)
A short **checkout and orders decision pack** for you and the client:
- price unit;
- shipping fee rules and the free-shipping threshold;
- tax;
- cash-on-delivery eligibility;
- stock reservation and release policy;
- order number format;
- guest checkout yes or no;
- order emails.

Plus a **design request list** for the screens in §3. Checkout, payment and orders become a later stage once these exist.

## 12. Excluded from Stage 9
- Checkout, Buy now, order creation, Razorpay, cash on delivery, order emails, order tracking, Shiprocket.
- My account, saved addresses, profile, order history.
- Forgot or reset password, keep me signed in, one-time code sign-in. *(Password reset could join a later account stage once designed.)*
- Admin (any part), roles and permissions, product, stock and coupon management, Cloudinary uploads.
- Newsletter, marketing consent, search, wishlist, reviews, coupons, policy pages, mobile layouts.
- Operational tasks (Resend domain, `AUTH_URL`, Netlify staging), which go on the pre-launch checklist and are not code.

## 13. Recommended order (after approval)
1. Rate-limit storage and helper (per Q1), with unit tests.
2. Apply it to sign-in, registration and verification. Check Stage 6 and Stage 8 behaviour is unchanged under the limits.
3. Resend-verification server logic, then its UI entry point (per Q2).
4. Login password clearing.
5. Dev log redaction.
6. Full regression on a throwaway PostgreSQL instance with the Resend stand-in. Report, then stop for review.

## 14. Testing and verification plan
- **Static checks:** `tsc`, `eslint`, `next build`.
- **Unit tests:** the limiter's window and counting, limit keys, and the generic replies.
- **Integration tests** (throwaway PostgreSQL + Resend stand-in, dev and production builds):
  - Nth+1 attempt rejected with 429 or the generic error, then allowed again after the window;
  - limits kept separate per email and per IP;
  - parallel attempts can't get past the limit;
  - resend: new token works, old one is rejected, the reply is the same for unknown, verified and unverified emails, no email for unknown or verified accounts, and resend itself is rate-limited.
- **Browser tests:** messages are visible and announced; the login password field is empty after navigating away and back; the Stage 8 register flow is unchanged.
- **Log checks:** no password, token or email in dev or production logs, including the dev request log after redaction.
- **Regression:**
  - Stage 5 cart (52);
  - Stage 6 database tests (10) and browser tests (55);
  - Stage 8 API tests (13) and browser tests (71);
  - cart unit tests (66), Stage 7 (98).
- **No real emails, no Neon writes**, and all evidence under `documentation/stage9/`.

## 15. Decisions needed from you

| # | Question | Options (recommendation first) |
|---|---|---|
| **Q1** | Where should rate-limit counts be stored? (Netlify serverless means in-memory counts aren't reliable.) | **A: a small new database table (one migration; your schema approval needed)**: no new service, works on any host, testable on the throwaway database. · B: Upstash Redis or similar: a new dependency and an external account. · C: Netlify platform rate limiting, if your plan includes it (unverified; outside the app's control). · D: in-memory best effort only (not recommended). |
| **Q2** | Where should "Send a new verification link" appear? (No design.) | **A: on `/login` when the link was invalid or expired, plus a small link on the "Check your email" screen; existing input and button styles** · B: a small separate page `/verify-email/resend` · C: postpone |
| **Q3** | Starting limits | **A: sign-in 5 attempts / 15 min per email+IP; register 5 / hour per IP; resend 3 / hour per email; verify 30 / hour per IP** · B: your values |
| **Q4** | The token in the email link's URL (visible in production request logs) | **A: keep it (single-use, 24 h) and redact dev logs; revisit with the account stage** · B: change the link to a confirm page that sends the token by POST (changes the approved Stage 8 flow) |
| **Q5** | Stage 6 exclusions: re-check account status on each request; "keep me signed in" duration | **A: keep excluded; add both to the pre-launch list** · B: include the status re-check in Stage 9 |
| **Q6** | Checkout decisions: price unit (paise recommended), shipping and free-shipping threshold, tax, cash-on-delivery rules, reservation policy, order number format, guest checkout | Needed before any checkout stage. Shall I prepare the decision pack (§11.2)? |
| **Q7** | Designs for checkout, payment, confirmation, tracking, account, password reset, policy pages and admin | Who supplies them, and when? |
| **Q8** | A 10th PDF | Does it exist? |
| **Q9** | A Netlify staging deploy, to confirm Next.js 16 compatibility (ADR-013) | **A: do it as an operational task before checkout work** · B: later |
| **Q10** | Approve Stage 9 as §11.1? | A: yes · B: change the scope (for example, make Stage 9 the decision pack only) |

### Verified, assumed and open
- **Verified:** everything marked [Verified], from the files, schema, migrations, PDFs, blueprint and Next.js docs named.
- **Assumptions:**
  - Netlify compatibility (untested);
  - Netlify rate-limit availability (plan-dependent);
  - no `reservedQuantity ≤ onHandQuantity` CHECK constraint (not verified line by line).
- **Open:** Q1–Q10.
