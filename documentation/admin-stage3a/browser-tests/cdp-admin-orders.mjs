// Admin Stage 3A — Orders list + Order detail, real Chrome via CDP against
// `next start`. Presentation only: no API calls, no database. Checks the
// approved business-rule adjustments, sample counts, local filtering (no
// network), disabled controls, navigation, the admin not-found page, sidebar
// highlighting, and dashboard / public-site regressions. Also writes the 1x
// and 2x screenshots used for the PDF comparison.
//
// usage: node cdp-admin-orders.mjs <chrome> <profileDir> <baseUrl> <outDir>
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

const port = 9385
const proc = spawn(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--user-data-dir=${profile}-${Date.now()}`, `--remote-debugging-port=${port}`, "--window-size=1440,1000", "about:blank"], { stdio: "ignore" })
// Never leave the headless browser running if the script fails part-way
// (on Windows, kill Chrome's whole process tree, not just the launcher).
process.on("exit", () => {
  if (process.platform === "win32") spawnSync("taskkill", ["/F", "/T", "/PID", String(proc.pid)], { stdio: "ignore" })
  else proc.kill()
})
process.on("unhandledRejection", (error) => { console.error(error); process.exit(2) })
process.on("uncaughtException", (error) => { console.error(error); process.exit(2) })
const consoleLines = []
let wsUrl
for (let i = 0; i < 60 && !wsUrl; i++) {
  try { wsUrl = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === "page")?.webSocketDebuggerUrl } catch {}
  if (!wsUrl) await sleep(250)
}
const ws = new WebSocket(wsUrl)
await new Promise((r) => ws.addEventListener("open", r))
let id = 0
const pending = new Map()
const requests = []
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
  await sleep(600)
}
async function open(url) { await send("Page.navigate", { url: base + url }); await settle() }
async function shot(name, clip) {
  const r = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 } } : {}) })
  writeFileSync(path.join(outDir, "screenshots", name), Buffer.from(r.result.data, "base64"))
}
const box = (sel) => ev(`(() => { const r = document.querySelector(${JSON.stringify(sel)})?.getBoundingClientRect(); return r ? { x: r.left, y: r.top, w: r.width, h: r.height } : null })()`)
async function click(sel) {
  await ev(`document.querySelector(${JSON.stringify(sel)}).scrollIntoView({ block: "center" })`)
  const r = await box(sel)
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: r.x + r.w / 2, y: r.y + r.h / 2, button: "left", clickCount: 1 })
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: r.x + r.w / 2, y: r.y + r.h / 2, button: "left", clickCount: 1 })
  await sleep(400)
}
async function typeInto(sel, text) {
  await ev(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); i.focus(); i.select(); })()`)
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 })
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 })
  if (text) await send("Input.insertText", { text })
  await sleep(300)
}
async function choose(sel, value) {
  await ev(`(() => { const s = document.querySelector(${JSON.stringify(sel)}); const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set; set.call(s, ${JSON.stringify(value)}); s.dispatchEvent(new Event("change", { bubbles: true })); })()`)
  await sleep(300)
}
const rows = () => ev(`[...document.querySelectorAll('section[aria-label="Orders (sample data)"] tbody tr')].map((tr) => tr.querySelector('td').textContent.trim()).filter((t) => t.startsWith('#'))`)
const main = () => ev(`document.querySelector('main').innerText`)
const tab = (label) => `div[aria-label="Order status"] button:nth-child(${["All", "New", "Shipped", "Delivered", "Return requested", "Returned", "Cancelled"].indexOf(label) + 1})`
const navState = () => ev(`({ current: [...document.querySelectorAll('nav[aria-label="Admin"] [aria-current="page"]')].map((a) => a.textContent.replace(/\\d+$/, '').trim()), disabled: [...document.querySelectorAll('nav[aria-label="Admin"] [aria-disabled="true"]')].map((a) => a.querySelector('span.truncate').textContent), headingTags: [...document.querySelectorAll('nav[aria-label="Admin"] h2')].filter((h) => h.parentElement.querySelector('[data-slot="coming-soon"]')).map((h) => h.textContent) })`)
const ALL7 = ["#BH-1086", "#BH-1084", "#BH-1083", "#BH-1082", "#BH-1081", "#BH-1078", "#BH-1077"]

