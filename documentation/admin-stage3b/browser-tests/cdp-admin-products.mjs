// Admin Stage 3B — Products list, add and edit, real Chrome via CDP against
// `next start`. Presentation only: no API calls, no database. Checks the
// approved adjustments ("Available" label, placeholders, restock request
// states), filters, local availability changes (no network, no fake success),
// add/edit navigation, the admin not-found page, sidebar highlighting, and
// dashboard / orders / public-site regressions. Writes 1x and 2x screenshots.
//
// usage: node cdp-admin-products.mjs <chrome> <profileDir> <baseUrl> <outDir>
// Put <profileDir> on G: but OUTSIDE the project folder: Tailwind scans the
// project tree during `next build` and a locked Chrome profile file breaks it.
import { spawn, spawnSync } from "node:child_process"
import { mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"

const [chrome, profile, base, outDir] = process.argv.slice(2)
mkdirSync(path.join(outDir, "screenshots"), { recursive: true })
mkdirSync(path.join(outDir, "logs"), { recursive: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let passed = 0, failed = 0
const ok = (cond, label) => { if (cond) passed++; else failed++; console.log(`  ${cond ? "PASS" : "FAIL"}  ${label}`) }

const port = 9386
const proc = spawn(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--user-data-dir=${profile}-${Date.now()}`, `--remote-debugging-port=${port}`, "--window-size=1440,1000", "about:blank"], { stdio: "ignore" })
process.on("exit", () => {
  if (process.platform === "win32") spawnSync("taskkill", ["/F", "/T", "/PID", String(proc.pid)], { stdio: "ignore" })
  else proc.kill()
})
process.on("uncaughtException", (error) => { console.error(error); process.exit(2) })
process.on("unhandledRejection", (error) => { console.error(error); process.exit(2) })

const consoleLines = []
const requests = []
let wsUrl
for (let i = 0; i < 60 && !wsUrl; i++) {
  try { wsUrl = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === "page")?.webSocketDebuggerUrl } catch {}
  if (!wsUrl) await sleep(250)
}
const ws = new WebSocket(wsUrl)
await new Promise((r) => ws.addEventListener("open", r))
let id = 0
const pending = new Map()
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data)
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) }
  if (m.method === "Runtime.consoleAPICalled") consoleLines.push(`${m.params.type}: ` + m.params.args.map((a) => a.value ?? a.description ?? "").join(" "))
  if (m.method === "Runtime.exceptionThrown") consoleLines.push("exception: " + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text))
  if (m.method === "Network.requestWillBeSent") requests.push(m.params.request.url)
})
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expr) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result.result?.value
await send("Runtime.enable"); await send("Page.enable"); await send("Network.enable")
await send("Emulation.setFocusEmulationEnabled", { enabled: true })
const viewport = (width, height, deviceScaleFactor = 1) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor, mobile: false })

async function settle() {
  await sleep(300)
  for (let i = 0; i < 80 && (await ev("document.readyState")) !== "complete"; i++) await sleep(150)
  await ev("document.fonts.ready.then(()=>1)")
  await sleep(700)
}
async function open(url) { await send("Page.navigate", { url: base + url }); await settle() }
async function shot(name, clip) {
  const r = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 } } : {}) })
  writeFileSync(path.join(outDir, "screenshots", name), Buffer.from(r.result.data, "base64"))
}
const box = (sel) => ev(`(() => { const r = document.querySelector(${JSON.stringify(sel)})?.getBoundingClientRect(); return r ? { x: r.left, y: r.top, w: r.width, h: r.height } : null })()`)
async function clickAt(r) {
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: r.x + r.w / 2, y: r.y + r.h / 2, button: "left", clickCount: 1 })
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: r.x + r.w / 2, y: r.y + r.h / 2, button: "left", clickCount: 1 })
  await sleep(350)
}
async function click(sel) {
  await ev(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({ block: "center" })`)
  await clickAt(await box(sel))
}
/** Click the availability option `label` inside the row for product `name`. */
async function setRow(name, label) {
  const r = await ev(`(() => { const li = [...document.querySelectorAll('ul[aria-label="Products (sample data)"] li')].find((x) => x.querySelector('p')?.textContent === ${JSON.stringify(name)}); li.scrollIntoView({ block: "center" }); const l = [...li.querySelectorAll('label')].find((x) => x.textContent.trim() === ${JSON.stringify(label)}); const b = l.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height } })()`)
  await clickAt(r)
}
/** Type into the element returned by the page-side expression `elExpr`. */
async function typeInto(elExpr, text) {
  await ev(`(() => { const i = ${elExpr}; i.scrollIntoView({ block: "center" }); i.focus(); i.select(); })()`)
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 })
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 })
  if (text) await send("Input.insertText", { text })
  await sleep(250)
}
const main = () => ev(`document.querySelector('main').innerText`)
const rowNames = () => ev(`[...document.querySelectorAll('ul[aria-label="Products (sample data)"] li p:first-child')].map((p) => p.textContent)`)
const cards = () => ev(`[...document.querySelectorAll('div[aria-label="Filter by availability"] button')].map((b) => b.innerText.replace(/\\s+/g, ' ').trim() + (b.getAttribute('aria-pressed') === 'true' ? ' *' : ''))`)
const waiting = () => ev(`[...document.querySelectorAll('ul[aria-label="Restock requests (sample data)"] li')].map((li) => li.innerText.replace(/\\s+/g, ' ').trim())`)
const field = (label) => `(() => { const l = [...document.querySelectorAll('main label')].find((x) => x.textContent.trim() === ${JSON.stringify(label)}); return document.getElementById(l.htmlFor) })()`
const navState = () => ev(`({ current: [...document.querySelectorAll('nav[aria-label="Admin"] [aria-current="page"]')].map((a) => a.querySelector('span.truncate').textContent), disabled: [...document.querySelectorAll('nav[aria-label="Admin"] [aria-disabled="true"]')].map((a) => a.querySelector('span.truncate').textContent) })`)
const FAKE_SUCCESS = /\b(saved|success|successfully|created|updated|email(s)? sent|was sent|notified|delivered)\b/i
const ROWS = ["Pillar candle 2 × 3 in", "Pillar candle 2 × 4 in", "Pillar candle 2 × 6 in", "Pillar candle 2.5 × 3 in", "Pillar candle 2.5 × 6 in", "The Duo — gift set", "The Trio — gift set", "The Collection", "Pillar candle 3 × 3 in", "Pillar candle 3 × 6 in", "Jar candle", "Multi-wick candle"]

