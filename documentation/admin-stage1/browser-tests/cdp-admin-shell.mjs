// Admin Stage 1 — admin shell, sidebar and Dashboard placeholder, real Chrome
// via CDP against `next start`. No API calls, no database: the admin pages make
// no requests of their own. Also takes the comparison screenshots (sidebar at
// 3x, the scale of the "Admin component — Sidebar.pdf" images).
//
// usage: node cdp-admin-shell.mjs <chrome> <profileDir> <baseUrl> <outDir>
import { spawn } from "node:child_process"
import { mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"

const [chrome, profile, base, outDir] = process.argv.slice(2)
mkdirSync(path.join(outDir, "screenshots"), { recursive: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let passed = 0, failed = 0
const ok = (cond, label) => { if (cond) passed++; else failed++; console.log(`  ${cond ? "PASS" : "FAIL"}  ${label}`) }

const port = 9379
const proc = spawn(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--user-data-dir=${profile}-admin-${Date.now()}`, `--remote-debugging-port=${port}`, "--window-size=1440,1000", "about:blank"], { stdio: "ignore" })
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
const key = async (k, code, text) => {
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, text, windowsVirtualKeyCode: k === "Tab" ? 9 : 13 })
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: k === "Tab" ? 9 : 13 })
}

const DISABLED = ["Reports", "Orders", "Returns & refunds", "Customers", "Products", "Gifting & bookings", "Inbox", "Marketing", "Website content", "Settings"]
const ORDER = ["Dashboard", ...DISABLED]

// ---------- A. /admin renders the admin shell ----------
console.log("A. /admin shell")
await viewport(1440, 1000)
const res = await fetch(base + "/admin")
ok(res.status === 200, `GET /admin → ${res.status}`)
await open("/admin")
ok(await ev(`!!document.querySelector('[data-slot="admin-shell"]')`), "admin shell rendered")
ok(await ev(`document.title`) === "Dashboard · BeeHills Admin", `title "${await ev("document.title")}"`)
const robots = await ev(`document.querySelector('meta[name="robots"]')?.content`)
ok(/noindex/.test(robots ?? "") && /nofollow/.test(robots ?? ""), `robots meta "${robots}"`)
ok(await ev(`!document.querySelector('header, footer, [data-slot="announcement-bar"]') && !document.querySelector('#top')`), "no storefront header / footer / announcement bar")
const aside = await ev(`(() => { const a = document.querySelector('aside[aria-label="Admin sidebar"]'); const r = a.getBoundingClientRect(); const s = getComputedStyle(a); return { w: r.width, h: r.height, pos: s.position, border: s.borderRightWidth + " " + s.borderRightColor, bg: s.backgroundColor } })()`)
ok(aside.w === 248, `sidebar width ${aside.w}px (PDF 248)`)
ok(aside.h === 1000 && aside.pos === "sticky", `sidebar full viewport height, sticky (${aside.h}, ${aside.pos})`)
ok(aside.border.startsWith("1px"), `sidebar divider ${aside.border}`)
const mainBox = await ev(`(() => { const r = document.querySelector('main').getBoundingClientRect(); return { x: r.x, w: r.width } })()`)
ok(mainBox.x === 248 && mainBox.w === 1440 - 248, `main content area x=${mainBox.x} w=${mainBox.w}`)
ok(await ev(`document.querySelector('[data-slot="admin-placeholder"] h1')?.textContent`) === "Dashboard", "placeholder heading")
ok(/Stage 1 layout-verification placeholder/.test(await ev(`document.querySelector('[data-slot="admin-placeholder"]').textContent`)), "placeholder identifies itself as the Stage 1 placeholder")

// ---------- B. sidebar content and order ----------
console.log("B. sidebar content")
const labels = await ev(`[...document.querySelectorAll('nav[aria-label="Admin"] li > *')].map((n) => n.querySelector('span.truncate').textContent)`)
ok(JSON.stringify(labels) === JSON.stringify(ORDER), `nav labels/order: ${labels.join(" | ")}`)
const headings = await ev(`[...document.querySelectorAll('nav[aria-label="Admin"] h2')].map((h) => getComputedStyle(h).textTransform === "uppercase" ? h.textContent.toUpperCase() : h.textContent)`)
ok(JSON.stringify(headings) === JSON.stringify(["SALES", "CATALOGUE", "ENGAGE", "WORKSPACE"]), `group headings: ${headings.join(", ")}`)
const badges = await ev(`[...document.querySelectorAll('nav[aria-label="Admin"] li')].map((li) => { const b = li.querySelector('[data-slot="admin-nav-badge"]'); return b ? b.textContent : null })`)
ok(JSON.stringify(badges) === JSON.stringify([null, null, "12", "3", "612", "2 out", "4", "5", null, null, null]), `badges: ${JSON.stringify(badges)}`)
const sideText = await ev(`document.querySelector('aside').innerText`)
for (const t of ["BeeHills", "Beehills Store", "Shopify · Live · Taking", "[Admin name]", "Owner", "AD"]) ok(sideText.includes(t), `sidebar shows "${t}"`)
ok(await ev(`document.querySelector('aside img[src*="beehills-mark-cream"]')?.complete === true`), "BrandMark (cream mark on forest circle) loaded")

// ---------- C. active state ----------
console.log("C. Dashboard active state")
const dash = await ev(`(() => { const a = document.querySelector('nav[aria-label="Admin"] a[href="/admin"]'); const s = getComputedStyle(a); return { current: a.getAttribute('aria-current'), bg: s.backgroundColor, color: s.color, weight: s.fontWeight, h: a.getBoundingClientRect().height } })()`)
ok(dash.current === "page", `Dashboard aria-current="${dash.current}"`)
ok(dash.bg === "rgb(14, 77, 8)", `Dashboard background ${dash.bg} (forest #0e4d08; PDF #0e4d07)`)
ok(dash.weight === "700" && dash.h === 40, `Dashboard bold, row 40px (${dash.weight}, ${dash.h})`)
ok(await ev(`document.querySelectorAll('[aria-current="page"]').length`) === 1, "exactly one active item")

// ---------- D. disabled destinations ----------
console.log("D. unfinished destinations disabled + Coming soon")
const dis = await ev(`[...document.querySelectorAll('nav[aria-label="Admin"] [aria-disabled="true"]')].map((n) => ({ label: n.querySelector('span.truncate').textContent, href: n.getAttribute('href'), role: n.getAttribute('role'), title: n.title, sr: n.querySelector('.sr-only')?.textContent, cursor: getComputedStyle(n).cursor }))`)
ok(dis.length === 10 && JSON.stringify(dis.map((d) => d.label)) === JSON.stringify(DISABLED), `10 disabled items: ${dis.map((d) => d.label).join(", ")}`)
ok(dis.every((d) => d.href === null), "no disabled item has an href")
ok(await ev(`[...document.querySelectorAll('[aria-disabled="true"]')].every((n) => { n.focus(); return document.activeElement !== n })`), "disabled items cannot take focus (focus() refused)")
ok(dis.every((d) => d.role === "link" && /coming soon/.test(d.title) && d.sr === " (coming soon)" && d.cursor === "not-allowed"), "each: role=link aria-disabled, tooltip + screen-reader \"coming soon\", not-allowed cursor")
const tags = await ev(`[...document.querySelectorAll('aside [data-slot="coming-soon"]')].map((t) => ({ text: t.textContent, vis: t.checkVisibility(), where: t.closest('li') ? 'row:' + t.closest('li').querySelector('span.truncate').textContent : 'heading:' + t.parentElement.querySelector('h2').textContent }))`)
ok(tags.length === 5 && tags.every((t) => t.text === "Coming soon" && t.vis), `5 visible "Coming soon" tags: ${tags.map((t) => t.where).join(", ")}`)
// clicking every disabled item must not navigate
for (const label of DISABLED) {
  const r = await ev(`(() => { const n = [...document.querySelectorAll('[aria-disabled="true"]')].find((x) => x.querySelector('span.truncate').textContent === ${JSON.stringify(label)}); const b = n.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 } })()`)
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: r.x, y: r.y, button: "left", clickCount: 1 })
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: r.x, y: r.y, button: "left", clickCount: 1 })
}
await sleep(500)
ok(await ev("location.pathname") === "/admin", `after clicking all 10 disabled items, still on ${await ev("location.pathname")}`)
const ctrls = await ev(`[...document.querySelectorAll('aside button')].map((b) => ({ label: b.getAttribute('aria-label'), disabled: b.disabled, title: b.parentElement.title }))`)
ok(ctrls.length === 2 && ctrls.every((c) => c.disabled && /coming soon/.test(c.label) && /coming soon/.test(c.title)), `collapse + sign-out disabled with coming-soon labels: ${ctrls.map((c) => c.label).join(" / ")}`)

// ---------- E. keyboard ----------
console.log("E. keyboard")
const tabbable = await ev(`[...document.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((n) => n.checkVisibility()).map((n) => n.textContent.trim().slice(0, 30))`)
ok(JSON.stringify(tabbable) === JSON.stringify(["Dashboard"]), `only keyboard stop on the page: ${JSON.stringify(tabbable)}`)
await open("/admin") // fresh page: clicks in D moved the sequential-focus start point
await key("Tab", "Tab")
ok(await ev(`document.activeElement?.getAttribute('href')`) === "/admin", "Tab from the page start lands on Dashboard")
const ring = await ev(`getComputedStyle(document.activeElement).boxShadow`)
ok(/rgb\(14, 77, 8\)/.test(ring ?? ""), `visible focus ring on Dashboard: ${ring?.slice(0, 60)}`)
await shot("e-dashboard-focus.png", { x: 0, y: 150, width: 248, height: 120 })
await key("Enter", "Enter", "\r"); await sleep(800)
ok(await ev("location.pathname") === "/admin", "Enter on Dashboard stays on /admin (client navigation)")

// ---------- F. screenshots ----------
console.log("F. screenshots")
await ev("document.activeElement?.blur()")
await viewport(1440, 1000)
await open("/admin")
await shot("a-admin-page-1440x1000.png")
await shot("b-admin-sidebar-1x.png", { x: 0, y: 0, width: 248, height: 1000 })
await viewport(1440, 900, 3)
await open("/admin")
await shot("c-admin-sidebar-3x-top.png", { x: 0, y: 0, width: 248, height: 320 })
await shot("c-admin-sidebar-3x-full.png", { x: 0, y: 0, width: 248, height: 900 })
const rows = await ev(`[...document.querySelectorAll('nav[aria-label="Admin"] li > *, nav[aria-label="Admin"] h2')].map((n) => { const r = n.getBoundingClientRect(); return (n.tagName === 'H2' ? 'H ' : '  ') + n.textContent.replace(/\\(coming soon\\)|Coming soon/g, '').trim().slice(0, 18).padEnd(18) + ' y=' + r.y.toFixed(1) + ' h=' + r.height.toFixed(1) })`)
writeFileSync(path.join(outDir, "logs", "sidebar-geometry.txt"), rows.join("\n") + "\n")
await viewport(1440, 1000)

// ---------- G. public site unaffected ----------
console.log("G. public website")
for (const url of ["/", "/shop", "/login", "/register", "/gifting"]) {
  await open(url)
  const r = await ev(`({ header: !!document.querySelector('header'), footer: !!document.querySelector('footer'), admin: !!document.querySelector('[data-slot="admin-shell"]'), adminNav: !!document.querySelector('nav[aria-label="Admin"]') })`)
  ok(r.header && r.footer && !r.admin && !r.adminNav, `${url}: storefront header + footer, no admin shell`)
}
await shot("g-public-home-unchanged.png")
const nf = await fetch(base + "/admin/orders")
ok(nf.status === 404, `/admin/orders not created (GET → ${nf.status}); nav never links there`)

// ---------- H. console ----------
console.log("H. console")
const errors = consoleLines.filter((l) => /^(error|exception)/.test(l))
ok(errors.length === 0, `no console errors (${errors.length})`)
writeFileSync(path.join(outDir, "logs", "console.log"), consoleLines.join("\n") + "\n")

console.log(`\n${passed} passed, ${failed} failed`)
ws.close(); proc.kill()
process.exit(failed ? 1 : 0)