await viewport(1440, 1000)

// ---------- A. Orders page ----------
console.log("A. /admin/orders")
const r1 = await fetch(base + "/admin/orders")
ok(r1.status === 200, `GET /admin/orders → ${r1.status}`)
await open("/admin/orders")
ok(await ev("document.title") === "Orders · BeeHills Admin", `title "${await ev("document.title")}"`)
ok(/noindex/.test(await ev(`document.querySelector('meta[name="robots"]')?.content`)), "noindex (admin layout)")
ok(await ev(`document.querySelector('main h1').textContent`) === "Orders", "h1 Orders")
const t = await main()
ok(t.includes("Sales / Orders") && t.includes("Sample data"), "breadcrumb + visible Sample data tag")

// ---------- B. business rules (list) ----------
console.log("B. business rules — Orders list")
for (const banned of [/\bCOD\b/, /cash on delivery/i, /#BH-1085|#BH-1080|#BH-1079|Arun K\.|Divya P\.|Joseph M\./, /\b186\b/, /₹1,640|₹1,421/, /arrived damaged/i]) ok(!banned.test(t), `list has no ${banned}`)
ok(!(await ev(`[...document.querySelectorAll('tbody td:nth-child(6) span')].map((s) => s.textContent)`)).includes("Pending"), "no \"Pending\" payment status (that example was a COD row)")
ok(JSON.stringify(await rows()) === JSON.stringify(ALL7), `7 sample rows: ${(await rows()).join(", ")}`)
ok(JSON.stringify(await ev(`[...document.querySelectorAll('#orders-payment option')].map((o) => o.textContent)`)) === JSON.stringify(["All methods", "UPI", "Card", "RuPay card"]), "Payment options = values in the sample rows")
ok(JSON.stringify(await ev(`[...document.querySelectorAll('#orders-payment-status option')].map((o) => o.textContent)`)) === JSON.stringify(["Any", "Paid", "Refunded"]), "Payment status options = values in the sample rows")
const r1083 = await ev(`(() => { const tr = [...document.querySelectorAll('tbody tr')].find((r) => r.textContent.includes('#BH-1083')); const td = tr.querySelectorAll('td'); const nl = String.fromCharCode(10); return { total: td[6].innerText.trim().split(nl)[0], status: td[7].querySelector('button').innerText.trim().split(nl)[0] } })()`)
ok(r1083.total === "[To confirm]" && r1083.status === "[To confirm]", `#BH-1083 status/total pending confirmation (${r1083.status} / ${r1083.total})`)

// ---------- C. counts ----------
console.log("C. derived counts")
const tabs = await ev(`[...document.querySelectorAll('div[aria-label="Order status"] button')].map((b) => b.textContent + (b.disabled ? ' (disabled)' : '') + (b.getAttribute('aria-pressed') === 'true' ? ' *' : ''))`)
ok(JSON.stringify(tabs) === JSON.stringify(["All7 *", "New2", "Shipped2", "Delivered1", "Return requested0 (disabled)", "Returned0 (disabled)", "Cancelled1"]), `tabs: ${tabs.join(", ")}`)
ok((await ev(`document.querySelector('p[aria-live]').textContent`)) === "Showing 1–7 of 7 orders", "\"Showing 1–7 of 7 orders\"")

// ---------- D. local filtering ----------
console.log("D. local filtering (no network)")
const reqBefore = requests.length
await click(tab("New")); ok(JSON.stringify(await rows()) === '["#BH-1086","#BH-1084"]', "New → #BH-1086, #BH-1084")
ok((await ev(`document.querySelector('p[aria-live]').textContent`)) === "Showing 1–2 of 2 orders", "Showing 1–2 of 2 orders")
await click(tab("Shipped")); ok(JSON.stringify(await rows()) === '["#BH-1082","#BH-1081"]', "Shipped → #BH-1082, #BH-1081 (#BH-1083 is pending confirmation, in All only)")
await click(tab("Delivered")); ok(JSON.stringify(await rows()) === '["#BH-1077"]', "Delivered → #BH-1077")
await click(tab("Cancelled")); ok(JSON.stringify(await rows()) === '["#BH-1078"]', "Cancelled → #BH-1078")
await click(tab("Returned")); ok(JSON.stringify(await rows()) === '["#BH-1078"]', "Returned (0) disabled: click ignored")
await click(tab("All")); ok((await rows()).length === 7, "All → 7")
for (const [q, want] of [["1083", ["#BH-1083"]], ["#bh-1086", ["#BH-1086"]], ["priya", ["#BH-1086"]], ["Farhan", ["#BH-1081"]], ["rahul.v@", ["#BH-1083"]], ["98xxx", ["#BH-1083"]]]) {
  await typeInto("#orders-search", q); ok(JSON.stringify(await rows()) === JSON.stringify(want), `search "${q}" → ${want.join(", ")}`)
}
await typeInto("#orders-search", "zzz")
ok((await rows()).length === 0 && (await main()).includes("No sample orders match these filters.") && (await ev(`document.querySelector('p[aria-live]').textContent`)) === "Showing 0 of 0 orders", "no match → empty message, Showing 0 of 0")
await shot("e-orders-search-no-results.png", { x: 248, y: 250, width: 1192, height: 300 })
await typeInto("#orders-search", "")
await choose("#orders-payment", "Card"); ok(JSON.stringify(await rows()) === '["#BH-1084"]', "Payment Card → #BH-1084")
await choose("#orders-payment", "RuPay card"); ok(JSON.stringify(await rows()) === '["#BH-1081"]', "Payment RuPay card → #BH-1081")
await choose("#orders-payment", "UPI"); ok((await rows()).length === 5, "Payment UPI → 5 rows")
await choose("#orders-payment-status", "Refunded"); ok(JSON.stringify(await rows()) === '["#BH-1078"]', "UPI + Refunded → #BH-1078")
await click(tab("New")); ok((await rows()).length === 0, "UPI + Refunded + New → none")
await click(tab("All")); await choose("#orders-payment", ""); await choose("#orders-payment-status", "")
ok((await rows()).length === 7, "filters cleared → 7")
const filterRequests = requests.slice(reqBefore)
console.log("        requests during filtering: " + (filterRequests.join(" | ") || "none"))
ok(filterRequests.every((u) => /\/admin\/orders\/BH-1083/.test(u) && /_rsc=/.test(u)), `filtering fetched no data; only Next.js link prefetches of the sample detail page (${filterRequests.length})`)
await ev(`document.querySelector(${JSON.stringify(tab("All"))}).focus()`)
await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 }); await sleep(150)
await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", text: "\r", windowsVirtualKeyCode: 13 }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }); await sleep(300)
ok(JSON.stringify(await rows()) === '["#BH-1086","#BH-1084"]' && /rgb\(14, 77, 8\)/.test(await ev("getComputedStyle(document.activeElement).boxShadow")), "keyboard: Tab + Enter on New filters, focus ring visible")
await click(tab("All"))

