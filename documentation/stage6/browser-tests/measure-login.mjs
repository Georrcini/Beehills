// Measures /login element boxes at 1440 via CDP and prints them next to the 08 Login.pdf values.
import { spawn } from "node:child_process"
const [chrome, profile, url] = process.argv.slice(2)
const proc = spawn(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--user-data-dir=${profile}-m-${Date.now()}`, "--remote-debugging-port=9351", "--window-size=1440,1000", "about:blank"], { stdio: "ignore" })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let ws, id = 0; const pending = new Map()
try {
  let t; for (let i = 0; i < 40; i++) { try { t = await (await fetch("http://127.0.0.1:9351/json")).json(); break } catch { await sleep(250) } }
  ws = new WebSocket(t.find((x) => x.type === "page").webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener("open", r))
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) } })
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
  const ev = async (expr) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result.result?.value
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false })
  await send("Page.navigate", { url }); for (let i = 0; i < 80 && (await ev("document.readyState")) !== "complete"; i++) await sleep(250)
  await ev("document.fonts.ready.then(()=>1)"); await sleep(1500)
  const rows = await ev(`(() => {
    const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return [b.x, b.y + scrollY, b.right, b.bottom + scrollY].map(Math.round) }
    const tr = (el) => { if (!el) return null; const g = document.createRange(); g.selectNodeContents(el); const b = g.getBoundingClientRect(); return [b.x, b.y + scrollY, b.right, b.bottom + scrollY].map(Math.round) }
    const q = (s) => document.querySelector(s)
    const card = q('section[aria-labelledby=login-title]')
    const photo = card?.previousElementSibling
    const btns = [...card.querySelectorAll('button')]
    return {
      'photo card          PDF 40,130,708,910': r(photo),
      'forest panel        PDF 64,753,680,886': r(photo?.querySelector('.bg-forest')),
      'panel title text    PDF 92,780,432,817': tr(photo?.querySelector('.bg-forest p')),
      'panel text          PDF 92,840,522,854': tr(photo?.querySelectorAll('.bg-forest p')[1]),
      'sign-in card        PDF 732,130,1400,943': r(card),
      'logo                PDF 828,210,880,261': r(card?.querySelector('img')),
      'h1 text             PDF 828,282,1148,335': tr(q('#login-title')),
      'intro text          PDF 828,361,1046,376': tr(card?.querySelector('h1 + p')),
      'email label text    PDF 828,403,863,416': tr(q('label[for=login-email]')),
      'email input         PDF 828,428,1304,482': r(q('#login-email')),
      'password label text PDF 828,505,890,518': tr(q('label[for=login-password]')),
      'forgot text         PDF 1194,505,1304,518': tr(q('[data-slot=forgot-password]')),
      'password input      PDF 828,530,1304,584': r(q('#login-password')),
      'checkbox            PDF 828,607,846,625': r(q('[data-slot=checkbox]')),
      'keep text           PDF 856,607,972,621': tr(q('label[for=login-keep]')),
      'sign in button      PDF 828,647,1304,704': r(btns.find(b => b.type === 'submit')),
      'or text             PDF 1060,727,1072,739': tr([...card.querySelectorAll('form > div')].find(d => d.textContent.trim() === 'or')),
      'email-code button   PDF 828,765,1304,821': r(btns.find(b => b.textContent.includes('one-time'))),
      'new-here text       PDF 946,845,1186,859': tr(card?.querySelector('form > p:last-child')),
      'page height         PDF 2083': [document.documentElement.scrollHeight],
    }
  })()`)
  for (const [k, v] of Object.entries(rows)) console.log(k.padEnd(40), JSON.stringify(v))
} finally { try { ws?.close() } catch {} proc.kill() }
