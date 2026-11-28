// Stage 10, step 5 — /verify-email confirmation page, real Chrome via CDP.
//
// FRONTEND ONLY, NO DATABASE WRITES: in the page, `fetch` for /api/verify-email
// is replaced (before any page script runs) by a stub that returns the API's
// documented JSON bodies and status codes (app/api/verify-email/route.ts).
// Every other request goes to the real server. The stub records each call
// (method, whether the query/body carried the expected token and email,
// referrerPolicy, cache) so the tests can count GETs and POSTs.
//
// usage: node cdp-verify-email.mjs <chrome> <profileDir> <baseUrl> <outDir>
import { spawn } from "node:child_process"
import { randomBytes } from "node:crypto"
import { mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"

const [chrome, profile, base, outDir] = process.argv.slice(2)
mkdirSync(path.join(outDir, "screenshots"), { recursive: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let passed = 0, failed = 0
const ok = (cond, label) => { cond ? passed++ : failed++; console.log(`  ${cond ? "PASS" : "FAIL"}  ${label}`) }

const TOKEN = randomBytes(32).toString("hex")
const EMAIL = "verify.stage10@example.test"
const link = (token = TOKEN, email = EMAIL) =>
  `/verify-email?${new URLSearchParams({ ...(token !== null && { token }), ...(email !== null && { email }) })}`

const R = {
  getValid: { status: 200, body: { valid: true, message: "Your email is ready to be verified." } },
  getInvalid400: { status: 400, body: { valid: false, code: "INVALID_OR_EXPIRED_TOKEN", message: "This verification link is invalid or has expired." } },
  getInvalid404: { status: 404, body: { valid: false, code: "INVALID_OR_EXPIRED_TOKEN", message: "This verification link is invalid or has expired." } },
  getAlready: { status: 409, body: { valid: false, code: "ALREADY_VERIFIED", message: "This email address has already been verified." } },
  getFailed: { status: 500, body: { valid: false, code: "VERIFICATION_FAILED", message: "We could not validate this verification link." } },
  postVerified: { status: 200, body: { success: true, code: "EMAIL_VERIFIED", message: "Your email address has been verified successfully." } },
  postAlready: { status: 409, body: { success: false, code: "ALREADY_VERIFIED", message: "This email address has already been verified." } },
  postInvalid: { status: 404, body: { success: false, code: "INVALID_OR_EXPIRED_TOKEN", message: "This verification link is invalid or has expired." } },
  postFailed: { status: 500, body: { success: false, code: "VERIFICATION_FAILED", message: "We could not complete email verification. Please try again." } },
}

const stub = (scenario) => `(() => {
  const S = ${JSON.stringify({ ...scenario, token: TOKEN, email: EMAIL })};
  const real = window.fetch.bind(window);
  window.__calls = [];
  let gi = 0, pi = 0;
  window.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === "string" ? input : input.url, location.href);
    if (url.pathname !== "/api/verify-email") return real(input, init);
    const method = (init.method || "GET").toUpperCase();
    let body = null; try { body = init.body ? JSON.parse(init.body) : null } catch {}
    window.__calls.push({
      method,
      queryOk: method === "GET" ? url.searchParams.get("token") === S.token && url.searchParams.get("email") === S.email : null,
      bodyOk: method === "POST" ? !!body && body.token === S.token && body.email === S.email && Object.keys(body).length === 2 : null,
      json: method === "POST" ? (init.headers || {})["Content-Type"] === "application/json" : null,
      referrerPolicy: init.referrerPolicy, cache: init.cache,
    });
    const list = method === "GET" ? (S.get || []) : (S.post || []);
    const r = list[Math.min(method === "GET" ? gi++ : pi++, Math.max(list.length - 1, 0))];
    if (!r) throw new TypeError("no stubbed response");
    if (r.delay) await new Promise((res) => setTimeout(res, r.delay));
    if (r.network) throw new TypeError("Failed to fetch");
    return new Response(JSON.stringify(r.body), { status: r.status, headers: { "content-type": "application/json" } });
  };
})();`

const port = 9377
const proc = spawn(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--user-data-dir=${profile}-verify-${Date.now()}`, `--remote-debugging-port=${port}`, "--window-size=1440,1000", "about:blank"], { stdio: "ignore" })
const consoleLines = []
const network = []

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
  if (m.method === "Runtime.consoleAPICalled") consoleLines.push(m.params.args.map((a) => a.value ?? a.description ?? "").join(" "))
  if (m.method === "Runtime.exceptionThrown") consoleLines.push("exception: " + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text))
  if (m.method === "Network.requestWillBeSent") network.push({ url: m.params.request.url, method: m.params.request.method, referer: m.params.request.headers?.Referer ?? "" })
})
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const ev = async (expr) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result.result?.value
await send("Runtime.enable"); await send("Page.enable"); await send("Network.enable")
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false })
await send("Emulation.setFocusEmulationEnabled", { enabled: true })

let stubId = null
async function open(url, scenario) {
  if (stubId) await send("Page.removeScriptToEvaluateOnNewDocument", { identifier: stubId })
  stubId = (await send("Page.addScriptToEvaluateOnNewDocument", { source: stub(scenario) })).result.identifier
  await send("Page.navigate", { url: base + url })
  for (let i = 0; i < 80 && (await ev("document.readyState")) !== "complete"; i++) await sleep(150)
  await ev("document.fonts.ready.then(()=>1)")
}
const visible = `[...document.querySelectorAll('[data-slot="verify-email"]')].find((n) => n.checkVisibility())`
const state = () => ev(`(${visible})?.dataset.state ?? null`)
const waitState = async (want, ms = 6000) => { for (let t = 0; t < ms; t += 100) { if ((await state()) === want) return true; await sleep(100) } return false }
const calls = () => ev("window.__calls ?? []")
const count = async (method) => (await calls()).filter((c) => c.method === method).length
const text = () => ev(`(${visible})?.innerText ?? ""`)
const heading = () => ev(`(${visible})?.querySelector('h1')?.innerText ?? null`)
const shot = async (name) => {
  const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false })
  writeFileSync(path.join(outDir, "screenshots", `${name}.png`), Buffer.from(r.result.data, "base64"))
}
const click = async (selector) => {
  const r = await ev(`(()=>{const el=(${visible})?.querySelector(${JSON.stringify(selector)});if(!el)return null;el.scrollIntoView({block:'center'});const b=el.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()`)
  if (!r) return false
  for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: r.x, y: r.y, button: "left", clickCount: 1 })
  return true
}
const leaks = async () => ev(`(() => {
  const html = document.documentElement.outerHTML;
  const store = JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage });
  return { dom: html.includes(${JSON.stringify(TOKEN)}), domEmail: html.includes(${JSON.stringify(EMAIL)}), storage: store.includes(${JSON.stringify(TOKEN)}) }
})()`)

try {
  console.log("A. Malformed or missing parameters (no request)")
  for (const [label, url] of [["missing token", link(null)], ["missing email", link(TOKEN, null)], ["short token", link("abc123")], ["non-hex token", link("z".repeat(64))], ["bad email", link(TOKEN, "not-an-email")]]) {
    await open(url, { get: [R.getValid] })
    ok(await waitState("invalid"), `${label}: invalid-link state`)
    ok((await count("GET")) === 0 && (await count("POST")) === 0, `${label}: no API request sent`)
  }
  ok((await ev(`!!(${visible})?.querySelector('[role="alert"]')`)), "invalid state uses role=alert")
  ok((await ev(`(${visible})?.querySelector('a')?.getAttribute('href')`)) === "/register", "invalid state links to /register")
  ok(!/verified!|has been verified/i.test(await text()), "invalid state does not claim verification")
  await shot("e-invalid-link")

  console.log("B. Loading, then valid link (GET only, no automatic POST)")
  await open(link(), { get: [{ ...R.getValid, delay: 1500 }] })
  await sleep(300)
  ok((await state()) === "loading", "loading state while GET is in progress")
  ok((await text()).includes("Checking your verification link..."), "loading message text")
  ok(await ev(`!!(${visible})?.querySelector('[role="status"]')`), "loading uses role=status")
  ok(!(await ev(`!!(${visible})?.querySelector('button')`)), "no Verify Email button while loading")
  await shot("a-loading")
  ok(await waitState("valid"), "valid state after GET 200 { valid: true }")
  ok((await heading()) === "Verify your email", "heading: Verify your email")
  ok((await ev(`(${visible})?.querySelector('button')?.innerText`)) === "Verify Email", "primary button: Verify Email")
  await sleep(2000)
  ok((await count("GET")) === 1, "exactly one GET")
  ok((await count("POST")) === 0, "no POST sent without a click")
  const [get] = await calls()
  ok(get.queryOk === true, "GET carries the token and email as query parameters")
  ok(get.referrerPolicy === "no-referrer" && get.cache === "no-store", "GET uses referrerPolicy no-referrer and cache no-store")
  ok(await ev(`document.querySelector('meta[name="referrer"]')?.content === "no-referrer"`), "page sets <meta name=referrer content=no-referrer>")
  ok(await ev(`document.querySelectorAll('main form').length === 0`), "no <form> on the page (nothing can submit by GET)")
  const l1 = await leaks()
  ok(await ev(`!document.body.innerText.includes(${JSON.stringify(TOKEN)}) && !document.body.innerText.includes(${JSON.stringify(EMAIL)})`), "token and email not in any rendered text")
  ok(await ev(`![...document.querySelectorAll('*')].some((el) => [...el.attributes].some((a) => a.value.includes(${JSON.stringify(TOKEN)})))`), "token not in any element attribute")
  console.log(`  INFO  token present in the HTML source (Next.js inline route data, not text or attributes): ${l1.dom}`)
  ok(!l1.storage, "token not in localStorage or sessionStorage")
  await shot("b-valid-link")

  console.log("C. Navigation away and back (no duplicate GET)")
  const navLink = await ev(`document.querySelector('header a[href="/shop"]') ? '/shop' : null`)
  ok(navLink === "/shop", "header has a client-side link to /shop")
  await ev(`document.querySelector('header a[href="/shop"]').click()`)
  for (let t = 0; t < 60 && (await ev("location.pathname")) !== "/shop"; t++) await sleep(100)
  await sleep(800)
  ok((await ev("location.pathname")) === "/shop" && (await ev("Array.isArray(window.__calls)")), "client-side navigation to /shop (same document)")
  await ev("history.back()")
  for (let t = 0; t < 60 && (await ev("location.pathname")) !== "/verify-email"; t++) await sleep(100)
  await sleep(800)
  ok((await state()) === "valid", "still the valid state after back navigation")
  ok((await count("GET")) === 1, "still exactly one GET after navigating away and back")

  console.log("D. Explicit Verify Email (POST once, button disabled while pending)")
  await open(link(), { get: [R.getValid], post: [{ ...R.postVerified, delay: 1200 }] })
  await waitState("valid")
  await click("button")
  await sleep(150)
  ok(await ev(`(${visible})?.querySelector('button')?.disabled === true`), "button disabled while POST is pending")
  ok((await ev(`(${visible})?.querySelector('button')?.innerText`)) === "Verifying…", "button shows Verifying… while pending")
  await click("button"); await click("button")
  ok(await waitState("verified"), "verified state after POST EMAIL_VERIFIED")
  ok((await count("POST")) === 1, "exactly one POST despite repeated clicks")
  const post = (await calls()).find((c) => c.method === "POST")
  ok(post.bodyOk === true && post.json === true, "POST JSON body is exactly { token, email }")
  ok(post.referrerPolicy === "no-referrer", "POST uses referrerPolicy no-referrer")
  ok((await heading()) === "Email verified!", "heading: Email verified!")
  ok(await ev(`!!(${visible})?.querySelector('svg.lucide-circle-check')`), "success icon shown")
  ok(await ev(`!!(${visible})?.querySelector('[role="status"]')`), "success message uses role=status")
  ok((await ev(`(${visible})?.querySelector('a')?.getAttribute('href')`)) === "/login" && (await ev(`(${visible})?.querySelector('a')?.innerText`)) === "Sign In", "Sign In link to /login")
  ok(await ev(`document.activeElement?.tagName === 'H1'`), "focus moves to the new heading after verifying")
  await shot("c-verified")

  console.log("E. Already verified (from GET and from POST)")
  await open(link(), { get: [R.getAlready] })
  ok(await waitState("already-verified"), "GET 409 ALREADY_VERIFIED → already-verified state")
  ok(/already been verified/i.test(await text()), "already-verified explanation")
  ok((await ev(`(${visible})?.querySelector('a')?.getAttribute('href')`)) === "/login", "already-verified: Sign In link to /login")
  ok((await count("POST")) === 0, "no POST")
  await shot("d-already-verified")
  await open(link(), { get: [R.getValid], post: [R.postAlready] })
  await waitState("valid"); await click("button")
  ok(await waitState("already-verified"), "POST 409 ALREADY_VERIFIED → already-verified state")

  console.log("F. Invalid or expired token")
  for (const [label, scenario, action] of [
    ["GET 404", { get: [R.getInvalid404] }, false],
    ["GET 400", { get: [R.getInvalid400] }, false],
    ["POST 404 INVALID_OR_EXPIRED_TOKEN", { get: [R.getValid], post: [R.postInvalid] }, true],
  ]) {
    await open(link(), scenario)
    if (action) { await waitState("valid"); await click("button") }
    ok(await waitState("invalid"), `${label} → invalid-link state`)
    ok(/expired or already been used/i.test(await text()), `${label}: explains expired or already used`)
  }

  console.log("G. Service errors and Retry (repeats GET only)")
  await open(link(), { get: [R.getFailed, R.getValid] })
  ok(await waitState("error"), "GET 500 VERIFICATION_FAILED → service-error state")
  ok(await ev(`!!(${visible})?.querySelector('[role="alert"]')`), "error uses role=alert")
  ok((await ev(`(${visible})?.querySelector('button')?.innerText`)) === "Try again", "Retry button shown")
  await shot("f-service-error")
  await click("button")
  ok(await waitState("valid"), "Retry repeats GET and shows the valid state")
  ok((await count("GET")) === 2 && (await count("POST")) === 0, "Retry sent one more GET and no POST")
  await open(link(), { get: [{ network: true }] })
  ok(await waitState("error"), "network failure on GET → service-error state")
  await open(link(), { get: [R.getValid, R.getValid], post: [R.postFailed] })
  await waitState("valid"); await click("button")
  ok(await waitState("error"), "POST 500 VERIFICATION_FAILED → service-error state")
  await click("button")
  ok(await waitState("valid"), "Retry after a failed POST repeats GET, not POST")
  ok((await count("POST")) === 1 && (await count("GET")) === 2, "after Retry: 2 GETs, still 1 POST")
  await open(link(), { get: [{ status: 200, body: { valid: false } }] })
  ok(await waitState("error"), "GET 200 without valid:true is not treated as valid")

  console.log("H. Keyboard")
  await open(link(), { get: [R.getValid], post: [R.postVerified] })
  await waitState("valid")
  await ev(`(${visible})?.querySelector('button')?.focus()`)
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 })
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 })
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9, modifiers: 8 })
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9, modifiers: 8 })
  ok(await ev(`document.activeElement?.innerText === 'Verify Email'`), "Verify Email button reachable by keyboard")
  ok(await ev(`getComputedStyle(document.activeElement).boxShadow !== 'none'`), "visible focus ring on the focused button")
  await shot("b2-valid-focus")
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: String.fromCharCode(13) })
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 })
  ok(await waitState("verified"), "Enter on Verify Email sends the POST")

  console.log("I. Privacy checks over the whole run")
  ok(!consoleLines.some((l) => l.includes(TOKEN) || l.includes(EMAIL)), "no console output contains the token or email")
  const leaked = network.filter((n) => n.referer.includes(TOKEN))
  ok(!leaked.some((n) => new URL(n.url).origin !== new URL(base).origin), "no CROSS-ORIGIN request carried the token in a Referer header")
  console.log(`  INFO  same-origin requests sent with the token in Referer (before the meta tag applies): ${leaked.length}; paths: ${[...new Set(leaked.map((n) => new URL(n.url).pathname.replace(/[^/]+$/, "*")))].join(", ")}`)
  ok(!network.some((n) => n.url.includes("/api/verify-email") && n.referer.includes(TOKEN)), "API calls never carry the token in a Referer header")
  const html = await (await fetch(base + link())).text()
  const outside = html.replace(/<script[\s\S]*?<\/script>/g, "")
  ok(!outside.includes(TOKEN) && !outside.includes(EMAIL) && !outside.includes(encodeURIComponent(EMAIL)), "server-rendered HTML outside <script> contains neither the token nor the email")
  console.log(`  INFO  token occurrences inside Next.js <script> route data in the server HTML: ${html.split(TOKEN).length - 1}`)
} finally {
  console.log(`\n${passed} passed, ${failed} failed`)
  writeFileSync(path.join(outDir, "console.log"), consoleLines.join("\n"))
  ws.close(); proc.kill()
  process.exitCode = failed ? 1 : 0
}
