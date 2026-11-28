# BeeHills — Stage 7 inspection: content pages

Inspection only, 2026-11-20. No project files were created, changed or deleted. Everything here is in `documentation/stage7/`:

- `reference/` holds full-page renders of each PDF at 1440px.
- `text/` holds every text line from each PDF with its y and x position and font size, which is the source for the section lists below.

All PDFs are single-page, 1440px-wide desktop designs.

---

## A. Page inventory

None of the candidate routes exist yet. `app/(site)` only contains home, `/shop`, `/shop/[slug]`, `/cart`, `/login` and the two dev previews. Today, the header links to `/process`, `/story` and `/gifting`, and the footer links to `/help#…` and `/gifting#corporate`, all return the default Next.js 404. No page links to `/contact` yet.

| Route | Exists? | Design | Page height |
|---|---|---|---|
| `/process` | No | `04 Our Process.pdf`, page 1 | 7547px |
| `/story` | No | `05 Our Story.pdf`, page 1 | 5942px |
| `/gifting` | No | `06 Gifting.pdf`, page 1 | 4612px |
| `/contact` | No | `11 Contact.pdf`, page 1 | 2767px |
| `/help` | No | `12 Help, FAQ & care.pdf`, page 1 | 4463px |
| 404 page (not on the candidate list) | Next.js default only; there is no `not-found.tsx` | `13 404 — Page not found.pdf`, page 1 | 2030px |

Every page ends with the existing Footer B, which includes the "Join the hive" newsletter. The page heights above include the footer.

### /process — Our Process
Sections, top to bottom (PDF y-positions):

1. **Breadcrumb and title** (y 131–356). Eyebrow "Our process". Title "From the Western Ghats", with "to your home" as an italic accent on its own line. A description on the right.
2. **Hero photo** (y ~400–1000). The misty-hills photo, with a caption tag.
3. **Four stat cards** (y ~1100–1290):
   - "1 · region"
   - "3 · ingredients"
   - "0 · fragrance or additives"
   - "100% · handcrafted"
4. **Six numbered steps, Step 01 to Step 06** (y 1500–4800). They alternate photo-left and photo-right. Each has a step number, a title, a paragraph, and a small pill such as "Raw beeswax", "Filtered several times" or "Ships nationwide".
5. **"Three honest ingredients"** (y 4894–5430). Three cards: Raw beeswax, Coconut oil and Cotton wick, each with a photo and a short description.
6. **"What we leave out / matters as much."** (y 5600–6050). A forest panel with three ✕ cards: No fragrance, No additives, No machine polishing.
7. **"See it, then light it."** (y 6252). Two buttons: "Shop candles →" (honey) and "Read our story" (outline).

**Reusable:**
- `Breadcrumb` and `PageTitle`, which already supports an accent on its own line and a side description.
- `Button` and `buttonVariants`.
- `images.process` holds the hero and all six step photos.
- These photos are **embedded in the PDF and already extracted**.

### /story — Our Story
Sections:

1. **Breadcrumb and title.** "Our home, our heritage," with "our source of inspiration." as the accent.
2. **Hero photo.** It's the embedded image `images.story.hero`, which shows candles and a gift. Its caption tag in the design says "Western Ghats ridges with flowering plants", which doesn't match the photo (see B4).
3. **"The Western Ghats" two-column intro.** A large statement on the left (40px, with an italic accent) and two paragraphs on the right. The footer links here as `#western-ghats`.
4. **Honey tagline band.** "OUR TAGLINE · Own Your Atmosphere · with eco-friendly products, handcrafted in the Western Ghats."
5. **"What we stand for."** Four icon cards: Rooted in the Western Ghats, Direct from beekeepers, Fully handcrafted, Nothing added.
6. **Founder note.** The portrait `images.story.founderPortrait` is embedded and extracted. The quote, name and role are **placeholders in the design** ("[Founder's note — …]", "[Founder name]", "Founder, Beehills").
7. **"The hands behind every candle."** The note "Real people, named with their consent." and three photo cards: Local beekeepers, Our makers, From hive to workshop.
8. **"Growing from the hive."** A cream panel with four "Coming soon" tiles (3 × 3 pillars, 3 × 6 pillars, Jar candles, Multi-wick candles) and a "Notify me when they launch" button.

**Reusable:** `Breadcrumb`, `PageTitle`, `ImagePlaceholder`, `UnavailableButton`, the `images.story.*` photos, and lucide icons (already a dependency) for the four card icons.

### /gifting — Gifting
Sections:

