# BeeHills — Stage 7 report: content pages

All six Stage 7 pages are built and validated, and they're ready for your visual review.

- **Matches the PDFs:** every page is within 1–4px vertically at 1440px.
- **Checks pass:** TypeScript, ESLint and the production build.
- **New functional checks:** 98 of 98 on the dev server and 98 of 98 on the production build (after the two review corrections, 21-11-2026).
- **Regression:** the Stage 1–6 suites match the approved baselines.
- **Changes to existing files:** one. On your instruction, the footer hours text in `lib/content/site-content.ts` now reads `[Opening hours]`. The 23 other Stage 7 project files are new.
- **Not changed:** the database, authentication, environment settings and dependencies.

Stage 7 is **not** marked approved, and Stage 8 hasn't been started.

## Review corrections (21-11-2026)

Three corrections were applied after review. No other changes were made.

1. **Gifting "Add a note" now shows a visible "Coming soon" tag.** The tag sits under the label inside the button, which keeps its designed 121 × 50 size and position. The button is still disabled, with its aria-label and tooltip. Changed: `components/gifting/gifting-sections.tsx`.
2. **Contact workshop hours now show `[Opening hours]`** in place of the unconfirmed "Mon–Sat, 10am–6pm IST". Changed: `lib/content/contact.ts`.
   - The footer was then changed on your instruction. See correction 3.
3. **Footer B opening hours now show `[Opening hours]`** in place of "Mon–Sat, 10am–6pm", on your instruction. Changed: `lib/content/site-content.ts`, the `contact.hours` text only. The Footer B design, layout, typography, spacing and every other footer item are unchanged.

Re-validation:
- `tsc` passes, `eslint app components lib` shows 0 problems, and `next build` exits 0.
- Browser checks pass 98 of 98 on dev and on production. Two checks are new: the visible "Add a note" tag fits inside the 121 × 50 button, and the workshop shows `[Opening hours]` with no hours.
- The Contact and Gifting PDF comparisons at 1440 are line-for-line identical to the earlier run. The hours placeholder sits at the PDF's hours position, with a difference of 0.
- The Contact and Gifting screenshots (1280, 1440 and 1920) and their comparison images were retaken.
- Evidence tooling: `pdf_anchors.py` now accepts `pdf text => page text` for anchors where the build shows a placeholder.

Re-validation after the footer correction:
- `tsc` passes, `eslint app components lib` shows 0 problems, and `next build` exits 0.
- **Footer check passes 29 of 29** (`browser-tests/footer-hours.mjs`, log `logs/footer-hours-production.log`). It ran on the homepage, Shop, Process, Story, Help, Contact, Gifting and Cart.
  - Each page has exactly one Footer B, showing `[Opening hours]` once, with no "Mon–Sat", "10am" or "6pm" anywhere in it.
  - The contact column's position (1122, 439; 214 × 123), the hours line, the font (14.5px Manrope, cream) and the footer height (1021) are identical on all eight pages.
  - The Contact workshop card also shows `[Opening hours]`.
  - Crops are in `screenshots/footer-hours/footer-hours-<page>-1440.png`; full pages for Home, Shop and Cart are in `screenshots/footer-hours/<page>-1440-full.png`.
- **Stage 7 browser checks (production): 98 of 98**, with no console messages.
- **PDF comparison at 1440** for all six pages: every measurement is identical to the earlier run, so nothing moved.
- **Retaken:** all Stage 7 screenshots (1280, 1440 and 1920) and all six comparison images.
- **Route status codes:** unchanged.
- **Earlier tests:** no Stage 1–6 test checks the footer hours text.


Implemented 2026-11-21. Everything is stored on G: in `documentation/stage7/`.

---

## 1. Pages

| Page | Route | Design | Status |
|---|---|---|---|
| Our Process | `/process` | 04 Our Process | Done |
| Our Story | `/story` | 05 Our Story | Done |
| Help, FAQ & care | `/help` | 12 Help, FAQ & care | Done |
| Contact | `/contact` | 11 Contact | Done |
| Gifting | `/gifting` | 06 Gifting | Done |
| Custom 404 | any unknown URL, plus `notFound()` in storefront routes | 13 404 — Page not found | Done |