await viewport(1440, 1000)

// ---------- A. list ----------
console.log("A. /admin/products")
const r1 = await fetch(base + "/admin/products")
ok(r1.status === 200, `GET /admin/products → ${r1.status}`)
await open("/admin/products")
ok(await ev("document.title") === "Products · BeeHills Admin", `title "${await ev("document.title")}"`)
ok(/noindex/.test(await ev(`document.querySelector('meta[name="robots"]')?.content`)), "noindex (admin layout)")
let t = await main()
ok(t.includes("Catalogue / Products") && t.includes("Sample data") && (await ev(`document.querySelector('main h1').textContent`)) === "Products", "breadcrumb, Sample data tag, h1")
ok(JSON.stringify(await cards()) === JSON.stringify(["All 12 products *", "Available 6 on sale", "Out of stock 2 showing “Notify me”", "Coming soon 4 taking waitlist"]), `cards: ${(await cards()).join(" | ")}`)
ok(JSON.stringify(await rowNames()) === JSON.stringify(ROWS), "12 product rows in PDF order")
for (const v of ["₹399", "₹449", "₹549", "₹499", "₹690", "₹1,150", "₹1,490", "₹2,890", "[₹]", "Pillar · launch size", "2 × 3 + 2 × 6 in · green tube", "2 × 3, 2 × 4, 2 × 6 in · note", "All five launch sizes, boxed", "Waitlist: 52", "Waitlist: 37", "Waitlist: 88", "Waitlist: 41", "What “Out of stock” does", "The Shop and product page show “Out of stock”.", "Add to cart is replaced by “Notify me”.", "[Gift-set behaviour — to be confirmed]", "Switch back to Available and everyone waiting gets an email.", "[Store update wording — to be confirmed]", "Recent changes", "Today, 9:40 am", "Yesterday", "18 Nov", "12 Nov", "Waiting for restock", "14 people", "9 people", "See waitlists ›"]) ok(t.includes(v), `shows "${v}"`)
ok(!/\bIn stock\b/.test(t), "\"In stock\" never shown (approved label: Available)")
ok(!/updates straight away|Gift sets that include it are paused/i.test(t), "unconfirmed claims replaced by placeholders")
ok(JSON.stringify(await ev(`[...document.querySelectorAll('ul[aria-label="Recent availability changes (sample data)"] li')].map((li) => li.innerText.replace(/\\s+/g, ' '))`)) === JSON.stringify(["2.5 × 6 in pillar → Out of stock Today, 9:40 am", "2 × 4 in pillar → Out of stock Yesterday", "2 × 3 in pillar → Available 18 Nov", "Jar candle → Coming soon 12 Nov"]), "recent changes (with Available label)")
ok(JSON.stringify(await waiting()) === JSON.stringify(["2.5 × 6 in pillar 14 people Pending", "2 × 4 in pillar 9 people Pending"]), `waiting for restock: ${(await waiting()).join(" | ")}`)
ok(!/\b(Sent|Failed)\b/.test(t) && !FAKE_SUCCESS.test(t), "no Sent/Failed sample rows, no success wording")
ok((await ev(`document.querySelector('p[role="status"]').className.includes('sr-only')`)), "preview note hidden until something changes")
await shot("a-products-viewport-1440x1000.png")