// ---------- E. disabled controls (list) ----------
console.log("E. disabled controls — list")
const disList = await ev(`[...document.querySelectorAll('main button[aria-label$="(coming soon)"], main select[disabled]')].map((b) => ({ label: b.getAttribute('aria-label'), disabled: b.disabled, title: b.closest('[title]')?.title ?? '' }))`)
ok(disList.every((d) => d.disabled && /coming soon/i.test(d.title)), `${disList.length} disabled controls, each with a coming-soon tooltip`)
for (const want of ["Export CSV", "Create a manual order", "Date", "Type", "Previous page", "Page 2", "Page 3", "Next page", "Open order #BH-1086", "View gift note for order #BH-1081", "View gift note for order #BH-1077", "Track order #BH-1082", "Download invoice for order #BH-1077", "Add tracking number for order #BH-1083", "Change status of order #BH-1083"]) ok(disList.some((d) => d.label?.startsWith(want)), `disabled: ${want}`)
const links = await ev(`[...document.querySelectorAll('main a[href]')].map((a) => a.getAttribute('href'))`)
ok(JSON.stringify(links) === JSON.stringify(["/admin/orders/BH-1083", "/admin/orders/BH-1083#gift-note", "/admin/orders/BH-1083"]), `only #BH-1083 links: ${links.join(", ")}`)
const exportBg = await ev(`getComputedStyle([...document.querySelectorAll('main button')].find((b) => b.textContent === '+ Manual order')).color`)
ok(exportBg !== "rgb(14, 77, 8)", `Manual order is muted (${exportBg})`)