1. **Hero.** A two-column layout:
   - left: eyebrow "Gifting", the title "Gifts that carry / the hills.", a paragraph, and two buttons, "Shop gift sets →" and "Corporate & bulk orders";
   - right: a 668px photo slot.
2. **"Gift sets"** (with the design note "Set contents and prices to confirm with Beehills"). Three cards, each with a badge, a photo, a name, `[₹ PRICE]`, a description, an "Add to cart" button and an "Add a note" button:
   - **The Duo** — badge "Most gifted"
   - **The Trio** — badge "Festive"
   - **The Collection** — badge "Grand gift"
3. **"For every occasion."** Four numbered cards: 01 Weddings & return gifts, 02 Festivals, 03 Housewarming, 04 Corporate gifting.
4. **"Packed by hand, with your words."** A forest panel with four steps (1–4) and a sample note card: "A NOTE FOR YOU · [Your message…] · — [From]".
5. **"Corporate & bulk."** "Gifting for teams, weddings and events", a photo slot, and an enquiry form. Fields: Your name, Company, Email, Phone / WhatsApp (+91), Quantity, Occasion (select, default "Corporate gifting"), Message. Button: "Send enquiry →". The footer links here as `#corporate`.

**The PDF has no embedded photos.** All five photo slots are placeholders.

**Reusable:**
- `Input`: the `underline` variant was made for this enquiry form.
- `Textarea`, `Select`, `Field`.
- `UnavailableButton`, `ImagePlaceholder`, `formatPrice` / `[₹ PRICE]`.
- The homepage `GiftSet` pattern for disabled add-to-cart.

### /contact — Contact
Sections:

1. **Breadcrumb and title.** "We'd love to / hear from you.", with a description on the right.
2. **Four contact cards.** The first is forest-coloured, the other three cream:
   - **WhatsApp** — [+91 NUMBER], "Fastest for orders…"
   - **Email** — [hello@beehills.in], "We reply within [1–2] working days."
   - **Gifting** — "Bulk & corporate", "Weddings, festivals and teams."
   - **Instagram** — @beehills, "Behind the scenes…"
3. **"Send us a message" form.** Fields: Name, Email, Phone (optional, +91), Topic (select, "A question about a candle"), Order number (if any, "#1001"), Message. Button: "Send message →".
4. **"Our workshop" card.** A map area with an illustration and a pin, plus the design note "Map embed goes here". Below it: "Handcrafted in the Western Ghats", [Business address], [City], [State] [PIN], India, and "Mon–Sat, 10am–6pm IST".
5. **Honey band.** "Looking for a quick answer?" with a "Visit help & FAQ →" button.

**Reusable:**
- The `Input` `bordered` variant, which was made for Contact; `Textarea`, `Select`, `Field`.
- The illustrations `hillsContactMap` and `mapPin`, already extracted.
- `siteContent.contact` holds the same placeholders the footer uses.

### /help — Help, FAQ & care
Sections:

1. **Title.** "How can we help?" Below it, a search field ("Search ingredients, sizes, shipping…") with a Search button, and five chip tabs: FAQ (active), Burn & care, Sizes, Shipping & returns, Policies.
2. **FAQ.** "Everything you might want to know before your first burn." on the left, and an 8-question accordion on the right. **Only the first question has an answer in the design**; the other seven are collapsed with no text.
3. **"Burn & care."** A forest panel with the note "Burn times to be confirmed from Beehills' own tests." and six numbered cards. One contains a placeholder: "Trim … to about [5 mm]".
4. **"Sizes (diameter × height)."** A table with columns Size, Diameter, Height, Approx. burn time and Status:
   - five rows marked "Available", with burn times "[X] hrs";
   - four rows marked "Coming soon" (3 × 3, 3 × 6, Jar candle, Multi-wick).
5. **Shipping and Returns & refunds.** Two cards of bullet points, almost all of them placeholders ([X] days, [₹ AMOUNT], [₹ CHARGE], "[Return window… — to confirm]").
6. **Four policy link cards.** Privacy policy, Terms of service, Shipping policy and Refund policy, each with an arrow.
7. **Honey band.** "Still have a question?" with a "Contact us →" button.

**Reusable:**
- `Accordion` with the plain icon, as in the FAQ.
- `Input` `pill-light` (made for Help search), `Chip`, `Badge`.
- The homepage FAQ's `ANSWER_PENDING` placeholder convention.
- `SizeGuideTable` (shop) has different columns, so it would serve as a pattern rather than being reused directly.

