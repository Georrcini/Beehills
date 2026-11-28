// Loads a URL and prints console errors/warnings and exceptions.
import { spawn } from "node:child_process"
const [chrome, profile, url] = process.argv.slice(2)
const proc = spawn(chrome, ["--headless=new", "--disable-gpu", `--user-data-dir=${profile}-c-${Date.now()}`, "--remote-debugging-port=9342", "--window-size=1440,1000", "about:blank"], { stdio: "ignore" })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let ws, id = 0; const pending = new Map(); const logs = []
try {
  let t; for (let i = 0; i < 40; i++) { try { t = await (await fetch("http://127.0.0.1:9342/json")).json(); break } catch { await sleep(250) } }
  ws = new WebSocket(t.find((x) => x.type === "page").webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener("open", r))
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) }
    if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) logs.push(`${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(" ")}`.slice(0, 4000))
    if (m.method === "Runtime.exceptionThrown") logs.push("exception: " + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).slice(0, 4000)) })
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
  await send("Runtime.enable"); await send("Page.enable")
  await send("Page.navigate", { url }); await sleep(7000)
  console.log(logs.length ? logs.join("\n---\n") : "no console errors/warnings")
} finally { try { ws?.close() } catch {} proc.kill() }
