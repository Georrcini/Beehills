// Stage 8 browser end-to-end: Create account + email verification, real mouse
// and keyboard through Chrome DevTools Protocol.
//
// RUNS ONLY AGAINST THE DISPOSABLE TEST SETUP: the server must run with
// tests/cart-pg/dev-server-preload.mjs (throwaway PostgreSQL) and
// tests/auth-pg/resend-stand-in.mjs (no real emails). Before any write the
// script checks that /shop/pillar-candle shows the test-only marker product.
//
// usage: BEEHILLS_TEST_DATABASE_URL=... BEEHILLS_TEST_OUTBOX=... \
//        node cdp-register.mjs <chrome> <profileDir> <baseUrl> <outDir>
import { spawn, spawnSync } from "node:child_process"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"

import { ROOT } from "../../../tests/cart/harness.mjs"
import { connectTestDb } from "../../../tests/cart-pg/pg-harness.mjs"

const [chrome, profile, base, outDir] = process.argv.slice(2)
const OUTBOX = process.env.BEEHILLS_TEST_OUTBOX
if (!OUTBOX) throw new Error("BEEHILLS_TEST_OUTBOX must be set")
const PASSWORD = "Stage8-browser-pw"
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let passed = 0, failed = 0
const ok = (cond, label) => { cond ? passed++ : failed++; console.log(`  ${cond ? "PASS" : "FAIL"}  ${label}`) }