No Stage 7 page is left to build.

## 2. New files

**Pages**
- `app/(site)/process/page.tsx`
- `app/(site)/story/page.tsx`
- `app/(site)/help/page.tsx`
- `app/(site)/contact/page.tsx`
- `app/(site)/gifting/page.tsx`
- `app/not-found.tsx`: the 404 for unknown URLs. It includes the announcement bar, header and Footer B itself, because it sits outside the `(site)` route group.
- `app/(site)/not-found.tsx`: the 404 for `notFound()` inside storefront routes, such as an unknown product. It shows only the panel, because the `(site)` layout already provides the header and footer.

**Content** (all page copy and business placeholders, in one place per page)
- `lib/content/process.ts`
- `lib/content/story.ts`
- `lib/content/help.ts`
- `lib/content/contact.ts`
- `lib/content/gifting.ts`
- `lib/content/not-found.ts`

**Page sections**
- `components/process/process-sections.tsx`
- `components/story/story-sections.tsx`
- `components/help/help-sections.tsx`
- `components/help/help-tabs.tsx`: the only new client component. The highlighted tab follows the URL hash.
- `components/contact/contact-sections.tsx`
- `components/gifting/gifting-sections.tsx`

**Shared components**
- `components/sections/page-hero.tsx`: eyebrow, title, italic second line and description, shared by Process, Story and Contact.
- `components/sections/honey-cta-band.tsx`: the honey call-to-action band, shared by Help and Contact.
- `components/sections/disabled-form.tsx`: the disabled form wrapper, label-and-field layout and "Coming soon" send button, shared by Contact and Gifting.
- `components/site/not-found-panel.tsx`: the 404 panel, shared by both 404 files.

**Tests and evidence**
- `documentation/stage7/browser-tests/`:
  - `cdp-stage7.mjs`: the functional suite;
  - `compare-anchors.mjs` and `pdf_anchors.py`: PDF comparison against `anchors-*.txt`/`.json`;
  - `side-by-side.py` and `shoot-cdp.mjs`: comparison images and screenshots.

## 3. Modified files

None. No existing project file was changed in Stage 7.

The header, footer, navigation, the shared `PageTitle`, the cart, auth, Prisma and the Stage 1 UI components are unchanged; file dates confirm this. Existing header and footer links (Our Process, Story, Gifting, `/story#western-ghats`, `/gifting#corporate`, `/help#faq`, `#burn-care` and `#shipping`) now reach real pages, because the new pages provide those routes and section ids.

## 4. Page by page

All pages are Server Components with no database access. The only per-request part is the existing header cart count, which is unchanged.

**Our Process**
- Hero.
- Four stat cards.
- Six steps with alternating photos: the seven photos embedded in the PDF.
- "Three honest ingredients": three labelled placeholders (D3).
- "What we leave out" forest panel.
- Closing buttons linking to `/shop` and `/story`.

**Our Story**
- Hero with the existing candles photo; the mismatched caption isn't shown (D7).
- "The Western Ghats" section, which the footer links to.
- Honey "Own Your Atmosphere" tagline band.
- "What we stand for": four icon cards.
- Founder note: the portrait, with the `[Founder's note]` and `[Founder name]` placeholders kept visible (D9).
- "The hands behind every candle": three labelled placeholders (D3).
- "Growing from the hive": four coming-soon tiles, with "Notify me when they launch" disabled and labelled **Coming soon**.

**Help**
- **Title, search and tabs:** the search field and button are disabled, with **Coming soon** visible. The five tabs are in-page links (D4): FAQ is active by default, and the highlight follows direct links and Back/Forward.
- **FAQ:** 8 questions. Answers come word for word from the approved PDFs, and `[To be confirmed by BeeHills.]` is used for the two with no approved answer (D2).
- **Burn & care:** six cards. The note "Burn times to be confirmed" is hidden (D6).
- **Sizes:** table with nine sizes.
- **Shipping and Returns:** the placeholders stay visible.
- **Policy cards:** four, disabled and labelled **Coming soon**.
- **"Still have a question?":** links to `/contact` (D10).

