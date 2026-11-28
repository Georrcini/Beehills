// Stage 7 visual comparison: finds each PDF text anchor on the built page (in
// document order, inside <main>) and prints its position next to the PDF's.
// Compares the vertical CENTRE of the text line (independent of line-height)
// and the left x. Optional element boxes: anchors with "selector" + "box".
//
// usage: node compare-anchors.mjs <chrome> <profileDir> <url> <anchors.json> [width=1440]
import { spawn } from "node:child_process"
import { readFileSync } from "node:fs"

const [chrome, profile, url, anchorsPath, widthArg = "1440"] = process.argv.slice(2)
const W = Number(widthArg)
const anchors = JSON.parse(readFileSync(anchorsPath, "utf8"))
const port = 9371
const proc = spawn(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--user-data-dir=${profile}-cmp-${Date.now()}`, `--remote-debugging-port=${port}`, `--window-size=${W},1000`, "about:blank"], { stdio: "ignore" })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let ws, id = 0
const pending = new Map()
try {
  let t; for (let i = 0; i < 40; i++) { try { t = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break } catch { await sleep(250) } }
  ws = new WebSocket(t.find((x) => x.type === "page").webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener("open", r))
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) } })
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
  const ev = async (expr) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result.result?.value
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: 1000, deviceScaleFactor: 1, mobile: false })
  await send("Page.navigate", { url }); for (let i = 0; i < 120 && (await ev("document.readyState")) !== "complete"; i++) await sleep(250)
  await ev("document.fonts.ready.then(()=>1)"); await sleep(1500)

  const rows = await ev(`(() => {
    const anchors = ${JSON.stringify(anchors)}
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    const nodes = []; let n; while ((n = walker.nextNode())) if (n.textContent.trim() && !n.parentElement.closest('script,style,.sr-only,[aria-hidden=true] svg')) nodes.push(n)
    const startAt = Math.max(0, nodes.findIndex((node) => node.parentElement.closest('main')))
    return anchors.map((a) => {
      if (a.selector) {
        const el = document.querySelector(a.selector)
        if (!el) return { label: a.label, missing: true }
        const b = el.getBoundingClientRect()
        return { label: a.label, box: [b.x, b.y + scrollY, b.right, b.bottom + scrollY].map(Math.round), pdfBox: a.box }
      }
      let seen = 0
      for (let i = startAt; i < nodes.length; i++) {
        const at = nodes[i].textContent.indexOf(a.text)
        if (at < 0 || ++seen < (a.nth ?? 1)) continue
        const range = document.createRange(); range.setStart(nodes[i], at); range.setEnd(nodes[i], at + a.text.length)
        const rects = [...range.getClientRects()]; const b = rects[0] ?? range.getBoundingClientRect()
        return { label: a.label, x: Math.round(b.x), cy: Math.round((b.top + b.bottom) / 2 + scrollY), pdf: a.pdf }
      }
      return { label: a.label, missing: true }
    })
  })()`)

  let worst = 0
  for (const r of rows) {
    if (r.missing) { console.log(`${r.label.padEnd(34)} MISSING`); continue }
    if (r.box) {
      const d = r.box.map((v, i) => v - r.pdfBox[i])
      worst = Math.max(worst, ...d.map(Math.abs))
      console.log(`${r.label.padEnd(34)} box ${JSON.stringify(r.box).padEnd(26)} pdf ${JSON.stringify(r.pdfBox).padEnd(26)} Δ ${d.join(",")}`)
      continue
    }
    const dy = Math.round(r.cy - r.pdf.cy), dx = Math.round(r.x - r.pdf.x)
    worst = Math.max(worst, Math.abs(dy), Math.abs(dx))
    console.log(`${r.label.padEnd(34)} y ${String(r.cy).padStart(5)} pdf ${String(Math.round(r.pdf.cy)).padStart(5)} Δy ${String(dy).padStart(4)}   x ${String(r.x).padStart(4)} Δx ${String(dx).padStart(3)}`)
  }
  console.log(`page height ${await ev("document.documentElement.scrollHeight")} · largest |Δ| ${worst}`)
} finally { try { ws?.close() } catch {} proc.kill() }
