// Full-page screenshot that waits for real completion: document loaded, fonts ready,
// every <img> complete AND decoded. Avoids the --screenshot/virtual-time race.
// usage: node shoot-cdp.mjs <chrome> <profile> <url> <width> <out.png>
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
const [chrome, profile, url, width, out] = process.argv.slice(2);
const W = Number(width);
const proc = spawn(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--user-data-dir=${profile}-shot-${Date.now()}`, "--remote-debugging-port=9337", `--window-size=${W},900`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0; const pending = new Map();
try {
  let targets;
  for (let i = 0; i < 40; i++) { try { targets = await (await fetch("http://127.0.0.1:9337/json")).json(); break; } catch { await sleep(250); } }
  ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r));
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result.result?.value;
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: 900, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url });
  for (let i = 0; i < 120 && (await ev("document.readyState")) !== "complete"; i++) await sleep(250);
  // Make the viewport as tall as the page so lazy images enter the viewport and load.
  const h = await ev("document.documentElement.scrollHeight");
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: h, deviceScaleFactor: 1, mobile: false });
  const status = await ev(`(async () => {
    await document.fonts.ready;
    const t0 = performance.now();
    while ([...document.images].some(i => !i.complete) && performance.now() - t0 < 30000) await new Promise(r => setTimeout(r, 100));
    await Promise.all([...document.images].map(i => i.decode().catch(() => null)));
    const imgs = [...document.images];
    return { total: imgs.length, loaded: imgs.filter(i => i.complete && i.naturalWidth > 0).length, broken: imgs.filter(i => i.complete && i.naturalWidth === 0).map(i => i.src) };
  })()`);
  await sleep(300);
  const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: W, height: h, scale: 1 } });
  writeFileSync(out, Buffer.from(shot.result.data, "base64"));
  console.log(`${W}x${h} saved → ${out}; images loaded ${status.loaded}/${status.total}; broken: ${status.broken.length ? status.broken.join(", ") : "none"}`);
} finally { try { ws?.close(); } catch {} proc.kill(); }