// ---------- screenshots (list) ----------
const listH = Math.ceil(await ev("document.documentElement.scrollHeight"))
await viewport(1440, listH); await open("/admin/orders"); await shot("a-orders-full-1440.png")
await viewport(1440, listH, 2); await open("/admin/orders"); await shot("a-orders-full-1440-2x.png")
const listGeo = await ev(`[...document.querySelectorAll('main header, main [aria-label="Order status"], main section, main p[aria-live]')].map((s) => { const r = s.getBoundingClientRect(); return (s.getAttribute('aria-label') || s.tagName).padEnd(24) + ' y ' + r.top.toFixed(1) + '-' + r.bottom.toFixed(1) + ' x ' + r.left.toFixed(1) + '-' + r.right.toFixed(1) })`)
const rowGeo = await ev(`[...document.querySelectorAll('main thead tr, main tbody tr')].map((s) => { const r = s.getBoundingClientRect(); return 'row y ' + r.top.toFixed(1) + '-' + r.bottom.toFixed(1) + ' h ' + r.height.toFixed(1) })`)
await viewport(1440, 1000)

// ---------- F. navigation ----------
console.log("F. navigation")
await open("/admin/orders")
await click('tbody a[href="/admin/orders/BH-1083"][aria-label]')
ok(await ev("location.pathname") === "/admin/orders/BH-1083", `Open → ${await ev("location.pathname")}`)
await settle()
ok(await ev(`document.querySelector('main h1').textContent`) === "Order #BH-1083", "detail h1")
await click('main header a[href="/admin/orders"]')
ok(await ev("location.pathname") === "/admin/orders", "breadcrumb → /admin/orders")
await send("Page.navigateToHistoryEntry", { entryId: (await send("Page.getNavigationHistory")).result.entries.at(-2).id }); await settle()
ok(await ev("location.pathname") === "/admin/orders/BH-1083", "Back → detail")
const hist = (await send("Page.getNavigationHistory")).result
await send("Page.navigateToHistoryEntry", { entryId: hist.entries[hist.currentIndex + 1].id }); await settle()
ok(await ev("location.pathname") === "/admin/orders", "Forward → orders")
await click('tbody a[href="/admin/orders/BH-1083"]:not([aria-label])')
ok(await ev("location.pathname") === "/admin/orders/BH-1083", "order-number link → detail")
await open("/admin/orders")
await click('a[href="/admin/orders/BH-1083#gift-note"]'); await settle()
const gift = await ev(`(() => { const r = document.getElementById('gift-note').getBoundingClientRect(); return { hash: location.hash, top: r.top } })()`)
ok(gift.hash === "#gift-note" && gift.top >= -2 && gift.top < 200, `View note → #gift-note in view (top ${gift.top.toFixed(0)})`)