// ---------- B. filters ----------
console.log("B. filters")
const reqBefore = requests.length
await click('div[aria-label="Show"] button:nth-child(3)')
ok(JSON.stringify(await rowNames()) === JSON.stringify(["Pillar candle 2 × 4 in", "Pillar candle 2.5 × 6 in"]), "Out of stock filter → 2 rows")
ok((await cards())[2].endsWith("*"), "matching summary card is selected too")
await click('div[aria-label="Show"] button:nth-child(4)'); ok((await rowNames()).length === 4, "Coming soon → 4 rows")
await click('div[aria-label="Show"] button:nth-child(2)'); ok((await rowNames()).length === 6, "Available → 6 rows")
await click('div[aria-label="Filter by availability"] button:nth-child(3)'); ok((await rowNames()).length === 2 && await ev(`document.querySelector('div[aria-label="Show"] button:nth-child(3)').getAttribute('aria-pressed')`) === "true", "clicking the Out of stock card filters and syncs the segmented control")
await click('div[aria-label="Show"] button:nth-child(1)'); ok((await rowNames()).length === 12, "All → 12")

// ---------- C. local availability ----------
console.log("C. local availability changes")
await setRow("Pillar candle 2 × 4 in", "Available")
ok(JSON.stringify(await cards()) === JSON.stringify(["All 12 products *", "Available 7 on sale", "Out of stock 1 showing “Notify me”", "Coming soon 4 taking waitlist"]), `counts follow: ${(await cards()).join(" | ")}`)
ok(JSON.stringify(await waiting()) === JSON.stringify(["2.5 × 6 in pillar 14 people Pending", "2 × 4 in pillar 9 people Ready to notify — sending not connected"]), "2 × 4 in → Available: requests 'Ready to notify — sending not connected'")
t = await main()
ok(t.includes("Availability changes here are a preview in this browser only — nothing is saved or sent."), "preview-only note shown after a change")
ok(!/\b(Sent|Failed)\b/.test(t) && !FAKE_SUCCESS.test(t.replace("nothing is saved or sent", "")), "no fake save / email success")
await shot("c-products-local-change.png", { x: 248, y: 230, width: 1192, height: 770 })
await setRow("Pillar candle 2 × 3 in", "Coming soon")
ok((await cards())[3].startsWith("Coming soon 5"), "2 × 3 in → Coming soon: Coming soon 5")
await setRow("Pillar candle 2 × 4 in", "Out of stock"); await setRow("Pillar candle 2 × 3 in", "Available")
ok(JSON.stringify(await waiting()) === JSON.stringify(["2.5 × 6 in pillar 14 people Pending", "2 × 4 in pillar 9 people Pending"]) && await ev(`document.querySelector('p[role="status"]').className.includes('sr-only')`), "back to the sample state → Pending again, note hidden")
const radio = `input[name="availability-pillar-candle-2x6"][value="available"]`
await ev(`document.querySelector(${JSON.stringify(radio)}).focus()`)
await send("Input.dispatchKeyEvent", { type: "keyDown", key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 }); await sleep(250)
ok(await ev(`document.querySelector('input[name="availability-pillar-candle-2x6"]:checked').value`) === "out-of-stock" && /rgb\(14, 77, 8\)/.test(await ev(`getComputedStyle(document.activeElement.closest('label')).boxShadow`)), "keyboard: Arrow key moves the choice, focus ring visible")
const filterRequests = requests.slice(reqBefore).filter((u) => !/_rsc=/.test(u))
ok(filterRequests.length === 0, `filters and availability changes sent no data requests (${filterRequests.length})`)

