// Stage 10, step 6 — "Resend verification email" on the registration success
// screen, real Chrome via CDP against `next start`.
//
// FRONTEND ONLY, NO DATABASE: in the page, `fetch` for /api/register and
// /api/resend-verification is replaced (before any page script runs) by a stub
// returning the endpoints' documented responses (app/api/register/route.ts,
// app/api/resend-verification/route.ts). Every other request is real. The
// stub records each call so the tests can count requests and check bodies.
//
// usage: node cdp-register-resend.mjs <chrome> <profileDir> <baseUrl> <outDir>
import { spawn } from "node:child_process"
import { mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"

const [chrome, profile, base, outDir] = process.argv.slice(2)
mkdirSync(path.join(outDir, "screenshots"), { recursive: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let passed = 0, failed = 0
const ok = (cond, label) => { cond ? passed++ : failed++; console.log(`  ${cond ? "PASS" : "FAIL"}  ${label}`) }

const EMAIL = "resend.stage10@example.test"
const GENERIC = { status: 200, body: { success: true, message: "If an eligible account exists, a verification email will be sent." } }
const R = {
  created: { status: 201, body: { message: "Registration successful. Please check your email to verify your account." } },
  generic: GENERIC,
  slowGeneric: { ...GENERIC, delay: 1500 },
  bad400: { status: 400, body: { message: "Invalid email address." } },
  fail500: { status: 500, body: { message: "Unable to process your request." } },
  rate429: { status: 429, body: { message: "Too many requests." } },
  ok200NoSuccess: { status: 200, body: { message: "unexpected" } },
  network: { network: true },
}

const stub = (scenario) => `(() => {
  const S = ${JSON.stringify(scenario)};
  const real = window.fetch.bind(window);
  window.__calls = [];
  let ri = 0, si = 0;
  window.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === "string" ? input : input.url, location.href);
    const isReg = url.pathname === "/api/register", isResend = url.pathname === "/api/resend-verification";
    if (!isReg && !isResend) return real(input, init);
    let body = null; try { body = init.body ? JSON.parse(init.body) : null } catch {}
    window.__calls.push({ path: url.pathname, method: (init.method || "GET").toUpperCase(), body, json: (init.headers || {})["Content-Type"] === "application/json", t: Math.round(performance.now()) });
    const list = isReg ? S.register : S.resend;
    const r = list[Math.min(isReg ? ri++ : si++, list.length - 1)];
    if (r.delay) await new Promise((res) => setTimeout(res, r.delay));
    if (r.network) throw new TypeError("Failed to fetch");
    return new Response(JSON.stringify(r.body), { status: r.status, headers: { "content-type": "application/json" } });
  };
})();`

const port = 9378
const proc = spawn(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--user-data-dir=${profile}-resend-${Date.now()}`, `--remote-debugging-port=${port}`, "--window-size=1440,1000", "about:blank"], { stdio: "ignore" })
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
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false })
await send("Emulation.setFocusEmulationEnabled", { enabled: true })

let stubId = null
async function open(url, scenario) {
  if (stubId) await send("Page.removeScriptToEvaluateOnNewDocument", { identifier: stubId })
  stubId = (await send("Page.addScriptToEvaluateOnNewDocument", { source: stub(scenario) })).result.identifier
  await send("Page.navigate", { url: base + url })
  for (let i = 0; i < 80 && (await ev("document.readyState")) !== "complete"; i++) await sleep(150)
  await ev("document.fonts.ready.then(()=>1)")
  // Wait until React has hydrated the form (before that, React blocks submits).
  for (let i = 0; i < 100 && !(await ev(`(() => { const b = document.querySelector('form button[type="submit"]'); return !!b && Object.keys(b).some((k) => k.startsWith("__reactProps")) })()`)); i++) await sleep(150)
}
const vis = (sel) => `[...document.querySelectorAll(${JSON.stringify(sel)})].find((n) => n.checkVisibility())`
const calls = () => ev("window.__calls ?? []")
const resendCalls = async () => (await calls()).filter((c) => c.path === "/api/resend-verification")
const shot = async (name) => {
  const r = await send("Page.captureScreenshot", { format: "png" })
  writeFileSync(path.join(outDir, "screenshots", `${name}.png`), Buffer.from(r.result.data, "base64"))
}
const clickEl = async (sel) => {
  const r = await ev(`(()=>{const el=${vis(sel)};if(!el)return null;el.scrollIntoView({block:'center'});const b=el.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()`)
  if (!r) return false
  for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: r.x, y: r.y, button: "left", clickCount: 1 })
  return true
}
const key = async (k, code, vk, extra = {}) => {
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, ...extra })
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk })
}
const resendBtn = vis('[data-slot="register-resend"] button')
const waitFor = async (expr, ms = 6000) => { for (let t = 0; t < ms; t += 100) { if (await ev(expr)) return true; await sleep(100) } return false }

async function registerOk(scenario) {
  await open("/register", { register: [R.created], ...scenario })
  // Let the streamed form settle (same 1.5 s settle as the Stage 8 scripts),
  // then type into each field like a visitor and confirm the values stuck.
  await sleep(1500)
  const fields = [["firstName", "Asha"], ["lastName", "Rao"], ["email", EMAIL], ["password", "longenough1"], ["confirmPassword", "longenough1"]]
  for (let attempt = 0; attempt < 3; attempt++) {
    for (const [name, value] of fields) {
      await ev(`(() => { const el = ${vis(`form input[name="${name}"]`)}; el.focus(); el.select() })()`)
      await send("Input.insertText", { text: value })
    }
    const filled = await ev(`(${JSON.stringify(fields)}).every(([n, v]) => ${vis("form")}?.elements.namedItem(n)?.value === v)`)
    if (filled) break
    await sleep(1000)
  }
  await clickEl('form button[type="submit"]')
  const done = await waitFor(`!!${vis('[data-slot="register-success"]')}`)
  if (!done) console.log("  DEBUG", JSON.stringify(await ev(`({ calls: (window.__calls||[]).map(c=>c.path), msg: document.querySelector('#register-message')?.innerText ?? null, errs: [...document.querySelectorAll('[id^="register-"][id$="-error"]')].map(e=>e.id), btn: document.querySelector('form button[type="submit"]')?.innerText, hydrated: Object.keys(document.querySelector('form button[type="submit"]')||{}).some(k=>k.startsWith('__reactProps')), values: [...(${vis("form")}?.elements ?? [])].filter(e=>e.name).map(e=>e.name+":"+(e.value ? e.value.length : 0)) })`)))
  return done
}

try {
  console.log("A. Registration form (resend not shown)")
  await open("/register", { register: [R.created], resend: [R.generic] })
  ok(await ev(`!!${vis("form")}`), "registration form is shown")
  ok(!(await ev(`!!document.querySelector('[data-slot="register-resend"]')`)), "no resend action on the registration form")
  ok(!(await ev(`[...document.querySelectorAll('button')].some((b) => /resend/i.test(b.innerText))`)), "no Resend button anywhere before success")
  await shot("a-register-form")

  console.log("B. Success screen (unchanged parts + new action, nothing sent on load)")
  ok(await registerOk({ resend: [R.slowGeneric, R.generic] }), "registration success state after 201")
  ok((await ev(`${vis('[data-slot="register-success"] h1')}?.innerText`)) === "Check your email", "heading: Check your email")
  ok((await ev(`${vis('[data-slot="register-success"]')}?.innerText`))?.includes(`We've sent a verification link to ${EMAIL}.`), "existing message shows the registered email")
  ok((await ev(`${vis('[data-slot="register-success"]')}?.innerText`))?.includes("The link expires in 24 hours."), "existing detail text unchanged")
  ok((await ev(`${vis('[data-slot="register-success"] a')}?.getAttribute('href')`)) === "/login" && (await ev(`${vis('[data-slot="register-success"] a')}?.innerText`)) === "Go to sign in", "existing Go to sign in link unchanged")
  ok((await ev(`${resendBtn}?.innerText`)) === "Resend verification email", "Resend verification email button shown, with its accessible name")
  ok((await ev(`${resendBtn}?.tagName`)) === "BUTTON" && (await ev(`${resendBtn}?.type`)) === "button", "semantic <button type=button>")
  ok((await ev(`document.activeElement?.id`)) === "register-title", "focus still moves to the success heading (unchanged)")
  await sleep(1500)
  ok((await resendCalls()).length === 0, "no resend request on load")
  await shot("b-success-initial")

  console.log("C. Loading state, one request despite repeated clicks")
  await clickEl('[data-slot="register-resend"] button')
  await sleep(200)
  ok((await ev(`${resendBtn}?.innerText`)) === "Sending…", "button text: Sending…")
  ok((await ev(`${resendBtn}?.getAttribute('aria-disabled') === 'true' || ${resendBtn}?.disabled`)), "button disabled while sending")
  ok(await ev(`!!${resendBtn}?.querySelector('svg.animate-spin')`), "loading spinner shown")
  ok((await ev(`document.querySelector('[data-slot="register-resend"] [role="status"]')?.innerText`))?.includes("Sending a new verification email"), "loading announced in role=status")
  ok((await ev(`document.activeElement === ${resendBtn}`)), "focus stays on the button while it is disabled")
  await shot("c-sending")
  await clickEl('[data-slot="register-resend"] button'); await clickEl('[data-slot="register-resend"] button')
  await key("Enter", "Enter", 13, { text: String.fromCharCode(13) })
  ok(await waitFor(`!!document.querySelector('[data-slot="register-resend-sent"]')`), "success message after the generic 200")
  const c1 = await resendCalls()
  ok(c1.length === 1, "exactly one POST despite repeated clicks and Enter")
  ok(c1[0]?.method === "POST" && c1[0]?.json === true, "POST with a JSON body")
  ok(JSON.stringify(c1[0]?.body) === JSON.stringify({ email: EMAIL }), "body is exactly { email } with the registered address")
  const sent = await ev(`document.querySelector('[data-slot="register-resend-sent"]')?.innerText`)
  ok(await ev(`!!document.querySelector('[data-slot="register-resend-sent"]')?.closest('[role="status"]')`), "success message is inside role=status")
  ok(/request received/i.test(sent) && !/(has been sent|was sent|delivered|we've sent a new)/i.test(sent), "wording says the request was received; no delivery claim")
  ok((await ev(`${resendBtn}?.innerText`)) === "Resend verification email" && !(await ev(`${resendBtn}?.getAttribute('aria-disabled') === 'true'`)), "button restored after completion")
  ok((await ev(`${vis('[data-slot="register-success"]')}?.innerText`))?.includes(`We've sent a verification link to ${EMAIL}.`), "original success message still visible")
  await shot("d-sent")

  console.log("D. Repeated interaction (sequential requests allowed, no cooldown)")
  await clickEl('[data-slot="register-resend"] button')
  ok(await waitFor(`(window.__calls||[]).filter(c=>c.path==='/api/resend-verification').length === 2 && !!document.querySelector('[data-slot="register-resend-sent"]')`), "a second, later click sends a second request and confirms again")

  console.log("E. Errors and retry")
  for (const [label, resp] of [["network failure", R.network], ["HTTP 500", R.fail500], ["HTTP 400", R.bad400], ["HTTP 429", R.rate429], ["HTTP 200 without success:true", R.ok200NoSuccess]]) {
    await registerOk({ resend: [resp, R.generic] })
    await clickEl('[data-slot="register-resend"] button')
    ok(await waitFor(`!!document.querySelector('[data-slot="register-resend-error"]')`), `${label} → error message`)
    const err = await ev(`document.querySelector('[data-slot="register-resend-error"]')?.innerText`)
    ok(err === "We couldn't send your request just now. Please try again." && (await ev(`document.querySelector('[data-slot="register-resend-error"]')?.getAttribute('role')`)) === "alert", `${label}: neutral text in role=alert (no server message shown)`)
    ok(!(await ev(`document.querySelector('[data-slot="register-resend-sent"]') !== null`)), `${label}: no success message`)
    if (label === "network failure") await shot("e-error")
    await clickEl('[data-slot="register-resend"] button')
    ok(await waitFor(`!!document.querySelector('[data-slot="register-resend-sent"]') && !document.querySelector('[data-slot="register-resend-error"]')`), `${label}: retry works and clears the error`)
    ok((await resendCalls()).length === 2, `${label}: two requests in total (error + retry)`)
  }

  console.log("F. Keyboard and focus ring")
  await registerOk({ resend: [R.generic] })
  await ev(`${vis('[data-slot="register-success"] a')}.focus()`)
  await key("Tab", "Tab", 9)
  ok((await ev(`document.activeElement === ${resendBtn}`)), "Tab from Go to sign in reaches the Resend button")
  ok((await ev(`getComputedStyle(document.activeElement).boxShadow !== 'none'`)), "visible focus ring on the Resend button")
  await shot("f-focus")
  await key("Enter", "Enter", 13, { text: String.fromCharCode(13) })
  ok(await waitFor(`!!document.querySelector('[data-slot="register-resend-sent"]')`) && (await resendCalls()).length === 1, "Enter sends one request")

  console.log("G. Sign-in navigation")
  await clickEl('[data-slot="register-success"] a[href="/login"]')
  ok(await waitFor(`location.pathname === '/login'`), "Go to sign in navigates to /login")
  ok((await ev(`Array.isArray(window.__calls)`)), "client-side navigation (same document)")

  console.log("H. Console")
  ok(!consoleLines.some((l) => l.includes(EMAIL)), "no console output contains the email address")
  ok(!consoleLines.some((l) => /^(error|exception)/.test(l)), "no console errors or exceptions")
} finally {
  console.log(`\n${passed} passed, ${failed} failed`)
  writeFileSync(path.join(outDir, "console.log"), consoleLines.join("\n"))
  ws.close(); proc.kill()
  process.exitCode = failed ? 1 : 0
}