// ---------- G. detail page ----------
console.log("G. /admin/orders/BH-1083")
await open("/admin/orders/BH-1083")
ok(await ev("document.title") === "Order #BH-1083 · BeeHills Admin", `title "${await ev("document.title")}"`)
const d = await main()
for (const v of ["Orders", "#BH-1083", "Sample data", "Paid · UPI", "Placed 21 Nov 2026, 11:05 am · from website · contains a gift note", "Placed", "21 Nov, 11:05 am", "Confirmed", "21 Nov, 11:40 am", "Packed", "21 Nov, 4:15 pm", "Shipped", "Delivered", "Mark as shipped", "Notify customer by email", "and WhatsApp", "The Trio — gift set", "BH-SET-TRIO", "Hand-written note card", "BH-NOTE", "₹1,490", "Shipping (Standard)", "₹80", "HIVE10", "−₹149", "GST included (12%)", "₹152", "Total paid", "Gift note to hand-write", "Recipient: Anjali V. · Ship directly to recipient · Hide prices on slip", "Happy housewarming, Anju! May your new home always glow. — Rahul", "Note written and placed in the tube", "Shipment", "[Courier partner]", "Tracking", "Label created", "Picked up from workshop", "Pickup booked for 22 Nov, 11:00 am", "Out for delivery", "Proof of delivery saved here", "Copy tracking link", "Send update on WhatsApp", "Report delivery problem", "Activity & internal notes", "Marked as packed — gift note written", "Payment captured via UPI", "Discount code HIVE10 applied", "Order placed on website", "Customer", "Rahul V.", "rahul.v@example.com", "+91 98xxx xxx21", "Registered · 4 orders · ₹4,980 spent", "Ship to (gift recipient)", "12, Palm Grove Road, Kadavanthra", "Kochi, Kerala 682020", "Billing address", "Same as customer’s saved address", "pay_xxxxxx81", "Captured", "Cancellation rule", "[Cancellation policy wording — to be confirmed]", "View policy →"]) ok(d.includes(v), `shows "${v}"`)
for (const banned of [/Updates automatically/i, /last checked/i, /all items in stock/i, /Refund policy §5/, /Customers can cancel/i, /₹1,421|₹1,640/, /\bCOD\b|cash on delivery/i]) ok(!banned.test(d), `detail has no ${banned}`)
ok(/\[To confirm\]/.test(await ev(`document.querySelector('main header').innerText`)), "header status pill: [To confirm]")
ok((await ev(`[...document.querySelectorAll('main dt')].find((x) => x.textContent === 'Total paid').nextElementSibling.textContent`)).startsWith("[Total to confirm]"), "Total paid: [Total to confirm]")
ok(await ev(`[...document.querySelectorAll('section[aria-label="Order progress"] li')][3].innerText.includes("[To confirm]")`), "Shipped step time pending confirmation")
const disDetail = await ev(`[...document.querySelectorAll('main button, main input, main select, main textarea')].map((e) => ({ label: e.getAttribute('aria-label') || e.textContent.trim(), disabled: e.disabled }))`)
ok(disDetail.every((e) => e.disabled), `all ${disDetail.length} detail controls disabled`)
ok(JSON.stringify(await ev(`[...document.querySelectorAll('main a[href]')].map((a) => a.getAttribute('href'))`)) === '["/admin/orders"]', "only link on the detail page is the breadcrumb")
const detailH = Math.ceil(await ev("document.documentElement.scrollHeight"))
await viewport(1440, detailH); await open("/admin/orders/BH-1083"); await shot("b-order-detail-full-1440.png")
await viewport(1440, detailH, 2); await open("/admin/orders/BH-1083"); await shot("b-order-detail-full-1440-2x.png")
const detailGeo = await ev(`[...document.querySelectorAll('main header, main section')].map((s) => { const r = s.getBoundingClientRect(); return (s.getAttribute('aria-label') || s.getAttribute('aria-labelledby') || s.tagName).padEnd(24) + ' y ' + r.top.toFixed(1) + '-' + r.bottom.toFixed(1) + ' x ' + r.left.toFixed(1) + '-' + r.right.toFixed(1) })`)
writeFileSync(path.join(outDir, "logs", "geometry.txt"), ["Orders list:", ...listGeo, ...rowGeo, "", "Order detail:", ...detailGeo].join("\n") + "\n")
await viewport(1440, 1000)

