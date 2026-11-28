// Measures cart element boxes at 1440 via CDP and prints them next to the PDF values.
import { spawn } from "node:child_process"
const [chrome, profile, url] = process.argv.slice(2)
const proc = spawn(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--user-data-dir=${profile}-m-${Date.now()}`, "--remote-debugging-port=9341", "--window-size=1440,1000", "about:blank"], { stdio: "ignore" })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let ws, id = 0; const pending = new Map()
try {
  let t; for (let i = 0; i < 40; i++) { try { t = await (await fetch("http://127.0.0.1:9341/json")).json(); break } catch { await sleep(250) } }
  ws = new WebSocket(t.find((x) => x.type === "page").webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener("open", r))
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) } })
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
  const ev = async (expr) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result.result?.value
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false })
  await send("Page.navigate", { url }); for (let i = 0; i < 80 && (await ev("document.readyState")) !== "complete"; i++) await sleep(250)
  await ev("document.fonts.ready.then(()=>1)"); await sleep(1500)
  const rows = await ev(`(() => {
    const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return [b.x, b.y + scrollY, b.right, b.bottom + scrollY].map(Math.round) }
    // text glyph box: range rect of the text node
    const tr = (el) => { if (!el) return null; const g = document.createRange(); g.selectNodeContents(el); const b = g.getBoundingClientRect(); return [b.x, b.y + scrollY, b.right, b.bottom + scrollY].map(Math.round) }
    const q = (s) => document.querySelector(s)
    const line = q('[data-slot=cart-line]')
    const aside = q('aside[aria-labelledby=order-summary-title]')
    return {
      'breadcrumb text      PDF 40,131,117,144': tr(q('nav[aria-label=Breadcrumb] ol')),
      'h1 text              PDF 40,169,482,241': tr(q('main h1')),
      'continue text        PDF 1255,249,1400,263': tr([...document.querySelectorAll('main a')].find(a => a.textContent.includes('Continue shopping'))),
      'list top rule        PDF y 298': r(q('ul[aria-label="Items in your cart"]')),
      'thumb 1              PDF 40,322,152,458': r(line?.querySelector('.rounded-inner')),
      'name 1 text          PDF 172,353.5,409,375.5': tr(line?.querySelector('h2')),
      'remove 1 text        PDF 172,410.5,221,423.5': tr(line?.querySelector('button')),
      'stepper 1            PDF 740,365,847,415': r(line?.querySelector('[data-slot=quantity-stepper]')),
      'price 1 text         PDF 866,380,939,396': tr(line?.querySelector('p.ml-\\\\[19px\\\\]')),
      'line 2 top           PDF thumb y 503': r(document.querySelectorAll('[data-slot=cart-line] .rounded-inner')[1]),
      'summary card         PDF 980,299,1400,943': r(aside),
      'summary title text   PDF 1012,333,1242,361': tr(aside?.querySelector('h2')),
      'subtotal text        PDF 1012,392,1136,407': tr(aside?.querySelector('dt')),
      'shipping text        PDF 1012,432,1072,447': tr(aside?.querySelectorAll('dt')[1]),
      'discount input       PDF 1012,471,1279,521': r(aside?.querySelector('input')),
      'apply button         PDF 1286,470,1369,519': r(aside?.querySelectorAll('button')[0]),
      'total rule           PDF y 541': r(aside?.querySelector('.border-t')),
      'total label text     PDF 1012,572,1051,588': tr(aside?.querySelector('.border-t p')),
      'total value text     PDF 1251,564,1367,588': tr(aside?.querySelectorAll('.border-t p')[1]),
      'tax note text        PDF 1012,615.5,1126,628': tr(aside?.querySelectorAll('.border-t p')[2]),
      'checkout button      PDF 1012,652,1368,709': r(aside?.querySelectorAll('button')[1]),
      'badges               PDF 1011,732,1315,758': r(aside?.querySelector('ul[aria-label]')),
      'assurance 1 text     PDF 1012,781.5,1361,795': r(aside?.querySelectorAll('ul')[1]?.children[0]),
      'assurance 3 text     PDF 1012,853.5,1274,867': r(aside?.querySelectorAll('ul')[1]?.children[2]),
      'glow h2 text         PDF 40,1062,418,1110': tr(q('#related-title')),
      'glow card 1          PDF 40,1153,368,1543': r(q('#related-title')?.parentElement.querySelector('article')),
      'header badge         PDF ~1360,57,1382,79': r(q('[data-slot=cart-count]')),
      'page height          PDF 2683': [document.documentElement.scrollHeight],
    }
  })()`)
  for (const [k, v] of Object.entries(rows)) console.log(k.padEnd(44), JSON.stringify(v))
} finally { try { ws?.close() } catch {} proc.kill() }