### 404 — Page not found (optional)
- A cream panel with a large "404" (the "0" in honey), "This path got lost in the hills.", a paragraph, and three buttons: "Back to home" (forest), "Shop candles →" (honey) and "Get help" (outline).
- Layered hills along the bottom; the `hills404` illustration is already extracted.
- Footer B below.

---

## B. Missing requirements

### B1. Missing business information
Each item stays as a placeholder; nothing will be invented.

| Item | Pages | Design shows |
|---|---|---|
| WhatsApp number | Contact, footer | [+91 NUMBER] |
| Email address | Contact, footer | [hello@beehills.in] |
| Instagram profile link | Contact, homepage | "@beehills" (the handle is in the design; the URL isn't confirmed) |
| Email reply time | Contact | [1–2] working days |
| Workshop address, city, state, PIN | Contact, footer | [Business address], [City], [State] [PIN] |
| Opening hours | Contact, footer | "Mon–Sat, 10am–6pm IST", not in brackets but needs confirming |
| Map location | Contact | "Map embed goes here" |
| Founder's note, name and portrait consent | Story | [Founder's note…], [Founder name] |
| Names and consent for people photos | Story | "Real people, named with their consent." |
| Gift set contents and prices | Gifting | [₹ PRICE] ×3, plus "Set contents and prices to confirm" |
| Burn times | Help | [X] hrs ×5, plus "to be confirmed from Beehills' own tests" |
| Wick trim length | Help | [5 mm] |
| Dispatch time, delivery time, free-shipping threshold, shipping charge | Help, announcement bar | [X], [X–Y], [₹ AMOUNT], [₹ CHARGE] |
| Return window, damage-claim window, refund time | Help | [Return window…], [X] days |
| Privacy, Terms, Shipping and Refund policy text | Help, footer | Not designed |
| Answers to 7 of the 8 FAQ questions | Help | Not in the design |
| Contact form "Topic" options and corporate "Occasion" options | Contact, Gifting | Only the default value is shown |

### B2. Unavailable images
- **Embedded and already extracted:**
  - Process: the hero and all six step photos;
  - Story: the hero and the founder portrait.
- **Placeholder slots in the design, with no image provided:**

| Page | Slot (design caption) | Closest existing photo, if you want one used |
|---|---|---|
| Process | Raw honeycomb | `general.honeycombCloseup` / `homepage.whyBeeswaxHoneycomb` |
| Process | Coconut oil in a glass bottle | None (`process.step03` shows oil being poured) |
| Process | Cotton wick spool | None |
| Story | Beekeeper beside the hives | `homepage.storyFilmBeekeeper` |
| Story | Candle maker in the workshop | `homepage.storyFilmCandleMaker` |
| Story | Raw beeswax handed over | None |
| Gifting | Candle in its forest-green gift tube with lid (hero) | `products.pillar2x3GreenTube` |
| Gifting | Closed gift tube | `products.giftTubeCreamRibbon` (used on Login) |
| Gifting | Open tube with pillar | `products.pillarGreenTubeLinen` |
| Gifting | All five pillars in a box | None (`homepage.giftSetBox` shows a different set) |
| Gifting | Stack of green gift tubes with ribbons | None |

### B3. Unsupported functionality
These have no backend in Stages 1–6.