// ---------- H. not found ----------
console.log("H. unknown order IDs")
for (const unknown of ["BH-9999", "BH-1086"]) {
  const res = await fetch(`${base}/admin/orders/${unknown}`)
  await open(`/admin/orders/${unknown}`)
  const nf = await ev(`({ h1: document.querySelector('main h1')?.textContent, shell: !!document.querySelector('[data-slot="admin-shell"]'), storefront: !!document.querySelector('header nav, footer, #top'), robots: document.querySelector('meta[name="robots"]')?.content })`)
  console.log("        " + unknown + " → " + res.status + " " + JSON.stringify(nf))
  // Next.js (Cache Components / PPR): the [orderId] fallback shell starts
  // streaming before the page calls notFound(), so a first request keeps 200
  // (documented; noindex is injected) and later requests for that ID get 404.
  ok([200, 404].includes(res.status) && nf.h1 === "Order not found" && nf.shell && !nf.storefront && /noindex/.test(nf.robots ?? ""), `${unknown}: admin "Order not found" + noindex, no storefront header/footer (HTTP ${res.status})`)
}
await shot("c-order-not-found.png")

// ---------- I. sidebar ----------
console.log("I. sidebar")
await open("/admin/orders")
let n = await navState()
ok(JSON.stringify(n.current) === '["Orders"]', `/admin/orders: active = ${n.current}`)
ok(n.disabled.length === 9 && !n.disabled.includes("Orders") && n.disabled.includes("Returns & refunds") && n.disabled.includes("Customers"), `9 disabled items incl. Returns & refunds, Customers`)
ok(JSON.stringify(n.headingTags) === '["Sales","Catalogue","Engage","Workspace"]', `"Coming soon" kept on headings: ${n.headingTags.join(", ")}`)
ok(await ev(`getComputedStyle(document.querySelector('nav[aria-label="Admin"] a[href="/admin/orders"]')).backgroundColor`) === "rgb(14, 77, 8)", "Orders row uses the forest active state")
await shot("d-sidebar-orders-active.png", { x: 0, y: 0, width: 248, height: 560 })
await open("/admin/orders/BH-1083"); n = await navState()
ok(JSON.stringify(n.current) === '["Orders"]', `/admin/orders/BH-1083: active = ${n.current}`)
await open("/admin"); n = await navState()
ok(JSON.stringify(n.current) === '["Dashboard"]', `/admin: active = ${n.current}`)

// ---------- J. dashboard regression ----------
console.log("J. dashboard unchanged")
ok((await ev(`!!document.querySelector('[data-slot="admin-dashboard"]')`)) && (await ev(`document.querySelectorAll('main a[href]').length`)) === 0, "dashboard has no links to Orders (not connected in this stage)")
ok((await ev(`document.querySelectorAll('main button[aria-label$="(coming soon)"]').length`)) === 15, "dashboard still has its 15 disabled controls")

// ---------- K. public site ----------
console.log("K. public website")
for (const url of ["/", "/shop", "/login"]) {
  await open(url)
  ok(await ev(`!!document.querySelector('header') && !!document.querySelector('footer') && !document.querySelector('[data-slot="admin-shell"]')`), `${url}: storefront shell, no admin`)
}

// ---------- L. console ----------
console.log("L. console")
const errors = consoleLines.filter((l) => /^(error|exception)/.test(l))
ok(errors.length === 0, `no console errors (${errors.length})`)
writeFileSync(path.join(outDir, "logs", "console.log"), consoleLines.join("\n") + "\n")

console.log(`\n${passed} passed, ${failed} failed`)
ws.close(); proc.kill()
process.exit(failed ? 1 : 0)
