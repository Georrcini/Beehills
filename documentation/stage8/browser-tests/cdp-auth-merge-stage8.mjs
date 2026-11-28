// STAGE 8 COPY of documentation/stage6/browser-tests/cdp-auth-merge.mjs (the
// approved Stage 6 file is left unchanged). Only the checks superseded by the
// approved Stage 8 change are updated: "Create an account" on the sign-in page
// is now a link to /register instead of a disabled "Coming soon" item. Every
// other Stage 6 check is identical.
// Stage 6 browser end-to-end checks: login page, sign-in/out, guest-cart merge,
// header recovery, multi-tab, ownership — real CDP mouse/keyboard input.
//
// RUNS ONLY AGAINST THE DISPOSABLE TEST DATABASE. The dev server must be
// started with tests/cart-pg/dev-server-preload.mjs (see that file). Before any
// write the script checks that /shop shows the test-only marker product.
//
// usage: BEEHILLS_TEST_DATABASE_URL=... node cdp-auth-merge.mjs <chrome> <profileDir> <baseUrl> <outDir>
import { spawn, spawnSync } from "node:child_process"
import { randomBytes, createHash } from "node:crypto"
import { writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..")
const { connectTestDb } = await import(new URL("file:///" + path.join(ROOT, "tests/cart-pg/pg-harness.mjs").replace(/\\/g, "/")).href)

const [chrome, profile, base, outDir] = process.argv.slice(2)
const PASSWORD = "Stage6-test-only-pw"
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let passed = 0, failed = 0
const ok = (cond, label) => { cond ? passed++ : failed++; console.log(`  ${cond ? "PASS" : "FAIL"}  ${label}`) }
const hash = (t) => createHash("sha256").update(t).digest("hex")

// Fresh test data.
const seed = spawnSync(process.execPath, ["--no-warnings", path.join(ROOT, "tests/cart-pg/seed-e2e.mts")], { env: process.env, encoding: "utf8" })
if (seed.status !== 0) throw new Error("seed failed: " + seed.stderr)
const { db, close } = await connectTestDb()
const linesOf = async (userId) => {
  const cart = await db.cart.findFirst({ where: { userId, status: "ACTIVE" }, include: { items: true } })
  return Object.fromEntries((cart?.items ?? []).map((i) => [i.variantId, i.quantity]).sort())
}

const port = 9361
const proc = spawn(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--user-data-dir=${profile}-auth-${Date.now()}`, `--remote-debugging-port=${port}`, "--window-size=1440,1000", "about:blank"], { stdio: "ignore" })
const logs = []
const posts = []
/** @type {null | ((params: any, send: Function) => void)} */
let onPaused = null

/** One CDP page session. */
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
    if (m.method === "Fetch.requestPaused") onPaused?.(m.params, send)
    if (m.method === "Network.requestWillBeSent" && m.params.request.method === "POST") posts.push({ url: m.params.request.url, action: m.params.request.headers["Next-Action"] ?? m.params.request.headers["next-action"] ?? null, t: Date.now() })
  })
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
  const ev = async (expr) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result.result?.value
  await send("Runtime.enable"); await send("Page.enable"); await send("Network.enable")
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false })
  await send("Emulation.setFocusEmulationEnabled", { enabled: true })
  const settle = async () => { for (let i = 0; i < 80 && (await ev("document.readyState")) !== "complete"; i++) await sleep(250); await ev("document.fonts.ready.then(()=>1)"); await sleep(1500) }
  const go = async (p) => { await send("Page.navigate", { url: base + p }); await settle() }
  const clickAt = async (expr) => {
    await ev(`${expr}.scrollIntoView({block:'center'})`); await sleep(150)
    const r = await ev(`(()=>{const b=${expr}.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()`)
    for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: r.x, y: r.y, button: "left", clickCount: 1 })
    await sleep(300)
  }
  const key = async (k, code, vk, modifiers = 0) => { for (const type of ["rawKeyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: k, code, windowsVirtualKeyCode: vk, modifiers }) }
  const enter = async () => { await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r", unmodifiedText: "\r" }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 }) }
  const type = async (text) => { for (const ch of text) await send("Input.dispatchKeyEvent", { type: "char", text: ch, key: ch, unmodifiedText: ch }) }
  const cookies = async () => (await send("Network.getCookies", { urls: [base] })).result.cookies
  const waitFor = async (expr, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(expr)) return true; await sleep(250) } return false }
  const shot = async (name) => {
    const h = await ev("document.documentElement.scrollHeight")
    await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: h, deviceScaleFactor: 1, mobile: false })
    await sleep(400)
    const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1440, height: h, scale: 1 } })
    writeFileSync(`${outDir}/${name}.png`, Buffer.from(r.result.data, "base64"))
    await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false })
  }
  return { ws, send, ev, go, settle, clickAt, key, enter, type, cookies, waitFor, shot }
}

const badge = `document.querySelector('[data-slot=cart-count]')?.textContent`
const heading = `document.querySelector('main h1')?.textContent`
const countFromHeading = (h) => Number((h ?? "").match(/\((\d+)\)/)?.[1] ?? 0)

try {
  let t; for (let i = 0; i < 40; i++) { try { t = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break } catch { await sleep(250) } }
  const P = await openPage(t.find((x) => x.type === "page").webSocketDebuggerUrl)

  console.log("[safety]")
  // The product page is rendered at request time (a build-time /shop cache may come from another database).
  await P.go("/shop/pillar-candle")
  const onTestDb = (await P.ev(`document.querySelector('main h1')?.textContent.includes('E2E Test Pillar')`)) === true
  ok(onTestDb, "server reads the disposable test database (marker product page renders)")
  if (!onTestDb) throw new Error("ABORT: the server is not using the disposable test database.")

  const hydrated = (sel) => P.waitFor(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});return !!e && Object.keys(e).some(k=>k.startsWith('__reactFiber'))})()`, 30000)
  const login = async (email, password = PASSWORD) => {
    await hydrated("main form")
    await P.clickAt(`document.querySelector('#login-email')`); await P.type(email)
    await P.clickAt(`document.querySelector('#login-password')`); await P.type(password)
    await P.enter() // real Enter (implicit form submission)
  }
  const addFromProductPage = async (size, quantity) => {
    await P.go("/shop/pillar-candle")
    await hydrated("[data-slot=size-selector]")
    await P.clickAt(`[...document.querySelectorAll('[data-slot=size-selector] [role=radio]')].find(r=>r.textContent.startsWith(${JSON.stringify(size)}))`)
    for (let i = 1; i < quantity; i++) await P.clickAt(`document.querySelector('[aria-label="Increase quantity"]')`)
    await P.clickAt(`[...document.querySelectorAll('main button')].find(b=>b.textContent.trim()==='Add to cart')`)
    await P.waitFor(`document.querySelector('#purchase-status')?.textContent.length > 0`)
    await sleep(800)
  }
  const signOut = async () => {
    await P.go("/login")
    await hydrated("[data-slot=signed-in] button")
    await P.clickAt(`[...document.querySelectorAll('main button')].find(b=>b.textContent.trim()==='Sign out')`)
    await P.waitFor(`!!document.querySelector('#login-email')`)
    await sleep(800)
  }
  const sessionCookie = async () => (await P.cookies()).find((c) => c.name.endsWith("authjs.session-token"))
  const guestCookie = async () => (await P.cookies()).find((c) => c.name === "bh_cart")
  const consistent = async (label) => {
    await P.go("/cart")
    const b = await P.ev(badge), h = await P.ev(heading)
    ok(String(countFromHeading(h)) === b, `${label}: header badge ${b} = cart heading "${h}"`)
    return Number(b)
  }

  console.log("[login page]")
  const rawHtml = await (await fetch(base + "/login")).text()
  const at = rawHtml.indexOf('id="login-email"')
  const formTag = at < 0 ? "" : (rawHtml.slice(rawHtml.lastIndexOf("<form", at)).match(/^<form[^>]*>/)?.[0] ?? "")
  ok(/action="javascript:/.test(formTag) && !/method="get"/i.test(formTag), "server-rendered form cannot be submitted natively before hydration (no credentials in a URL)")
  await P.go("/login")
  await hydrated("main form")
  ok((await P.ev(`document.querySelector('#login-title').textContent`)) === "Welcome back", "heading 'Welcome back'")
  // STAGE 8 UPDATE (approved): "Create an account" is now a link to /register; the other three stay "Coming soon".
  ok((await P.ev(`[...document.querySelectorAll('main [data-slot=coming-soon]')].filter(t=>t.checkVisibility()).length`)) === 3, "three visible 'Coming soon' tags (forgot password, keep me signed in, one-time code)")
  ok((await P.ev(`[...document.querySelectorAll('main a')].find(a=>a.textContent==='Create an account')?.getAttribute('href')`)) === "/register", "'Create an account' links to /register (Stage 8)")
  const url0 = await P.ev("location.href"); posts.length = 0
  await P.clickAt(`document.querySelector('[data-slot=forgot-password]')`)
  await P.clickAt(`document.querySelector('[data-slot=checkbox]')`)
  await P.clickAt(`[...document.querySelectorAll('main button')].find(b=>b.textContent.includes('one-time'))`)
  ok((await P.ev("location.href")) === url0 && posts.length === 0 && (await P.ev(`document.querySelector('[data-slot=checkbox]').getAttribute('aria-checked')`)) !== "true", "mouse: forgot password, keep me signed in and one-time code do nothing")
  await P.clickAt(`document.querySelector('#login-email')`)
  const order = []
  for (let i = 0; i < 3; i++) { await P.key("Tab", "Tab", 9); order.push(await P.ev(`(()=>{const e=document.activeElement;return e.id||e.textContent.trim().slice(0,20)})()`)) }
  ok(order[0] === "login-password" && order[1] === "Sign in" && !order[2].includes("one-time"), `keyboard: email → password → Sign in, disabled controls skipped (${order.join(" → ")})`)
  ok((await P.ev(`[...document.querySelectorAll('main button[disabled], main [data-slot=checkbox][data-disabled]')].length`)) >= 2, "one-time code button and checkbox are disabled")

  console.log("[sign-in failures]")
  await login("one@example.test", "wrong-password")
  await P.waitFor(`!!document.querySelector('#login-error')`)
  const credMsg = await P.ev(`document.querySelector('#login-error')?.textContent`)
  ok(/don't match an account/.test(credMsg ?? ""), `wrong password → generic message (${credMsg})`)
  for (const email of ["unverified@example.test", "s@example.test", "nobody@example.test"]) {
    await P.go("/login"); await login(email)
    await P.waitFor(`!!document.querySelector('#login-error')`)
    ok((await P.ev(`document.querySelector('#login-error')?.textContent`)) === credMsg && !(await sessionCookie()), `${email}: same generic message, no session`)
  }
  await P.go("/login"); await hydrated("main form"); await P.clickAt(`[...document.querySelectorAll('main button')].find(b=>b.textContent.trim()==='Sign in')`)
  await P.waitFor(`!!document.querySelector('#login-error')`)
  ok(/Enter your email/.test(await P.ev(`document.querySelector('#login-error')?.textContent`)), "empty form → 'Enter your email address and password.'")
  await P.shot("login-error-1440")

  console.log("[guest adds items]")
  await addFromProductPage("2 × 3", 3)
  await addFromProductPage("2 × 6", 1)
  const gc = await guestCookie()
  ok(gc && gc.httpOnly && gc.sameSite === "Lax" && gc.path === "/", `guest cookie: HTTP-only, SameSite=Lax, path / (${gc && [gc.httpOnly, gc.sameSite].join(",")})`)
  ok((await P.ev(`document.cookie.includes('bh_cart')`)) === false, "guest token not readable from JavaScript")
  ok(!(await P.ev(`document.documentElement.outerHTML`)).includes(gc.value) && !(await P.ev(`document.documentElement.outerHTML`)).includes(hash(gc.value)), "page HTML contains neither the guest token nor its hash")
  ok((await consistent("guest")) === 4, "guest cart: 3 + 1 = 4")

  console.log("[sign in with a guest cart, no account cart yet]")
  await P.go("/login?callbackUrl=/shop"); posts.length = 0
  await login("one@example.test")
  ok(await P.waitFor(`location.pathname === '/shop'`), "returns to the callback page (/shop)")
  await sleep(1500)
  ok(!!(await sessionCookie()) && !(await guestCookie()), "session cookie set; guest cookie cleared after the merge")
  ok(posts.length === 2, `two requests: sign-in, then merge (${posts.length} POSTs)`)
  const mergeActionId = posts[1]?.action
  ok((await P.ev(badge)) === "4", `header count right after login = 4 (${await P.ev(badge)})`)
  ok(JSON.stringify(await linesOf("user_1")) === JSON.stringify({ v_low: 1, v_ok: 3 }), `account cart in the database: ${JSON.stringify(await linesOf("user_1"))}`)
  ok((await db.cart.count({ where: { guestTokenHash: hash(gc.value) } })) === 0, "guest cart deleted after the committed merge")
  await consistent("after login")
  ok((await P.ev(`!!document.querySelector('[data-slot=cart-notice]')`)) === false, "no merge notice when nothing was adjusted")

  console.log("[signed-in /login and sign out]")
  await P.go("/login")
  ok((await P.ev(`document.querySelector('[data-slot=signed-in]')?.textContent.includes('Signed in as one@example.test.')`)) === true, "/login shows 'Signed in as …' with Sign out")
  await P.shot("login-signed-in-1440")
  await signOut()
  ok(!(await sessionCookie()), "Sign out ends the session")
  ok((await consistent("after sign out")) === 0, "signed out: header 0, empty cart (the cart stays with the account)")

  console.log("[sign in when items must be adjusted / are unavailable]")
  await addFromProductPage("2 × 6", 3) // available 3; the account already holds 1
  const gc2 = await guestCookie()
  const guestCart2 = await db.cart.findFirst({ where: { guestTokenHash: hash(gc2.value), status: "ACTIVE" } })
  await db.cartItem.create({ data: { cartId: guestCart2.id, variantId: "v_nobal", quantity: 1 } }) // no stock record
  await P.go("/login"); await login("one@example.test")
  ok(await P.waitFor(`location.pathname === '/cart' && location.search === '?merge=updated'`), "sent to /cart?merge=updated")
  await sleep(1500)
  ok((await P.ev(`document.querySelector('[data-slot=cart-notice]')?.textContent`)) === "Some items from your earlier visit were updated to match what's available.", "approved notice shown")
  ok(JSON.stringify(await linesOf("user_1")) === JSON.stringify({ v_low: 3, v_nobal: 1, v_ok: 3 }), `2 × 6 capped at stock 3, unavailable line kept (${JSON.stringify(await linesOf("user_1"))})`)
  ok((await P.ev(`[...document.querySelectorAll('[data-slot=cart-line]')].map(l=>l.dataset.issue).join()`)) === "none,none,unavailable", "unavailable item visible with its 'No longer available' state")
  ok((await P.ev(badge)) === "6" && countFromHeading(await P.ev(heading)) === 6, "header 6 = heading (6): unavailable line not counted")
  await P.shot("cart-after-merge-notice-1440")

  console.log("[logout, guest cart, login as another user]")
  await signOut()
  await addFromProductPage("2 × 3", 1)
  await P.go("/login"); await login("two@example.test")
  await P.waitFor(`location.pathname === '/'`); await sleep(1500)
  ok(JSON.stringify(await linesOf("user_2")) === JSON.stringify({ v_ok: 1 }), `user_2 gets only this browser's new guest line (${JSON.stringify(await linesOf("user_2"))})`)
  ok(JSON.stringify(await linesOf("user_1")) === JSON.stringify({ v_low: 3, v_nobal: 1, v_ok: 3 }), "user_1's cart unchanged")
  ok((await consistent("user_2")) === 1, "user_2 header/heading 1")

  console.log("[recovery: login interrupted — the merge request is lost on the network]")
  await signOut()
  await addFromProductPage("2 × 3", 2)
  ok(!!mergeActionId, "merge action identified from the first login")
  let dropped = 0
  onPaused = (params, send) => {
    const action = params.request.headers["Next-Action"] ?? params.request.headers["next-action"]
    if (params.request.method === "POST" && action === mergeActionId && dropped === 0) {
      dropped++
      send("Fetch.failRequest", { requestId: params.requestId, errorReason: "ConnectionReset" })
    } else send("Fetch.continueRequest", { requestId: params.requestId })
  }
  await P.send("Fetch.enable", { patterns: [{ urlPattern: "*", requestStage: "Request" }] })
  await P.go("/login"); posts.length = 0
  await login("two@example.test")
  await P.waitFor(`location.pathname === '/'`, 20000)
  await sleep(3000)
  await P.send("Fetch.disable"); onPaused = null
  ok(dropped === 1, "the login form's merge request was dropped (simulated network failure)")
  ok(!!(await sessionCookie()), "the sign-in itself still completed")
  const mergeRequests = posts.filter((p) => p.action === mergeActionId).length
  ok(mergeRequests === 2, `header recovery sent one more merge request on the next page (${mergeRequests} merge requests incl. the dropped one)`)
  ok(!(await guestCookie()), "guest cookie cleared by the recovery merge")
  ok(JSON.stringify(await linesOf("user_2")) === JSON.stringify({ v_ok: 3 }), `recovered merge: user_2 cart ${JSON.stringify(await linesOf("user_2"))}`)
  ok((await consistent("after recovery")) === 3, "header/heading 3 after recovery")
  await P.go("/"); posts.length = 0; await sleep(2500)
  ok(posts.length === 0, "no further merge requests once nothing is pending")

  console.log("[two tabs recover at the same time]")
  const token = randomBytes(32).toString("base64url")
  await db.cart.create({ data: { guestTokenHash: hash(token), status: "ACTIVE", expiresAt: new Date(Date.now() + 864e5), items: { create: { variantId: "v_low", quantity: 2 } } } })
  await P.send("Network.setCookie", { name: "bh_cart", value: token, url: base, httpOnly: true, sameSite: "Lax", path: "/" })
  const t2 = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json()
  const Q = await openPage(t2.webSocketDebuggerUrl)
  posts.length = 0
  await Promise.all([P.go("/shop"), Q.go("/")])
  await sleep(3000)
  ok(posts.length === 2, `both tabs asked once (${posts.length} merge requests)`)
  ok(JSON.stringify(await linesOf("user_2")) === JSON.stringify({ v_low: 2, v_ok: 3 }), `merged exactly once: ${JSON.stringify(await linesOf("user_2"))}`)
  ok((await db.cart.count({ where: { guestTokenHash: hash(token) } })) === 0, "guest cart gone")
  Q.ws.close()

  console.log("[failed merge: no request loop]")
  const token3 = randomBytes(32).toString("base64url")
  await db.cart.create({ data: { guestTokenHash: hash(token3), status: "ACTIVE", expiresAt: new Date(Date.now() + 864e5), items: { create: { variantId: "v_ok", quantity: 1 } } } })
  await P.send("Network.setCookie", { name: "bh_cart", value: token3, url: base, httpOnly: true, sameSite: "Lax", path: "/" })
  await db.user.update({ where: { id: "user_2" }, data: { status: "SUSPENDED" } }) // merge refuses: nothing changes
  posts.length = 0
  await P.go("/"); await sleep(2500)
  ok(posts.length === 1, `one attempt (${posts.length})`)
  ok(!!(await guestCookie()) && (await db.cart.count({ where: { guestTokenHash: hash(token3), status: "ACTIVE" } })) === 1, "nothing merged, guest cart and cookie kept")
  posts.length = 0
  for (const p of ["/", "/shop", "/"]) await P.go(p)
  await sleep(1500)
  ok(posts.length === 0, `reloading does not retry within the back-off window (${posts.length} requests)`)
  await db.user.update({ where: { id: "user_2" }, data: { status: "ACTIVE" } })

  console.log("[stock untouched]")
  const balances = await db.inventoryBalance.findMany({ orderBy: { variantId: "asc" }, select: { variantId: true, onHandQuantity: true, reservedQuantity: true } })
  ok(JSON.stringify(balances) === JSON.stringify([
    { variantId: "v_archived", onHandQuantity: 9, reservedQuantity: 0 }, { variantId: "v_inactive", onHandQuantity: 9, reservedQuantity: 0 },
    { variantId: "v_low", onHandQuantity: 5, reservedQuantity: 2 }, { variantId: "v_ok", onHandQuantity: 20, reservedQuantity: 8 },
    { variantId: "v_zero", onHandQuantity: 4, reservedQuantity: 4 },
  ]), "no stock reserved or deducted during the whole run")

  console.log(`\n${passed} passed, ${failed} failed`)
  console.log("console errors/warnings:", logs.length ? "\n  " + [...new Set(logs)].join("\n  ") : "none")
} finally {
  try { proc.kill() } catch {}
  await close()
}