| Control | Page | Why it can't work yet |
|---|---|---|
| "Send message" contact form | Contact | No contact or enquiry model or endpoint, no confirmed recipient address, no spam protection |
| "Send enquiry" corporate form | Gifting | Same as above |
| Gift set "Add to cart" | Gifting | No gift-set products in the catalogue |
| "Add a note" | Gifting | No gift-note field (the Stage 5 decision: no gift note) |
| "Notify me when they launch" | Story | No sign-up backend (Shop's "Notify me" is already disabled) |
| Help search | Help | No search backend |
| Policy cards | Help | No policy pages |
| Map embed | Contact | No address or location |
| WhatsApp and Instagram links | Contact | Number and URL not confirmed (`siteContent` has `href: null`) |
| Newsletter | All pages (footer) | Already disabled since Stage 1 |

### B4. Unclear design details
1. **Story hero caption vs photo.** The caption says "Western Ghats ridges with flowering plants", but the embedded photo shows lit candles and a gift. I'd follow the embedded photo and not render the caption, since captions are designer notes (Stage 1 convention).
2. **Help tabs.** It isn't clear whether they filter the page or jump to sections. Each tab matches a section on the page, so in-page links are the natural reading.
3. **Help FAQ.** Seven answers are missing (see C6).
4. **Visible design notes.** "Set contents and prices to confirm with Beehills" (Gifting), "Burn times to be confirmed from Beehills' own tests." (Help) and "Map embed goes here" (Contact) are written in page typography. Should they appear on the live page?
5. **Forms.** Should they be shown disabled exactly as designed with a visible "Coming soon", or not at all?
6. **404.** Not on the candidate list, but designed. A site-wide 404 (`app/not-found.tsx`) sits outside the `(site)` layout, so it has to include the header and footer itself. It would also change the look of the Stage 4 product-not-found page. A 404 status is kept either way.
7. **Getting to `/contact`.** Only Help's "Contact us →" button links there; the footer's Contact column is plain text. Adding a nav or footer link would be a design change.

### B5. Dependencies
- **Gift-set purchasing** needs gift-set products and variants in the catalogue (database records, which are a business decision).
- **Contact and enquiry forms** need a backend:
  - storage (no model exists, and schema changes are excluded), or email through `lib/email.ts` (Resend) with a confirmed recipient;
  - rate limiting and spam protection;
  - a later stage.
- **Policy cards and footer policy links** need policy pages (not designed).
- **"Track your order"** stays disabled in the footer.
- **Existing links that will start working once the pages exist:**
  - header: Our Process, Story, Gifting;
  - footer: Our story, Our process, `/story#western-ghats`, `/gifting#corporate`, `/help#shipping` / `#burn-care` / `#faq`;
  - homepage: "See how it's made" and gift CTAs;
  - product page: "See our process →".

  So these anchor ids must be implemented exactly: `western-ghats`, `corporate`, `shipping`, `burn-care`, `faq`.

---

## C. Proposed Stage 7 plan

### C1. Pages
The five candidate pages are recommended: `/process`, `/story`, `/gifting`, `/contact` and `/help`. The 404 page is optional (decision D1).

### C2. Order
1. **`/process`** first: all photos exist and there are no forms, so it sets the shared section patterns.
2. **`/story`**: also has embedded photos, and reuses the cards and coming-soon pattern.
3. **`/help`**: accordion, table, chips and the honey band.
4. **`/contact`**: shares the honey band; disabled form.
5. **`/gifting`**: the most placeholders, plus a disabled form and disabled purchase buttons.
6. **404 page**, if approved.
7. Regression across Stages 1–6, then screenshots and the report.

### C3. Files to create
- **Routes:**
  - `app/(site)/process/page.tsx`
  - `app/(site)/story/page.tsx`
  - `app/(site)/gifting/page.tsx`
  - `app/(site)/contact/page.tsx`
  - `app/(site)/help/page.tsx`
  - 404, if approved: `app/not-found.tsx`, which would render the header and footer itself, or `app/(site)/not-found.tsx` together with a catch-all.
- **Content** (all copy from the PDFs; placeholders stay in [brackets]):
  - `lib/content/process.ts`
  - `lib/content/story.ts`
  - `lib/content/gifting.ts`
  - `lib/content/contact.ts`
  - `lib/content/help.ts`
  - `lib/content/not-found.ts` (if approved)
- **Page section components:** one folder per page (`components/process/`, `components/story/`, `components/gifting/`, `components/contact/`, `components/help/`), following the existing `components/home/` and `components/product/` pattern.
- **Shared components**, only where two or more pages use them (in `components/sections/`):
  - `honey-cta-band.tsx`: Contact "Looking for a quick answer?" and Help "Still have a question?";
  - `info-card.tsx`: the numbered or icon card shared by Process "What we leave out", Story "What we stand for", Gifting "For every occasion" and Help "Burn & care", if their measurements match closely enough. Otherwise the cards stay per page;
  - `disabled-form.tsx`, or a field-row helper: Contact and Gifting forms, disabled as designed.
- **Tests:** `documentation/stage7/browser-tests/` (CDP scripts, as in Stages 5 and 6).

### C4. Files to modify
- `lib/content/images.ts`: only if D3 approves reusing existing photos (new entries; no new image files).
- No changes to Stages 1–6 components are planned. `navigation.ts` already points to the right routes and anchors. If something genuinely blocks, I'll report it rather than change approved work.

### C5. Working vs disabled controls
| Works | Disabled, with a visible "Coming soon" |
|---|---|
| Every page and anchor link: Process CTAs (`/shop`, `/story`); Gifting hero buttons (`#gift-sets`, `#corporate`); Contact "Visit help & FAQ" (`/help`); Help "Contact us" (`/contact`); Help tabs (in-page anchors, D4); 404 buttons (`/`, `/shop`, `/help`) | Contact form; corporate enquiry form; gift set "Add to cart" and "Add a note"; Story "Notify me"; Help search; policy cards; WhatsApp and Instagram until confirmed |
| Help FAQ accordion (keyboard accessible, as on the homepage) | The map stays an illustration |

All pages are Server Components and static (prerendered), with no database access. Only the accordion uses client code, through the existing `Accordion`.

### C6. Help FAQ answers (needs decision D2)
- **Option A:** keep the homepage convention, "[Answer to be confirmed by BeeHills.]", for all seven.
- **Option B:** answer only from copy that already appears in the approved PDFs, and keep a placeholder where no copy exists:

| Question | Option B source |
|---|---|
| Where does the beeswax come from? | Process Step 01 copy |
| Do the candles have any fragrance? | "No fragrance — only the natural character of beeswax." (Process) |
| How are the candles made? | Summary of the Process steps, with a link to `/process` |
| What sizes are available? | Points to the Sizes table on the same page |
| Do you ship across India? | "We ship across India." (Help shipping card) |
| Why does my candle look slightly different from the photos? | Placeholder |
| How long does a candle burn? | Placeholder (burn times unconfirmed) |

### C7. Test plan
- **Static checks:** TypeScript, ESLint and the production build. All five pages should prerender as static (○), and `/process`, `/story` and `/gifting` should stop returning 404.
- **Browser checks (CDP, real mouse and keyboard), per page:**
  - headings and sections in order;
  - every link and anchor target, including the footer anchors;
  - Help tabs scroll to the right sections;
  - the FAQ accordion works by mouse and keyboard;
  - disabled controls can't be clicked, typed into or tabbed to, and send no requests;
  - no form sends data;
  - the header link for the current page is highlighted;
  - all images load and have alt text; placeholders carry accessible labels;
  - no console errors;
  - the 404 page returns a real 404 status, if built.
- **Regression:**
  - the Stage 5 cart suite;
  - the Stage 4 product, keyboard and navigation suites;
  - the Stage 6 login and merge end-to-end suite, on a newly created throwaway database (no real database writes).
- **Data:** no database reads or writes from the content pages.

### C8. Screenshots and PDF comparison
- Full-page screenshots of each page at 1280, 1440 and 1920px, saved in `documentation/stage7/`.
- At 1440, side-by-side PDF/build comparison images, plus CDP measurements of key anchors (titles, section tops, card boxes, photo boxes, form fields, page height) against the PDF coordinates. Target: within about 3px, as in Stages 5 and 6.
- Intended differences will be listed: placeholders, disabled states, and design captions that aren't rendered.

---

## D. Decisions needed

- **D1. 404 page.** Include the designed 404 in Stage 7 (recommended, small)? It would replace the default 404 site-wide, including product-not-found pages.
- **D2. Help FAQ answers.** Option A (all placeholders) or Option B (answers from approved PDF copy only, placeholders elsewhere)?
- **D3. Photo slots without images.** Should each one:
  - show a neutral labelled placeholder (Stage 1 convention, recommended where no good match exists), or
  - reuse the closest existing photo (table B2), as Login did with the gift tube?

  Please decide per slot, or as a rule.
- **D4. Help tabs.** In-page anchor links, with "FAQ" shown active as designed (recommended), or no interaction?
- **D5. Forms.** Contact and corporate enquiry forms shown exactly as designed, but disabled, with "Send message" / "Send enquiry" labelled "Coming soon" (recommended)? Their real submission would be a later stage that needs a backend decision.
- **D6. Visible design notes.** Show or hide "Set contents and prices to confirm with Beehills", "Burn times to be confirmed from Beehills' own tests." and "Map embed goes here"? Recommended:
  - hide "Map embed goes here", which is a designer note;
  - keep the other two, because they tell visitors the information is pending.
- **D7. Story hero caption mismatch.** Use the embedded candles photo and drop the caption (recommended)?
- **D8. Gift sets.** Show all three as designed, with `[₹ PRICE]` and disabled "Add to cart" / "Add a note"? Confirm there will be no gift-set products in the database during Stage 7.
- **D9. Placeholders shown on the live page.** Confirm that the bracketed values in B1 ([+91 NUMBER], [X] hrs, and so on) stay visible, as on the existing pages.
- **D10. Contact discoverability.** Leave navigation unchanged (only Help links to `/contact`), or add a link? Adding one would change the approved footer or header design.
