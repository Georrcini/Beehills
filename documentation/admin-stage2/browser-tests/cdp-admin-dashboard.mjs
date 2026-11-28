// Admin Stage 2 — dashboard (Admin — Dashboard.pdf) on the Stage 1 shell, real
// Chrome via CDP against `next start`. Presentation only: no API calls, no
// database. Checks the final launch business rules (no COD, no waitlists),
// the sample data, the muted disabled controls, the working sample-row
// filters, and that the Stage 1 sidebar and public site are unchanged.
//
// usage: node cdp-admin-dashboard.mjs <chrome> <profileDir> <baseUrl> <outDir>
import { spawn } from "node:child_process"
import { mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"

const [chrome, profile, base, outDir] = process.argv.slice(2)
mkdirSync(path.join(outDir, "screenshots"), { recursive: true })
mkdirSync(path.join(outDir, "logs"), { recursive: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let passed = 0, failed = 0
const ok = (cond, label) => { if (cond) passed++; else failed++; console.log(`  ${cond ? "PASS" : "FAIL"}  ${label}`) }

const port = 9383
const proc = spawn(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--user-data-dir=${profile}-dash-${Date.now()}`, `--remote-debugging-port=${port}`, "--window-size=1440,1000", "about:blank"], { stdio: "ignore" })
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
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data)
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) }
  if (m.method === "Runtime.consoleAPICalled") consoleLines.push(`${m.params.type}: ` + m.params.args.map((a) => a.value ?? a.description ?? "").join(" "))
  if (m.method === "Runtime.exceptionThrown") consoleLines.push("exception: " + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text))
})
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expr) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result.result?.value
await send("Runtime.enable"); await send("Page.enable")
await send("Emulation.setFocusEmulationEnabled", { enabled: true })
const viewport = (width, height, deviceScaleFactor = 1) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor, mobile: false })

async function open(url) {
  await send("Page.navigate", { url: base + url })
  await sleep(300)
  for (let i = 0; i < 80 && (await ev("document.readyState")) !== "complete"; i++) await sleep(150)
  await ev("document.fonts.ready.then(()=>1)")
  await sleep(600)
}
async function shot(name, clip) {
  const r = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 } } : {}) })
  writeFileSync(path.join(outDir, "screenshots", name), Buffer.from(r.result.data, "base64"))
}
const press = async (key, code, keyCode, text) => {
  await send("Input.dispatchKeyEvent", { type: "keyDown", key, code, text, windowsVirtualKeyCode: keyCode })
  await send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: keyCode })
  await sleep(200)
}
const box = (sel) => ev(`(() => { const r = document.querySelector(${JSON.stringify(sel)})?.getBoundingClientRect(); return r ? { x: r.left, y: r.top, w: r.width, h: r.height } : null })()`)
const clickSel = async (sel) => {
  const r = await box(sel)
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: r.x + r.w / 2, y: r.y + r.h / 2, button: "left", clickCount: 1 })
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: r.x + r.w / 2, y: r.y + r.h / 2, button: "left", clickCount: 1 })
  await sleep(250)
}
const DISPATCH = 'section[aria-labelledby="dashboard-dispatch"]'
const visibleRows = () => ev(`[...document.querySelectorAll('${DISPATCH} tbody tr')].map((tr) => tr.querySelector('td span').textContent)`)
const pill = (label) => `${DISPATCH} [role="group"] button:nth-child(${["All", "New", "Late", "Packed", "Shipped"].indexOf(label) + 1})`

// ---------- A. page ----------
console.log("A. /admin dashboard")
await viewport(1440, 1000)
const res = await fetch(base + "/admin")
ok(res.status === 200, `GET /admin → ${res.status}`)
await open("/admin")
ok(await ev(`!!document.querySelector('[data-slot="admin-dashboard"]') && !document.querySelector('[data-slot="admin-placeholder"]')`), "dashboard rendered; Stage 1 placeholder gone")
ok(await ev("document.title") === "Dashboard · BeeHills Admin", `title "${await ev("document.title")}"`)
ok(/noindex/.test(await ev(`document.querySelector('meta[name="robots"]')?.content`)), "robots noindex kept (Stage 1 layout)")
ok(await ev(`document.querySelector('main h1').textContent`) === "Good evening, [Admin name]", "greeting h1 with [Admin name] placeholder")
ok(await ev(`[...document.querySelectorAll('main header span')].some((s) => s.textContent === 'Sample data' && s.checkVisibility())`), "visible \"Sample data\" tag")
const order = await ev(`[...document.querySelectorAll('main section')].map((s) => s.getAttribute('aria-labelledby') || s.getAttribute('aria-label'))`)
ok(JSON.stringify(order) === JSON.stringify(["dashboard-priorities", "Key figures (sample data)", "dashboard-pipeline", "dashboard-dispatch", "dashboard-revenue", "dashboard-best-sellers"]), `section order: ${order.join(" → ")}`)

// ---------- B. launch business rules ----------
console.log("B. business rules")
const t = await ev(`document.querySelector('main').innerText`)
for (const banned of [/\bCOD\b/, /cash on delivery/i, /waitlist/i, /\bwaiting\b/i, /restock/i, /remittance/i, /refused at door/i, /reconcile/i, /how customers paid/i, /54%|28%|18%/, /Arun K\.|Lakshmi N\.|#1085|#1082/]) ok(!banned.test(t), `page has no ${banned}`)
ok(/2\s*products out of stock/.test(t), "\"2 products out of stock\" kept as a manual availability alert")
const disp = await box(DISPATCH)
ok(disp.x === 280 && disp.w === 1128, `Today's dispatch full width (x ${disp.x}, w ${disp.w})`)
const rev = await box('section[aria-labelledby="dashboard-revenue"]'), best = await box('section[aria-labelledby="dashboard-best-sellers"]')
ok(Math.abs(rev.y - best.y) < 0.5 && Math.abs(rev.h - best.h) < 0.5 && Math.round(rev.w) === 712 && Math.round(best.w) === 396, `Revenue (${rev.w.toFixed(1)}) + Best sellers (${best.w.toFixed(1)}) share one row, as in the PDF (712.5 / 395.5)`)

// ---------- C. sample values ----------
console.log("C. sample values from the PDF")
for (const v of ["Saturday, 21 November", "5 things need you today", "Next courier pickup at 2:30 PM — pack before then.", "late dispatches", "new orders to accept", "returns to review", "enquiries · 2 corporate", "₹48.6k", "64", "₹1,142", "fewer than last week", "Order pipeline", "To accept", "3 late to dispatch", "Ready for pickup", "In transit", "150", "Today’s dispatch", "Courier pickup", "11:00 AM", "2:30 PM · next", "5:00 PM", "Priya R.", "Meera S.", "Rahul V.", "Late · processing", "₹48,600", "12% vs previous 7 days", "Previous days", "Best sellers", "The Duo gift set", "2.5 × 6 in pillar"]) ok(t.includes(v), `shows "${v}"`)
const bars = await ev(`[...document.querySelectorAll('section[aria-labelledby="dashboard-revenue"] [role="img"] .flex > span')].map((s) => getComputedStyle(s).backgroundColor)`)
ok(bars.length === 14 && bars.at(-1) === "rgb(255, 196, 61)" && bars.slice(0, -1).every((c) => c !== bars.at(-1)), "14 revenue bars, only today's is honey")

// ---------- D. disabled controls ----------
console.log("D. disabled, muted controls")
const dis = await ev(`[...document.querySelectorAll('main button[aria-label$="(coming soon)"]')].map((b) => ({ label: b.getAttribute('aria-label'), disabled: b.disabled, title: b.parentElement.title }))`)
ok(dis.length >= 15 && dis.every((d) => d.disabled && /coming soon/.test(d.title)), `${dis.length} disabled controls, each with a coming-soon tooltip and accessible name`)
console.log("        " + dis.map((d) => d.label.replace(" (coming soon)", "")).join(" | "))
ok(await ev(`document.querySelector('main header input').disabled`), "search input disabled")
ok(await ev(`document.querySelectorAll('main a[href]').length`) === 0, "no links from the dashboard to unbuilt pages")
const procBg = await ev(`getComputedStyle([...document.querySelectorAll('main button')].find((b) => b.textContent.includes('Process 12 orders'))).backgroundColor`)
ok(procBg !== "rgb(14, 77, 8)", `"Process 12 orders" is muted, not full forest (${procBg})`)
for (const label of ["Process 12 orders", "Accept — order #1086", "View all orders awaiting dispatch"]) await clickSel(`main button[aria-label^=${JSON.stringify(label)}]`)
ok(await ev("location.pathname") === "/admin", "clicking disabled controls does not navigate")

// ---------- E. working filters on sample rows ----------
console.log("E. dispatch filters (sample rows, in the browser)")
const pills = await ev(`[...document.querySelectorAll('${DISPATCH} [role="group"] button')].map((b) => b.textContent + (b.disabled ? ' (disabled)' : '') + (b.getAttribute('aria-pressed') === 'true' ? ' *' : ''))`)
ok(JSON.stringify(pills) === JSON.stringify(["All3 *", "New1", "Late1", "Packed1", "Shipped0 (disabled)"]), `pills: ${pills.join(", ")}`)
ok(JSON.stringify(await visibleRows()) === JSON.stringify(["#1086", "#1084", "#1083"]), "All: #1086, #1084, #1083")
const requests0 = await ev("performance.getEntriesByType('resource').length")
await clickSel(pill("New")); ok(JSON.stringify(await visibleRows()) === '["#1086"]' && await ev(`document.querySelector('${pill("New")}').getAttribute('aria-pressed')`) === "true", "New → #1086 only, pill pressed")
await clickSel(pill("Late")); ok(JSON.stringify(await visibleRows()) === '["#1084"]', "Late → #1084 only")
await clickSel(pill("Packed")); ok(JSON.stringify(await visibleRows()) === '["#1083"]', "Packed → #1083 only")
const d = await box(DISPATCH)
await shot("d-dispatch-filter-packed.png", { x: d.x, y: d.y, width: d.w, height: d.h })
await clickSel(pill("Shipped")); ok(JSON.stringify(await visibleRows()) === '["#1083"]', "Shipped (0 rows) is disabled: clicking does nothing")
await clickSel(pill("All")); ok((await visibleRows()).length === 3, "All → 3 rows again")
ok(await ev("performance.getEntriesByType('resource').length") === requests0, "filtering made no network requests")
await ev(`document.querySelector('${pill("All")}').focus()`)
await press("Tab", "Tab", 9)
ok(await ev("document.activeElement.textContent") === "New1", "Tab moves to the next filter pill")
await press(" ", "Space", 32, " ")
ok(JSON.stringify(await visibleRows()) === '["#1086"]', "Space on the focused pill filters")
ok(/rgb\(14, 77, 8\)/.test(await ev("getComputedStyle(document.activeElement).boxShadow")), "visible focus ring on filter pills")
await shot("e-filter-focus.png", { x: d.x, y: d.y + 60, width: 700, height: 100 })
await clickSel(pill("All"))

// ---------- F. Stage 1 sidebar intact ----------
console.log("F. Stage 1 sidebar unchanged")
ok(await ev(`document.querySelector('nav[aria-label="Admin"] a[href="/admin"]').getAttribute('aria-current')`) === "page", "Dashboard still the active item")
ok(await ev(`document.querySelectorAll('nav[aria-label="Admin"] [aria-disabled="true"]').length`) === 10, "10 disabled sidebar items")
ok((await box('aside[aria-label="Admin sidebar"]')).w === 248, "sidebar 248px")

// ---------- G. screenshots ----------
console.log("G. screenshots")
await ev("document.activeElement?.blur()")
const fullH = Math.ceil(await ev("document.documentElement.scrollHeight"))
await viewport(1440, fullH); await open("/admin")
await shot("a-admin-dashboard-full-1440.png")
await viewport(1440, 1000); await open("/admin")
await shot("b-admin-dashboard-viewport-1440x1000.png")
await viewport(1440, fullH, 2); await open("/admin")
await shot("c-admin-dashboard-2x.png")
const geo = await ev(`[...document.querySelectorAll('main section, main header')].map((s) => { const r = s.getBoundingClientRect(); return (s.getAttribute('aria-labelledby') || s.getAttribute('aria-label') || s.tagName).padEnd(28) + ' y ' + r.top.toFixed(1) + '-' + r.bottom.toFixed(1) + ' x ' + r.left.toFixed(1) + '-' + r.right.toFixed(1) })`)
writeFileSync(path.join(outDir, "logs", "dashboard-geometry.txt"), geo.join("\n") + "\n")
await viewport(1440, 1000)

// ---------- H. public site ----------
console.log("H. public website")
for (const url of ["/", "/shop", "/cart", "/login"]) {
  await open(url)
  ok(await ev(`!!document.querySelector('header') && !!document.querySelector('footer') && !document.querySelector('[data-slot="admin-shell"]')`), `${url}: storefront shell, no admin`)
}

// ---------- I. console ----------
console.log("I. console")
const errors = consoleLines.filter((l) => /^(error|exception)/.test(l))
ok(errors.length === 0, `no console errors (${errors.length})`)
writeFileSync(path.join(outDir, "logs", "console.log"), consoleLines.join("\n") + "\n")

console.log(`\n${passed} passed, ${failed} failed`)
ws.close(); proc.kill()
process.exit(failed ? 1 : 0)
