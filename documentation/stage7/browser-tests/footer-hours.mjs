// Footer opening-hours check (Stage 7 review correction): on each page, Footer B
// shows "[Opening hours]" once, never the unconfirmed "Mon–Sat, 10am–6pm", and the
// contact column keeps the same geometry on every page. Also saves a 1440 crop of
// the footer contact column per page.
// usage: node footer-hours.mjs <chrome> <profile> <baseUrl> <outDir>
import { spawn } from "node:child_process"
import { writeFileSync } from "node:fs"

const [chrome, profile, base, outDir] = process.argv.slice(2)
const pages = ["/", "/shop", "/process", "/story", "/help", "/contact", "/gifting", "/cart"]
const port = 9391
const proc = spawn(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--user-data-dir=${profile}-footer-${Date.now()}`, `--remote-debugging-port=${port}`, "--window-size=1440,900", "about:blank"], { stdio: "ignore" })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let ws, id = 0, pass = 0, fail = 0
const pending = new Map()
const ok = (c, msg) => { c ? pass++ : fail++; console.log(`  ${c ? "PASS" : "FAIL"}  ${msg}`) }
try {
  let t
  for (let i = 0; i < 40; i++) { try { t = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break } catch { await sleep(250) } }
  ws = new WebSocket(t.find((x) => x.type === "page").webSocketDebuggerUrl)
  await new Promise((r) => ws.addEventListener("open", r))
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) } })
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
  const ev = async (expr) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result.result?.value
  await send("Page.enable")
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false })
  const geometry = []
  for (const p of pages) {
    console.log(`[${p}]`)
    await send("Page.navigate", { url: base + p })
    for (let i = 0; i < 120 && (await ev("document.readyState")) !== "complete"; i++) await sleep(250)
    await ev("document.fonts.ready.then(()=>1)")
    const r = await ev(`(() => {
      const footers = document.querySelectorAll('footer')
      const f = footers[footers.length - 1]
      const addr = f.querySelector('address')
      const spans = [...addr.children].map(s => s.textContent)
      const hours = [...addr.children].find(s => s.textContent === '[Opening hours]')
      const a = addr.getBoundingClientRect(), fb = f.getBoundingClientRect()
      const h = hours && hours.getBoundingClientRect()
      const cs = hours && getComputedStyle(hours)
      return { footers: footers.length, text: f.textContent, spans,
        addr: [Math.round(a.left), Math.round(a.top - fb.top), Math.round(a.width), Math.round(a.height)],
        hours: h && [Math.round(h.left), Math.round(h.top - fb.top), Math.round(h.height)],
        font: cs && cs.fontSize + ' ' + cs.fontFamily.split(',')[0] + ' ' + cs.color,
        footerH: Math.round(fb.height), crop: { x: a.left - 20, y: a.top + scrollY - 40, w: a.width + 40, h: a.height + 60 } }
    })()`)
    ok(r.footers === 1, "one Footer B")
    ok(r.spans.filter((s) => s === "[Opening hours]").length === 1, `contact column shows "[Opening hours]" (${r.spans.join(" | ")})`)
    ok(!/10am|6pm|Mon–Sat/.test(r.text), "no unconfirmed hours anywhere in the footer")
    if (p === "/contact") ok((await ev(`document.querySelector('section[aria-labelledby=workshop-title]').textContent.includes('[Opening hours]')`)) === true, "Contact workshop card also shows \"[Opening hours]\"")
    geometry.push({ p, addr: r.addr.join(","), hours: r.hours?.join(","), font: r.font, footerH: r.footerH })
    console.log(`  info  address column [x,y-in-footer,w,h] ${r.addr} · hours line ${r.hours} · ${r.font} · footer height ${r.footerH}`)
    const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: r.crop.x, y: r.crop.y, width: r.crop.w, height: r.crop.h, scale: 1 } })
    writeFileSync(`${outDir}/footer-hours-${p === "/" ? "home" : p.slice(1)}-1440.png`, Buffer.from(shot.result.data, "base64"))
  }
  console.log("[consistency]")
  for (const k of ["addr", "hours", "font", "footerH"]) ok(new Set(geometry.map((g) => g[k])).size === 1, `same footer ${k} on all ${pages.length} pages (${geometry[0][k]})`)
  console.log(`\n${pass} passed, ${fail} failed`)
} finally { try { ws?.close() } catch {} proc.kill() }
process.exitCode = fail ? 1 : 0