// ---------- D. navigation ----------
console.log("D. add / edit navigation")
await open("/admin/products")
const edits = await ev(`[...document.querySelectorAll('ul[aria-label="Products (sample data)"] li')].map((li) => ({ name: li.querySelector('p').textContent, href: li.querySelector('a[href]')?.getAttribute('href') ?? null, disabled: li.querySelector('button[aria-label^="Edit"]')?.disabled ?? null }))`)
ok(edits.filter((e) => e.href).length === 1 && edits.find((e) => e.href)?.href === "/admin/products/pillar-candle-2-5x6", "only Pillar candle 2.5 × 6 in links to an edit page")
ok(edits.filter((e) => e.disabled === true).length === 11, "11 other edit buttons disabled")
await click('a[href="/admin/products/pillar-candle-2-5x6"]'); await settle()
ok(await ev("location.pathname") === "/admin/products/pillar-candle-2-5x6", `edit → ${await ev("location.pathname")}`)
await click('main header a[href="/admin/products"]'); await settle()
ok(await ev("location.pathname") === "/admin/products", "breadcrumb → /admin/products")
await click('main header a[href="/admin/products/new"]'); await settle()
ok(await ev("location.pathname") === "/admin/products/new", "+ Add product → /admin/products/new")

// ---------- E. edit page ----------
console.log("E. /admin/products/pillar-candle-2-5x6")
await open("/admin/products/pillar-candle-2-5x6")
ok(await ev("document.title") === "Edit Pillar candle 2.5 × 6 in · BeeHills Admin", `title "${await ev("document.title")}"`)
t = await main()
ok(t.includes("Products") && t.includes("Edit ·") && t.includes("Sample data") && (await ev(`document.querySelector('main h1').textContent`)) === "Pillar candle 2.5 × 6 in", "breadcrumb, Sample data, h1")
for (const [label, value] of [["Product name", "Pillar candle 2.5 × 6 in"], ["Short line (shown under the name)", "Raw Western Ghats beeswax, hand-poured and hot-dipped."], ["Category", "Pillar candles"], ["Collections", "Launch sizes, Best sellers"], ["Tags", "tall, 2.5 inch, gifting"], ["Price (₹, incl. GST)", "690"], ["Compare-at price (₹)", ""], ["Cost per item (₹)", "210"], ["GST rate", "12%"], ["HSN code", "[HSN]"], ["SKU", "BH-P-25×6"], ["Max per order", "10"], ["Diameter (in)", "2.5"], ["Height (in)", "6"], ["Approx. burn time (hrs)", "[X]"], ["Shipping weight (g)", "420"], ["Ships in box", "Small — 1 tube"], ["URL", "beehills.in/products/pillar-candle-2-5×6"], ["Page title", "Beeswax Pillar Candle 2.5 × 6 in — Beehills"], ["Meta description", "Handmade raw beeswax pillar candle from the Western Ghats. No fragrance, no additives."], ["Care note", "Trim the wick to about [5 mm] before every burn. Let the first burn reach the edges."]]) {
  ok(await ev(`${field(label)}.value`) === value, `${label} = "${value}"`)
}
ok((await ev(`${field("Description")}.value`)).startsWith("Handcrafted from raw beeswax sourced directly"), "Description sample text")
ok(await ev(`document.getElementById('pf-status-select').value`) === "Active — on sale", "Status = Active — on sale")
ok(JSON.stringify(await ev(`[...document.querySelectorAll('section[aria-labelledby="pf-status"] input[type=checkbox]')].map((c) => c.checked)`)) === "[true,true,false,true]", "status flags as in the PDF")
ok(JSON.stringify(await ev(`[...document.querySelectorAll('section[aria-labelledby="pf-ingredients"] input[type=checkbox]')].map((c) => c.checked)`)) === "[true,true,true,true]", "ingredient boxes ticked")
ok(await ev(`document.querySelector('input[name="product-availability"]:checked').value`) === "out-of-stock", "availability Out of stock")
ok(t.includes("Shown as “Out of stock” on the store with a “Notify me” button. 14 people are waiting."), "waiting note: 14 people")
for (const v of ["Margin: ₹[x] ([x]%), worked out from price and cost.", "Units sold", "14", "₹9,660", "Page views", "1,240", "Drag to reorder · first image is the cover", "No stock counts — just tell the store whether customers can buy it right now."]) ok(t.replace(/\s+/g, " ").includes(v), `shows "${v}"`)
ok(!/\bIn stock\b/.test(t), "\"In stock\" never shown")
const dis = await ev(`[...document.querySelectorAll('main button[aria-label$="(coming soon)"], main input[disabled]')].map((b) => ({ label: b.getAttribute('aria-label'), disabled: b.disabled, checked: b.checked ?? null }))`)
for (const want of ["Preview on store", "Duplicate", "Save changes", "Archive product", "Upload images", "Email the waitlist when it’s back in stock"]) ok(dis.some((d) => d.label?.startsWith(want) && d.disabled), `disabled: ${want}`)
ok(dis.find((d) => d.label?.startsWith("Email the waitlist"))?.checked === true, "email-waitlist box ticked and disabled (automatic)")
const reqEdit = requests.length
await click('label:has(input[name="product-availability"][value="available"])')
ok((await main()).includes("14 people are waiting · Ready to notify — sending not connected."), "switch to Available → 'Ready to notify — sending not connected'")
await click('label:has(input[name="product-availability"][value="coming-soon"])')
ok((await main()).includes("[Coming soon note — to be confirmed]"), "switch to Coming soon → placeholder note")
await typeInto(field("Product name"), "Test name")
ok(await ev(`${field("Product name")}.value`) === "Test name" && await ev(`document.querySelector('main h1').textContent`) === "Pillar candle 2.5 × 6 in", "typing edits the field locally (title unchanged, nothing saved)")
await click('button[aria-label="Select image 2"]')
ok(await ev(`${field("Alt text for selected image")}.value`) === "Wide beeswax pillar candle on a plate with honeycomb and dried flowers" && await ev(`document.querySelector('button[aria-label="Select image 2"]').getAttribute('aria-pressed')`) === "true", "selecting image 2 shows its alt text")
await click('section[aria-labelledby="pf-status"] label:nth-child(3) input')
ok(await ev(`document.querySelectorAll('section[aria-labelledby="pf-status"] input[type=checkbox]')[2].checked`) === true, "Mark as New toggles locally")
await click('button[aria-pressed="false"]:not([aria-label])')
t = await main()
ok(!FAKE_SUCCESS.test(t), "no save / success wording after edits")
ok(requests.slice(reqEdit).filter((u) => !/_rsc=|\/_next\/image/.test(u)).length === 0, "form interactions sent no data requests")
const editH = Math.ceil(await ev("document.documentElement.scrollHeight"))
await viewport(1440, editH); await open("/admin/products/pillar-candle-2-5x6"); await shot("b-product-edit-full-1440.png")
await viewport(1440, editH, 2); await open("/admin/products/pillar-candle-2-5x6"); await shot("b-product-edit-full-1440-2x.png")
const editGeo = await ev(`[...document.querySelectorAll('main header, main section')].map((s) => { const r = s.getBoundingClientRect(); return (s.getAttribute('aria-labelledby') || s.tagName).padEnd(22) + ' y ' + r.top.toFixed(1) + '-' + r.bottom.toFixed(1) + ' x ' + r.left.toFixed(1) + '-' + r.right.toFixed(1) })`)
await viewport(1440, 1000)