const seed = spawnSync(process.execPath, ["--no-warnings", path.join(ROOT, "tests/cart-pg/seed-e2e.mts")], { env: process.env, encoding: "utf8" })
if (seed.status !== 0) throw new Error("seed failed: " + seed.stderr)
const { db, close } = await connectTestDb()
const mailsTo = (email) => existsSync(OUTBOX)
  ? readFileSync(OUTBOX, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((m) => m.to.includes(email))
  : []

const port = 9371
const proc = spawn(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--user-data-dir=${profile}-reg-${Date.now()}`, `--remote-debugging-port=${port}`, "--window-size=1440,1000", "about:blank"], { stdio: "ignore" })
const logs = []
const requests = []

async function openPage(wsUrl) {
  const ws = new WebSocket(wsUrl)
  await new Promise((r) => ws.addEventListener("open", r))
  let id = 0
  const pending = new Map()
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data)
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) }
    if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) logs.push(`${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(" ")}`.slice(0, 220))
    if (m.method === "Runtime.exceptionThrown") logs.push("exception: " + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).slice(0, 220))
    if (m.method === "Network.requestWillBeSent") requests.push({ url: m.params.request.url, method: m.params.request.method, body: m.params.request.postData ?? "" })
  })
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
  const ev = async (expr) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result.result?.value
  await send("Runtime.enable"); await send("Page.enable"); await send("Network.enable")
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false })
  await send("Emulation.setFocusEmulationEnabled", { enabled: true })
  const settle = async () => { for (let i = 0; i < 80 && (await ev("document.readyState")) !== "complete"; i++) await sleep(250); await ev("document.fonts.ready.then(()=>1)"); await sleep(1500) }
  const go = async (p) => { await send("Page.navigate", { url: p.startsWith("http") ? p : base + p }); await settle() }
  const clickAt = async (expr, clicks = 1) => {
    await ev(`${expr}.scrollIntoView({block:'center'})`); await sleep(150)
    const r = await ev(`(()=>{const b=${expr}.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()`)
    for (let c = 0; c < clicks; c++) for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: r.x, y: r.y, button: "left", clickCount: 1 })
    await sleep(300)
  }
  const key = async (k, code, vk, modifiers = 0) => { for (const type of ["rawKeyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: k, code, windowsVirtualKeyCode: vk, modifiers }) }
  const type = async (text) => { for (const ch of text) await send("Input.dispatchKeyEvent", { type: "char", text: ch, key: ch, unmodifiedText: ch }) }
  const fill = async (id, text) => { await clickAt(`document.getElementById('${id}')`); await key("a", "KeyA", 65, 2); await key("Backspace", "Backspace", 8); await type(text) }
  const waitFor = async (expr, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(expr)) return true; await sleep(250) } return false }
  const cookies = async () => (await send("Network.getCookies", { urls: [base] })).result.cookies
  const shot = async (name) => {
    const h = await ev("document.documentElement.scrollHeight")
    await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: h, deviceScaleFactor: 1, mobile: false })
    await sleep(400)
    const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1440, height: h, scale: 1 } })
    writeFileSync(`${outDir}/${name}.png`, Buffer.from(r.result.data, "base64"))
    await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false })
  }
  return { send, ev, go, clickAt, key, type, fill, waitFor, cookies, shot }
}

const registerPosts = () => requests.filter((r) => r.method === "POST" && r.url.endsWith("/api/register"))
const invalidIds = `[...document.querySelectorAll('form [aria-invalid=true]')].map(e=>e.id).sort().join()`
const sessionCookie = async (P) => (await P.cookies()).some((c) => /authjs\.session-token/.test(c.name))
const submit = `document.querySelector('form button[type=submit]')`

try {
  let t; for (let i = 0; i < 40; i++) { try { t = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break } catch { await sleep(250) } }
  const P = await openPage(t.find((x) => x.type === "page").webSocketDebuggerUrl)

  console.log("[safety]")
  await P.go("/shop/pillar-candle")
  const onTestDb = (await P.ev(`document.querySelector('main h1')?.textContent.includes('E2E Test Pillar')`)) === true
  ok(onTestDb, "server reads the disposable test database (marker product page renders)")
  if (!onTestDb) throw new Error("Not the disposable test database — stopping before any write.")

  console.log("[register page]")
  await P.go("/register")
  ok((await P.ev("document.title")) === "Create account · BeeHills", "title 'Create account · BeeHills'")
  ok((await P.ev(`document.querySelector('meta[name=robots]')?.content`))?.includes("noindex") === true, "noindex, like the sign-in page")
  ok((await P.ev(`document.querySelector('main h1')?.textContent`)) === "Join the hive", "h1 'Join the hive'")
  ok((await P.ev(`document.querySelector('main h1 + p')?.textContent`)) === "Create your account with your email address and password. We'll verify your email before your first sign-in.", "subtitle: approved wording, no unbuilt-feature promises (review correction)")
  ok((await P.ev(`document.querySelectorAll('header').length===1 && document.querySelectorAll('footer').length===1`)) === true, "one header, one Footer B")
  ok((await P.ev(`document.querySelector('footer').textContent.includes('[Opening hours]')`)) === true, "Footer B keeps the approved [Opening hours]")
  const fields = await P.ev(`JSON.stringify(['firstName','lastName','email','phone','password','confirmPassword'].map(f=>{const i=document.getElementById('register-'+f);return [f,i?.type,i?.autocomplete,document.querySelector('label[for=register-'+f+']')?.textContent.trim()]}))`)
  ok(fields === JSON.stringify([["firstName", "text", "given-name", "First name"], ["lastName", "text", "family-name", "Last name"], ["email", "email", "email", "Email"], ["phone", "tel", "tel", "Mobile number (for delivery updates) (optional)"], ["password", "password", "new-password", "Password"], ["confirmPassword", "password", "new-password", "Confirm password"]]), "six labelled fields with correct types and autocomplete (mobile announced as optional)")
  ok((await P.ev(`[document.getElementById('register-email').placeholder,document.getElementById('register-phone').placeholder,document.getElementById('register-password').placeholder].join('|')`)) === "you@example.com|+91|At least 8 characters", "PDF placeholders: you@example.com, +91, At least 8 characters")
  // Base UI: the visible control is the role=checkbox element; the id sits on its hidden native input.
  const marketing = `document.getElementById('register-marketing').parentElement.querySelector('[role=checkbox]')`
  ok((await P.ev(`document.getElementById('register-marketing').disabled`)) === true, "marketing: native input disabled (never submitted)")
  ok((await P.ev(`${marketing}.getAttribute('aria-disabled')==='true' && ${marketing}.getAttribute('aria-checked')==='false' && !${marketing}.hasAttribute('data-checked')`)) === true, "marketing checkbox: unchecked and disabled")
  ok((await P.ev(`${marketing}.parentElement.textContent.includes('Coming soon') && /coming soon/.test(${marketing}.getAttribute('aria-label'))`)) === true, "marketing checkbox: visible 'Coming soon' + accessible name")
  await P.clickAt(marketing)
  ok((await P.ev(`${marketing}.getAttribute('aria-checked')!=='true' && !${marketing}.hasAttribute('data-checked')`)) === true, "clicking the marketing checkbox does nothing")
  const legal = `document.querySelector('[data-slot=register-legal]')`
  ok((await P.ev(`${legal}.querySelectorAll('a').length===0 && ${legal}.textContent.includes('Coming soon') && ${legal}.textContent.includes('Terms') && ${legal}.textContent.includes('Privacy policy')`)) === true, "Terms and Privacy policy: not links, 'Coming soon' shown (no legal text invented)")
  ok((await P.ev(`[...document.querySelectorAll('main a')].find(a=>a.textContent==='Sign in')?.getAttribute('href')`)) === "/login", "'Sign in' links to /login")
  ok((await P.ev(`document.querySelector('aside [role=img]')?.getAttribute('aria-label')`))?.startsWith("Photo coming soon") === true && (await P.ev(`document.body.textContent.includes('Photo: candle')`)) === false, "photo slot: labelled placeholder; designer caption not rendered")
  ok((await P.ev(`JSON.stringify([...document.querySelectorAll('aside li p:first-child')].map(p=>p.textContent))`)) === JSON.stringify(["Your cart comes with you", "Email confirmed first", "Password kept private", "Your details, your choice"]), "panel: four truthful account statements (review correction)")
  ok((await P.ev(`/track every order|save addresses|faster checkout|first word on new batches/i.test(document.querySelector('aside').textContent)`)) === false, "panel: no unbuilt-feature claims")
  ok((await P.ev(`(()=>{const t=document.querySelector('aside [data-slot=placeholder-tag]');return !!t && t.checkVisibility() && t.textContent==='Photo coming soon' && t.getAttribute('aria-hidden')==='true'})()`)) === true, "photo slot: visible 'Photo coming soon' tag (screen readers use the slot's label)")
  // Keyboard order.
  await P.clickAt(`document.getElementById('register-firstName')`)
  const order = []
  for (let i = 0; i < 7; i++) { await P.key("Tab", "Tab", 9); order.push(await P.ev(`document.activeElement.id || document.activeElement.textContent.trim().slice(0,20)`)) }
  ok(order.join(",") === "register-lastName,register-email,register-phone,register-password,register-confirmPassword,Create account,Sign in", `Tab order skips the disabled checkbox: ${order.join(" → ")}`)

  console.log("[validation]")
  await P.go("/register")
  requests.length = 0
  await P.clickAt(submit)
  await P.waitFor(`document.querySelectorAll('form [aria-invalid=true]').length>0`)
  ok((await P.ev(invalidIds)) === "register-confirmPassword,register-email,register-firstName,register-lastName,register-password", "empty submit: five required fields flagged (mobile optional)")
  ok((await P.ev(`document.getElementById('register-message')?.getAttribute('role')`)) === "alert", "form message announced (role=alert)")
  ok((await P.ev(`document.activeElement.id`)) === "register-firstName", "focus moves to the first field to fix")
  ok((await P.ev(`document.getElementById('register-firstName').getAttribute('aria-describedby')`)) === "register-firstName-error", "each error is tied to its field (aria-describedby)")
  ok(registerPosts().length === 0, "nothing sent to the server")
  await P.shot("register-validation-empty-1440")

  await P.go("/register")
  requests.length = 0
  await P.fill("register-firstName", "Asha")
  await P.fill("register-lastName", "Rao")
  await P.fill("register-email", "asha@")
  await P.fill("register-phone", "12345")
  await P.fill("register-password", "longenough1")
  await P.fill("register-confirmPassword", "longenough2")
  await P.clickAt(submit)
  await P.waitFor(`document.querySelectorAll('form [aria-invalid=true]').length>0`)
  ok((await P.ev(invalidIds)) === "register-confirmPassword,register-email,register-phone", "invalid email, invalid mobile and mismatched passwords flagged")
  ok((await P.ev(`document.getElementById('register-confirmPassword-error')?.textContent`)) === "Passwords don't match.", "'Passwords don't match.'")
  ok((await P.ev(`document.getElementById('register-phone-error')?.textContent`))?.startsWith("Enter a valid 10-digit Indian mobile number") === true, "Indian mobile message")
  ok((await P.ev(`document.getElementById('register-firstName').value + '|' + document.getElementById('register-email').value`)) === "Asha|asha@", "typed names/email are kept")
  ok((await P.ev(`document.getElementById('register-password').value + document.getElementById('register-confirmPassword').value`)) === "", "password fields are cleared")
  ok(registerPosts().length === 0, "nothing sent to the server")
  await P.shot("register-validation-fields-1440")

  console.log("[successful registration]")
  const email = `asha.${Date.now()}@example.test`
  await P.go("/register")
  requests.length = 0
  await P.fill("register-firstName", "Asha")
  await P.fill("register-lastName", "Rao")
  await P.fill("register-email", email)
  await P.fill("register-phone", "98765 43210")
  await P.fill("register-password", PASSWORD)
  await P.fill("register-confirmPassword", PASSWORD)
  await P.clickAt(submit, 3) // rapid triple click
  const busySeen = await P.ev(`${submit}?.disabled===true || !!document.querySelector('[data-slot=register-success]')`)
  ok(busySeen === true, "button disabled while sending (or already done)")
  ok(await P.waitFor(`!!document.querySelector('[data-slot=register-success]')`), "success view appears")
  await sleep(1500)
  ok(registerPosts().length === 1, `triple click sent exactly one request (${registerPosts().length})`)
  const sent = JSON.parse(registerPosts()[0]?.body || "{}")
  ok(sent.name === "Asha Rao" && sent.email === email && sent.phone === "+919876543210" && !("confirmPassword" in sent), "request: joined name, email, normalised phone, no confirmation")
  ok((await P.ev(`document.querySelector('main h1')?.textContent`)) === "Check your email", "'Check your email'")
  ok((await P.ev(`document.querySelector('[data-slot=register-success] [role=status]')?.textContent.includes(${JSON.stringify(email)})`)) === true, "confirmation names the email address")
  ok((await P.ev(`document.querySelector('[data-slot=register-success]').textContent.includes('verify your email address before signing in')`)) === true, "explains: verify before signing in")
  ok((await P.ev(`document.activeElement === document.querySelector('main h1')`)) === true, "focus moves to the confirmation heading")
  ok((await P.ev(`document.querySelector('[data-slot=register-success] a')?.getAttribute('href')`)) === "/login", "link back to sign in")
  ok(!(await sessionCookie(P)), "not signed in automatically")
  const pageText = await P.ev(`location.href + document.documentElement.outerHTML + JSON.stringify(localStorage) + JSON.stringify(sessionStorage)`)
  ok(!pageText.includes(PASSWORD), "password not in the URL, page or browser storage")
  const raw = new URL(mailsTo(email).at(-1)?.text.match(/https?:\/\/\S+/)?.[0] ?? base).searchParams.get("token") ?? ""
  ok(raw.length === 64 && !pageText.includes(raw), "verification token never reaches the browser page")
  ok(requests.every((r) => !r.url.includes(PASSWORD)), "password never in any request URL")
  const user = await db.user.findUnique({ where: { emailNormalized: email } })
  ok(user?.phone === "+919876543210" && user?.emailVerified === null && user?.name === "Asha Rao", "database: name joined, phone +919876543210, unverified")
  ok(mailsTo(email).length === 1, "one verification email recorded by the stand-in")
  await P.shot("register-success-1440")

  console.log("[sign in before verification]")
  await P.go("/login")
  await P.fill("login-email", email)
  await P.fill("login-password", PASSWORD)
  await P.clickAt(`document.querySelector('form button[type=submit]')`)
  ok(await P.waitFor(`!!document.getElementById('login-error')`), "unverified account cannot sign in (existing generic message)")
  ok(!(await sessionCookie(P)), "no session cookie")

  console.log("[email verification]")
  const link = mailsTo(email).at(-1).text.match(/https?:\/\/\S+/)[0]
  await P.go(link)
  ok((await P.ev("location.pathname + location.search")) === "/login?verified=success", "link → /login?verified=success")
  ok((await P.ev(`document.querySelector('[data-slot=verification-notice]')?.dataset.result`)) === "success" && (await P.ev(`document.querySelector('[data-slot=verification-notice]').textContent`)) === "Your email address is verified. You can now sign in.", "readable success notice")
  ok((await P.ev(`document.body.textContent.includes('{"message"')`)) === false, "no raw JSON shown")
  ok((await db.user.findUnique({ where: { emailNormalized: email } }))?.emailVerified instanceof Date, "database: email verified")
  await P.shot("verify-success-1440")

  await P.go(link)
  ok((await P.ev("location.search")) === "?verified=invalid" && (await P.ev(`document.querySelector('[data-slot=verification-notice]')?.getAttribute('role')`)) === "alert", "same link again → readable 'invalid or expired' notice (role=alert)")
  ok((await P.ev(`document.querySelector('[data-slot=verification-notice]').textContent`)).startsWith("This verification link is invalid, has expired or has already been used."), "plain-language failure text, no internals")
  await P.shot("verify-invalid-1440")
  await P.go("/api/verify-email?token=" + "0".repeat(64) + "&email=nobody%40example.test")
  ok((await P.ev("location.search")) === "?verified=invalid", "made-up link → invalid notice")
  await P.go("/login?verified=<script>")
  ok((await P.ev(`!!document.querySelector('[data-slot=verification-notice]')`)) === false, "unknown ?verified= value shows nothing")

  console.log("[sign in after verification]")
  await P.go("/login?verified=success")
  await P.fill("login-email", email)
  await P.fill("login-password", PASSWORD)
  await P.clickAt(`document.querySelector('form button[type=submit]')`)
  ok(await P.waitFor(`location.pathname === '/'`), "verified account signs in (to the home page)")
  ok(await sessionCookie(P), "session cookie set")

  console.log("[signed-in visitor opens /register]")
  await P.go("/register")
  ok(await P.waitFor(`location.pathname === '/'`), "redirected to the home page")
  ok((await P.ev(`!!document.getElementById('register-firstName')`)) === false, "the form is not shown")
  await P.shot("register-signed-in-redirect-1440")

  console.log("[navigation]")
  await P.send("Network.clearBrowserCookies")
  await P.go("/login")
  const create = `[...document.querySelectorAll('main a')].find(a=>a.textContent==='Create an account' && a.checkVisibility())`
  ok((await P.ev(`${create}?.getAttribute('href')`)) === "/register" && (await P.ev(`${create}.closest('p').textContent.includes('Coming soon')`)) === false, "Login: 'Create an account' is a real link (no 'Coming soon')")
  await P.clickAt(create)
  ok(await P.waitFor(`location.pathname === '/register' && document.getElementById('register-firstName')?.checkVisibility()`), "click → /register")
  // Next.js keeps the page just left in the DOM, hidden by React <Activity>
  // (Cache Components), so these checks only count visible elements.
  await P.fill("register-firstName", "Draft")
  await P.fill("register-password", PASSWORD)
  await P.fill("register-confirmPassword", PASSWORD)
  await P.clickAt(`[...document.querySelectorAll('main a')].find(a=>a.textContent==='Sign in' && a.checkVisibility())`)
  ok(await P.waitFor(`location.pathname === '/login' && document.getElementById('login-email')?.checkVisibility() && !document.getElementById('register-firstName')?.checkVisibility()`), "'Sign in' → /login")
  ok((await P.ev(`(()=>{const f=document.getElementById('register-password')?.form;return !f || (f.elements.password.value==='' && f.elements.confirmPassword.value==='')})()`)) === true, "the hidden register page keeps no password after navigating away")
  const loginSoon = await P.ev(`JSON.stringify([...document.querySelectorAll('main [data-slot=coming-soon]')].filter(t=>t.checkVisibility()).map(t=>t.parentElement.textContent.replace('Coming soon','').trim().slice(0,30)))`)
  ok(JSON.parse(loginSoon).length === 3 && ["Forgot password?", "Keep me signed in", "Sign in with a one-time email"].every((t, i) => JSON.parse(loginSoon)[i].startsWith(t)), `Login keeps its other three 'Coming soon' items: ${loginSoon}`)

  console.log("[duplicate and failure messages]")
  await P.go("/register")
  requests.length = 0
  await P.fill("register-firstName", "Other")
  await P.fill("register-lastName", "Person")
  await P.fill("register-email", email.toUpperCase())
  await P.fill("register-password", "Another-pass-99")
  await P.fill("register-confirmPassword", "Another-pass-99")
  await P.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r", unmodifiedText: "\r" })
  await P.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 })
  ok(await P.waitFor(`document.getElementById('register-message')?.textContent.startsWith("We couldn't create an account with these details")`), "existing email (any case) → neutral message suggesting sign in (submitted with Enter)")
  ok(registerPosts().length === 1, "one request")
  ok((await db.user.count({ where: { emailNormalized: email } })) === 1, "still one account")
  await P.shot("register-duplicate-1440")

  const failing = `fail.${Date.now()}+fail@example.test`
  await P.go("/register")
  await P.fill("register-firstName", "Mail")
  await P.fill("register-lastName", "Fails")
  await P.fill("register-email", failing)
  await P.fill("register-password", PASSWORD)
  await P.fill("register-confirmPassword", PASSWORD)
  await P.clickAt(submit)
  ok(await P.waitFor(`document.getElementById('register-message')?.textContent === "We couldn't create your account just now. Please try again."`), "email service failure → 'try again' message")
  ok((await db.user.findUnique({ where: { emailNormalized: failing } })) === null, "no account left behind")

  console.log("[console]")
  ok(logs.length === 0, `no console errors or warnings${logs.length ? ": " + logs.join(" | ") : ""}`)
} catch (error) {
  failed++
  console.log("  FAIL  unexpected error: " + (error?.stack ?? error))
} finally {
  await db.$executeRawUnsafe(`TRUNCATE "users", "email_verification_tokens" CASCADE`).catch(() => {})
  await close()
  proc.kill()
}
console.log(`\n${passed} passed, ${failed} failed`)
process.exitCode = failed ? 1 : 0