**Contact**
- Hero.
- Four contact cards: the WhatsApp, email and Instagram placeholders aren't links; "Bulk & corporate" links to `/gifting#corporate`.
- **"Send us a message" (D5):** laid out exactly as designed, but disabled.
  - It's built as `role="form"` instead of a `<form>` element, so it can't submit.
  - All fields and the select are disabled, and "Send message" shows **Coming soon**.
- Workshop card: the extracted map illustration and pin, with the placeholder address. "Map embed goes here" is hidden (D6).
- Honey band linking to `/help`.

**Gifting**
- **Hero:**
  - buttons jump to `#gift-sets` and `#corporate`;
  - the photo is a placeholder;
  - the title scales down a little below 1440px so it keeps two lines at 1280.
- **Three gift sets (D8):**
  - photo placeholders and `[₹ PRICE]`;
  - "Add to cart" disabled with visible **Coming soon**;
  - "Add a note" disabled, with a visible "Coming soon" tag;
  - nothing is written to the database.
- **Other sections:**
  - "For every occasion": four cards;
  - "Packed by hand" panel: four steps and a sample note card;
  - **"Corporate & bulk":** the photo is a placeholder. The enquiry form is disabled like the contact form, with "Send enquiry" showing **Coming soon**.
- The "Set contents and prices to confirm" note is hidden (D6).

**404**
- The designed panel, using the extracted hills illustration, with buttons to `/`, `/shop` and `/help`.
- Unknown URLs return a real **404** status with `noindex`.
- Unknown product slugs show the same panel, with one header and one footer.

## 5. PDF comparison at 1440px

Text lines are compared by their vertical centre and left edge. Boxes (photos, cards, panels, fields) are compared on all four edges.

| Page | Text anchors | Largest vertical difference | Boxes | Largest box difference | Page height (built / PDF) |
|---|---|---|---|---|---|
| /process | 32 | 2px | 5 | 0px | 7547 / 7547 |
| /story | 30 | 1px | 6 | 1px | 5941 / 5942 |
| /help | 25 | 4px | 7 | 2px | 4464 / 4463 |
| /contact | 22 | 2px | 8 | 2px | 2766 / 2767 |
| /gifting | 33 | 2px | 9 | 2px | 4611 / 4612 |
| 404 | 6 | 2px | 2 | 0px | 2031 / 2030 |

Full output is in `logs/pdf-comparison-1440.log`.

**Large x-values in the log that aren't layout differences:**
- 20–226px on anchors that start mid-line (for example "love to", "Founder's note"), or on bullet points, where the PDF line includes the "•".
- 49px on "Add to cart" and 81px on "Send message": the label shifts, or the button widens, to make room for the "Coming soon" tag.

**Visible differences from the PDF, all intended:**
1. **Unbuilt features look disabled** (Stage 5 rule). "Notify me", search, "Send message", "Add to cart", "Send enquiry" and the policy cards are muted and show a **Coming soon** tag; the policy cards show the tag instead of the →. The two send buttons and "Add to cart" lose the → arrow.
2. **Designer notes aren't rendered.** This covers the "Photo: …" captions on photos (the existing Stage 1 convention) and the three notes hidden under D6.
3. **Placeholder colours follow the PDF:** #d9cdb4, plus #cfc2a5 and #c8bba7 on Gifting.
4. **Help search placeholder** reads "Search ingredients, sizes, shipping…  ·  Coming soon".
5. **Selects** (Contact Topic, Gifting Occasion) use the Stage 1 `Select` chevron, where the PDF draws a ▾ character.
6. **"Own Your Atmosphere"** uses −0.02em letter-spacing so the line is as wide as in the PDF (the font renders about 33px wider otherwise).

## 6. Screenshots

These are in `documentation/stage7/screenshots/`, all full-page:

| Page | 1280 | 1440 | 1920 |
|---|---|---|---|
| Process | process-1280.png (7543px) | process-1440.png | process-1920.png |
| Story | story-1280.png | story-1440.png | story-1920.png |
| Help | help-1280.png | help-1440.png | help-1920.png |
| Contact | contact-1280.png | contact-1440.png | contact-1920.png |
| Gifting | gifting-1280.png | gifting-1440.png | gifting-1920.png |
| 404 | not-found-1280.png | not-found-1440.png | not-found-1920.png |

**Comparisons** (`documentation/stage7/comparisons/`): `<page>-1440-pdf-vs-build.png` shows the full-size PDF on the left and the build on the right, and `<page>-1440-overview.png` is a reduced overview.

All screenshot runs reported **0 broken images**.

## 7. Functional tests

`browser-tests/cdp-stage7.mjs` uses real CDP mouse and keyboard input.

| Run | Result | Console |
|---|---|---|
| Dev server | **98 / 98** | No errors; the only console message is the existing dev-only LCP notice from the Stage 4 product preview |
| Production build (`next start`) | **98 / 98** | No errors or warnings |

**What it covers:**

**Routes and every page**
- Routes return their expected status.
- Each page has the right heading and exactly one header and one Footer B.
- The header highlights Our Process, Story and Gifting on their own pages, and nothing on Help, Contact or 404.
- No broken images; every image has alt text; labelled placeholders: Process 3, Story 3, Gifting 5.

**Help**
- Every tab jumps to its section and highlights correctly.
- Browser Back and the direct link `/help#shipping` both work.
- The FAQ opens by mouse, and with Enter and Space.
- The answers shown are the PDF-sourced ones, with `[To be confirmed by BeeHills.]` where expected.

**Disabled controls**
- Search, policy cards, both forms, the gift-set buttons and "Notify me" can't be clicked, typed into or reached with Tab.
- No request is sent from any content page.
- The gift-set buttons leave the cart count unchanged.

**Links and the 404**
- Contextual links: Process → `/story`; Help → `/contact`; Contact → `/help` and `/gifting#corporate`; 404 → `/`, `/shop`, `/help`.
- Footer "Corporate gifting" → `/gifting#corporate`; the footer's anchor targets exist.
- Unknown URLs show the custom 404 with `noindex`; unknown products show it with one header and footer.
- The product route still renders in dev; the dev preview stays 404 in production.

**Production status codes** (`logs/production-status.log`):
- `/`, `/shop`, `/cart`, `/login` and the five content pages: 200.
- Unknown URL: 404.
- `/dev/*` previews: 404.
- `/shop/no-such-product-xyz`: 200 (see limitation 5).

## 8. Static checks and build

- `npx tsc --noEmit`: **pass, exit 0**.
- `npx eslint app components lib`: **pass, 0 errors, 0 warnings**.
- `npm run build`: **pass, exit 0** (`logs/build.log`).
  - `/process`, `/story`, `/help`, `/contact`, `/gifting` and `/_not-found` are partially prerendered: static content, with the existing header cart count streaming per request.
  - The two `/api/verify-email` messages in the log are the existing ones, unchanged since Stage 5.

## 9. Stage 1–6 regression

| Suite | Result |
|---|---|
| Stage 5 cart: preview scenarios and real `/cart` | **52 / 52** |
| Stage 4 product page and keyboard quantity | **35 / 35**. Same baseline as the approved Stages 5 and 6: the 4 old checks that set the quantity box from JavaScript still fail, and their real-keyboard versions pass |
| Navigation (`/`, `/shop`, `/cart`, unknown product, client navigation) | No errors |
| Cart unit tests, simulated (`node tests/cart/run-all.mjs`) | **66 / 66** |
| Stage 6 integration tests on a real PostgreSQL database | **10 / 10** |
| Stage 6 login and guest-cart merge browser suite | **54 / 54** |

The two Stage 6 PostgreSQL suites ran on a **new throwaway PostgreSQL instance**, created on G: with `tests/cart-pg/disposable-postgres.mjs` and removed afterwards. Your Neon database and your local PostgreSQL service weren't used.