// ---------- F. new page ----------
console.log("F. /admin/products/new")
await open("/admin/products/new")
ok(await ev("document.title") === "New product · BeeHills Admin" && await ev(`document.querySelector('main h1').textContent`) === "[New product]", "title + [New product] heading")
ok(await ev(`[...document.querySelectorAll('main input:not([type=checkbox]):not([type=radio]):not([disabled]), main textarea')].every((i) => i.value === '')`), "all text fields empty")
ok(await ev(`[...document.querySelectorAll('main select')].every((s) => s.value === '' && s.options[0].textContent === 'Select…')`), "selects start on Select…")
ok(await ev(`!document.querySelector('input[name="product-availability"]:checked')`), "no availability chosen")
t = await main()
ok(!/Performance|Archive product|Preview on store|Duplicate|people are waiting/.test(t), "edit-only parts hidden (Performance, Archive, Preview, Duplicate, waiting note)")
ok(await ev(`[...document.querySelectorAll('main button')].find((b) => b.textContent === 'Save changes').disabled`), "Save disabled")
await shot("d-product-new-viewport.png")
const newH = Math.ceil(await ev("document.documentElement.scrollHeight"))
await viewport(1440, newH); await open("/admin/products/new"); await shot("d-product-new-full-1440.png"); await viewport(1440, 1000)

// ---------- G. not found ----------
console.log("G. unknown product IDs")
for (const unknown of ["no-such-candle", "pillar-candle-2x3"]) {
  const res = await fetch(`${base}/admin/products/${unknown}`)
  await open(`/admin/products/${unknown}`)
  const nf = await ev(`({ h1: document.querySelector('main h1')?.textContent, shell: !!document.querySelector('[data-slot="admin-shell"]'), storefront: !!document.querySelector('header nav, footer, #top'), robots: document.querySelector('meta[name="robots"]')?.content })`)
  ok([200, 404].includes(res.status) && nf.h1 === "Product not found" && nf.shell && !nf.storefront && /noindex/.test(nf.robots ?? ""), `${unknown}: admin "Product not found" + noindex, no storefront (HTTP ${res.status})`)
}
await shot("e-product-not-found.png")

// ---------- H. sidebar ----------
console.log("H. sidebar")
for (const [url, want] of [["/admin/products", "Products"], ["/admin/products/new", "Products"], ["/admin/products/pillar-candle-2-5x6", "Products"], ["/admin/orders", "Orders"], ["/admin/orders/BH-1083", "Orders"], ["/admin", "Dashboard"]]) {
  await open(url); const n = await navState()
  ok(JSON.stringify(n.current) === JSON.stringify([want]), `${url}: active = ${n.current}`)
}
await open("/admin/products"); const n = await navState()
ok(n.disabled.length === 8 && !n.disabled.includes("Products") && !n.disabled.includes("Orders"), `8 disabled items: ${n.disabled.join(", ")}`)
await shot("f-sidebar-products-active.png", { x: 0, y: 0, width: 248, height: 560 })

// ---------- I. regressions ----------
console.log("I. dashboard + orders unchanged")
await open("/admin")
ok((await ev(`document.querySelectorAll('main button[aria-label$="(coming soon)"]').length`)) === 15 && (await ev(`document.querySelectorAll('main a[href]').length`)) === 0, "dashboard: 15 disabled controls, no links")
await open("/admin/orders")
ok((await ev(`document.querySelectorAll('section[aria-label="Orders (sample data)"] tbody tr').length`)) === 7, "orders: 7 sample rows")
await open("/admin/orders/BH-1083")
ok((await ev(`document.querySelector('main h1').textContent`)) === "Order #BH-1083", "order detail renders")

// ---------- J. public ----------
console.log("J. public website")
for (const url of ["/", "/shop", "/login"]) {
  await open(url)
  ok(await ev(`!!document.querySelector('header') && !!document.querySelector('footer') && !document.querySelector('[data-slot="admin-shell"]')`), `${url}: storefront shell, no admin`)
}

// ---------- screenshots + geometry ----------
const listH = 1300
await viewport(1440, listH); await open("/admin/products"); await shot("a-products-full-1440.png")
await viewport(1440, listH, 2); await open("/admin/products"); await shot("a-products-full-1440-2x.png")
const listGeo = await ev(`[...document.querySelectorAll('main header, main [aria-label="Filter by availability"], main section, main ul[aria-label="Products (sample data)"] li')].map((s) => { const r = s.getBoundingClientRect(); return (s.getAttribute('aria-labelledby') || s.getAttribute('aria-label') || s.tagName).padEnd(28) + ' y ' + r.top.toFixed(1) + '-' + r.bottom.toFixed(1) + ' x ' + r.left.toFixed(1) + '-' + r.right.toFixed(1) })`)
writeFileSync(path.join(outDir, "logs", "geometry.txt"), ["Products list:", ...listGeo, "", "Edit product:", ...editGeo].join(String.fromCharCode(10)) + String.fromCharCode(10))
await viewport(1440, 1000)

// ---------- K. console ----------
console.log("K. console")
const errors = consoleLines.filter((l) => /^(error|exception)/.test(l))
ok(errors.length === 0, `no console errors (${errors.length})`)
writeFileSync(path.join(outDir, "logs", "console.log"), consoleLines.join(String.fromCharCode(10)) + String.fromCharCode(10))

console.log(`${String.fromCharCode(10)}${passed} passed, ${failed} failed`)
ws.close()
process.exit(failed ? 1 : 0)