Logs are in `logs/`:
- `stage1-5-regression.log`
- `cart-unit-tests.log`
- `stage6-pg-integration-tests.log`
- `stage6-browser-e2e.log`

## 10. Business placeholders still to confirm

All of these are visible on the pages and defined in `lib/content/*`. Nothing was invented.

- **WhatsApp:** `[+91 NUMBER]` (Contact, footer).
- **Email:** `[hello@beehills.in]` (Contact, footer); reply time `[1–2]` working days.
- **Instagram:** "@beehills" is shown as in the design but isn't linked; the profile address isn't confirmed.
- **Workshop:** `[Business address]` and `[City], [State] [PIN], India`.
  - Hours: `[Opening hours]` on Contact and in Footer B (review corrections).
  - There's no map location yet.
- **Founder:** `[Founder's note — …]` and `[Founder name]`.
- **People photos:** names and consent ("Real people, named with their consent.").
- **Gift sets:** contents and prices (`[₹ PRICE]` × 3); the sample note `[Your message…]` / `[From]`.
- **Burn and care:** burn times `[X] hrs` × 5; wick trim `[5 mm]`.
- **Shipping:** dispatch `[X]` days, delivery `[X–Y]` days, `[₹ AMOUNT]` free-shipping threshold, `[₹ CHARGE]`.
- **Returns:** `[Return window and conditions]`, damage-claim window `[X]` days, refund time `[X]` days.
- **FAQ:** answers to "Why does my candle look slightly different from the photos?" and "How long does a candle burn?" (`[To be confirmed by BeeHills.]`).
- **Not written yet:** policy texts (privacy, terms, shipping, refund); the Contact topic list and the Gifting occasion list.
- **Missing photos (11):** three ingredients, three people, and five Gifting photos.

## 11. Known limitations

1. **Not working yet, shown as "Coming soon":**
   - contact form submission and corporate enquiry (no backend; would be a later stage);
   - gift-set purchase and notes (no gift-set products; the Stage 5 decision says no gift note);
   - "Notify me";
   - Help search;
   - policy pages;
   - the map;
   - WhatsApp and Instagram links.
2. **Process and Story photo matches.** The homepage already has a beekeeper photo and a candle-maker photo close to two Story people slots. Your D3 instruction said placeholders for Story's three people photos, so I used placeholders; switching would be a content-file change.
3. **Resolved in the review corrections:** "Add a note" now shows a visible "Coming soon" tag within its designed size.
4. **The 404 tab title differs by route.** Unknown URLs show "Page not found · BeeHills". An unknown product keeps the default site title, because the Next.js metadata export only applies at the app root.
5. **Unknown products return status 200, not 404.** This is the existing Stage 4 behaviour: the product page calls `notFound()` inside a streamed boundary, and Next.js documents status 200 with `noindex` for that case. Unknown URLs return a true 404.
6. **1280px.** All pages lay out correctly. Page heights differ from 1440 by −26 to +21px (Contact and 404 −26, Help +21, the others within 5px), from text re-wrapping and the existing Footer B, which scales with width. The Gifting hero title scales slightly below 1440 to keep two lines. Mobile layouts aren't part of Stage 7.
7. **Gifting page photos.** Five placeholders in a row are visually heavy until real photos arrive.

## 12. No database, authentication or environment changes

- **Prisma schema and migrations:** unchanged. Latest dates: `schema.prisma` 13-11-2026; newest migration file 18-11-2026.
- **Authentication:** `auth.ts` and `app/api/*` unchanged (latest 19-11-2026).
- **`.env`:** unchanged (18-11-2026).
- **Dependencies:** `package.json` and the lock file unchanged (19-11-2026); no packages added.
- **Database:** the content pages make no database reads or writes. No records were written to your Neon database. Stage 6 regression data lived only in the throwaway database, which has been removed.
- **Git:** no commits or pushes.

---

**Next step:** your visual review and explicit approval. Stage 7 is not marked approved, and Stage 8 hasn't been started.
