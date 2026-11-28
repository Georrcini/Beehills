// Cart page interaction checks (real CDP mouse/keyboard input) on the development
// design preview and the real /cart route.
import { spawn } from "node:child_process"
import { writeFileSync } from "node:fs"
const [chrome, profile, base, outDir] = process.argv.slice(2)
const proc = spawn(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--user-data-dir=${profile}-cart-${Date.now()}`, "--remote-debugging-port=9343", "--window-size=1440,1000", "about:blank"], { stdio: "ignore" })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let ws, id = 0; const pending = new Map(); const logs = []; const posts = []
let passed = 0, failed = 0
const ok = (cond, label) => { cond ? passed++ : failed++; console.log(`  ${cond ? "PASS" : "FAIL"}  ${label}`) }
try {
  let t; for (let i = 0; i < 40; i++) { try { t = await (await fetch("http://127.0.0.1:9343/json")).json(); break } catch { await sleep(250) } }
  ws = new WebSocket(t.find((x) => x.type === "page").webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener("open", r))
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data)
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) }
    if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) logs.push(`${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(" ")}`.slice(0, 200))
    if (m.method === "Runtime.exceptionThrown") logs.push("exception: " + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).slice(0, 200))
    if (m.method === "Network.requestWillBeSent" && m.params.request.method === "POST") posts.push(m.params.request.url)
  })
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
  const ev = async (expr) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result.result?.value
  const shot = async (name, clip) => { const r = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 }, captureBeyondViewport: true } : {}) }); writeFileSync(`${outDir}/${name}.png`, Buffer.from(r.result.data, "base64")) }
  const go = async (path) => { await send("Page.navigate", { url: base + path }); for (let i = 0; i < 80 && (await ev("document.readyState")) !== "complete"; i++) await sleep(250); await ev("document.fonts.ready.then(()=>1)"); await sleep(1500) }
  const clickAt = async (expr) => {
    await ev(`${expr}.scrollIntoView({block:'center'})`); await sleep(150)
    const r = await ev(`(()=>{const b=${expr}.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()`)
    for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: r.x, y: r.y, button: "left", clickCount: 1 })
    await sleep(250)
  }
  const key = async (k, code, vk, modifiers = 0) => { for (const type of ["rawKeyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: k, code, windowsVirtualKeyCode: vk, modifiers }) }
  const typeInto = async (inputExpr, text) => {
    await clickAt(inputExpr); await key("a", "KeyA", 65, 2); await key("Backspace", "Backspace", 8)
    for (const ch of text) await send("Input.dispatchKeyEvent", { type: "char", text: ch, key: ch, unmodifiedText: ch })
    await key("Tab", "Tab", 9); await sleep(400)
  }
  await send("Runtime.enable"); await send("Page.enable"); await send("Network.enable")
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false })
  await send("Emulation.setFocusEmulationEnabled", { enabled: true })

  const lines = `[...document.querySelectorAll('[data-slot=cart-line]')]`
  const lineEl = (i) => `${lines}[${i}]`
  const input = (i) => `${lineEl(i)}.querySelector('[data-slot=quantity-stepper] input')`
  const inc = (i) => `${lineEl(i)}.querySelector('[aria-label="Increase quantity"]')`
  const dec = (i) => `${lineEl(i)}.querySelector('[aria-label="Decrease quantity"]')`
  const status = (i) => `${lineEl(i)}.querySelector('[role=status]').textContent`
  const aside = `document.querySelector('aside[aria-labelledby=order-summary-title]')`

  console.log("[design scenario]")
  await go("/dev/cart-preview")
  ok((await ev(`document.querySelector('main h1').textContent`)) === "Your cart (3)", "title 'Your cart (3)'")
  ok((await ev(`${lines}.map(l=>l.querySelector('h2').textContent).join('|')`)) === "Pillar Candle · 2 × 3 in|Pillar Candle · 2 × 6 in|The Gift Tube · Pillar 2.5 × 3", "lines show product name + selected size only (no invented descriptions)")
  ok((await ev(`${lines}.every(l=>l.querySelector('a[href^="/shop/"]'))`)) === true, "line names link to their product pages")
  ok((await ev(`${aside}.querySelector('dt').textContent`)) === "Subtotal (3 items)", "summary 'Subtotal (3 items)'")
  ok((await ev(`${aside}.textContent.includes('[₹ PRICE]') && ${aside}.textContent.includes('[₹ TOTAL]') && ${aside}.textContent.includes('Calculated at checkout')`)) === true, "price placeholders kept ([₹ PRICE] / [₹ TOTAL]); shipping 'Calculated at checkout'")
  ok((await ev(`!document.body.innerText.includes('gift note')`)) === true, "gift-note card omitted")
  // Line 1: stock 12 → capped at 10
  for (let i = 0; i < 12; i++) { await clickAt(inc(0)); }
  ok((await ev(`${input(0)}.value`)) === "10" && (await ev(`${inc(0)}.disabled`)) === true, `line 1 (stock 12): + stops at 10, + disabled (value ${await ev(`${input(0)}.value`)})`)
  ok(/Design preview — the quantity is not saved/.test(await ev(status(0))), "preview: quantity change shows the preview notice")
  for (let i = 0; i < 12; i++) { await clickAt(dec(0)); }
  ok((await ev(`${input(0)}.value`)) === "1" && (await ev(`${dec(0)}.disabled`)) === true, "line 1: − stops at 1, − disabled")
  // Line 2: stock 3
  for (let i = 0; i < 5; i++) { await clickAt(inc(1)); }
  ok((await ev(`${input(1)}.value`)) === "3" && (await ev(`${inc(1)}.disabled`)) === true, `line 2 (stock 3): + stops at 3 (value ${await ev(`${input(1)}.value`)})`)
  await shot("interaction-line-stock-cap", { x: 0, y: 280, width: 960, height: 400 })
  // Typing (real keyboard), then Tab
  await typeInto(input(0), "50"); ok((await ev(`${input(0)}.value`)) === "10", "typing 50 → 10")
  await typeInto(input(0), "0"); ok((await ev(`${input(0)}.value`)) === "1", "typing 0 → 1")
  await typeInto(input(1), "9"); ok((await ev(`${input(1)}.value`)) === "3", "typing 9 on a stock-3 line → 3")
  // Remove in preview
  await clickAt(`${lineEl(2)}.querySelector('button[aria-label^="Remove"]')`)
  ok(/Design preview — nothing was removed/.test(await ev(status(2))) && (await ev(`${lines}.length`)) === 3, "preview: Remove shows the preview notice and sends nothing")
  ok(posts.length === 0, `no server requests sent from the preview (POSTs: ${posts.length})`)
  // Coupon + checkout
  const coupon = await ev(`(()=>{const i=${aside}.querySelector('input');const b=${aside}.querySelectorAll('button');return [i.disabled, i.placeholder, document.querySelector('label[for=discount-code]').textContent, b[0].disabled, b[0].getAttribute('aria-label'), b[1].disabled, b[1].getAttribute('aria-label')].join('|')})()`)
  ok(coupon === "true|Discount code · Coming soon|Discount code (coming soon)|true|Apply (coming soon)|true|Checkout securely (coming soon)", `coupon field, Apply and Checkout disabled + 'coming soon' (${coupon})`)
  const checkoutBtn = `[...${aside}.querySelectorAll('button')].find(b=>b.textContent.includes('Checkout'))`
  const applyBtn = `[...${aside}.querySelectorAll('button')].find(b=>b.textContent.trim()==='Apply')`
  ok((await ev(`${checkoutBtn}.textContent`)) === "Checkout securelyComing soon" && (await ev(`${checkoutBtn}.querySelector('[data-slot=coming-soon]').getBoundingClientRect().width`)) > 0, "checkout shows a visible 'Coming soon' tag (arrow removed)")
  const looks = await ev(`(()=>{const c=getComputedStyle(${checkoutBtn}),a=getComputedStyle(${applyBtn});return [c.backgroundColor,c.cursor,a.borderTopColor,a.color,a.cursor].join('|')})()`)
  ok(/^(rgba\(255, 196, 61, 0\.45\)|color\(srgb 1 0\.768627 0\.239216 \/ 0\.45\)|oklab.*\/ 0\.45\))\|not-allowed\|rgb\(205, 191, 159\)\|rgb\(138, 143, 128\)\|not-allowed$/.test(looks), `checkout muted honey, Apply muted hairline/grey, not-allowed cursor (${looks})`)
  // Mouse: click checkout, Apply and the coupon field → nothing happens.
  const urlBefore = await ev("location.href"); posts.length = 0
  await clickAt(checkoutBtn); await clickAt(applyBtn); await clickAt(`${aside}.querySelector('input')`)
  for (const ch of "SAVE10") await send("Input.dispatchKeyEvent", { type: "char", text: ch, key: ch, unmodifiedText: ch })
  await sleep(600)
  ok((await ev("location.href")) === urlBefore && posts.length === 0 && (await ev(`${aside}.querySelector('input').value`)) === "", "mouse: clicking Checkout / Apply / the coupon field does nothing (no navigation, no request, no text entered)")
  // Keyboard: Tab through the whole page — focus never reaches the coupon field, Apply or Checkout.
  await ev("document.activeElement?.blur(); window.scrollTo(0,0)")
  const reached = new Set()
  for (let i = 0; i < 60; i++) {
    await key("Tab", "Tab", 9)
    reached.add(await ev(`(()=>{const e=document.activeElement;if(!e||!${aside}.contains(e))return 'outside';return e.tagName+':'+(e.textContent.trim()||e.placeholder)})()`))
  }
  ok([...reached].every((r) => r === "outside"), `keyboard: Tab never focuses the coupon field, Apply or Checkout (${[...reached].join(', ')})`)
  // Try to focus each disabled control directly, then press Enter and Space.
  for (const target of [checkoutBtn, applyBtn, `${aside}.querySelector('input')`]) {
    await ev(`document.activeElement?.blur(); ${target}.focus()`)
    const focused = await ev(`document.activeElement === ${target}`)
    await key("Enter", "Enter", 13); await key(" ", "Space", 32); await sleep(400)
    ok(!focused && (await ev("location.href")) === urlBefore && posts.length === 0, `keyboard: ${await ev(`${target}.textContent.trim()||'coupon field'`)} cannot take focus; Enter / Space send nothing`)
  }
  ok((await ev(`[...document.querySelectorAll('main a')].find(a=>a.textContent.includes('Continue shopping')).getAttribute('href')`)) === "/shop", "'← Continue shopping' links to /shop")
  // Suggestions
  ok((await ev(`document.querySelector('#related-title').textContent`)) === "Complete the glow", "'Complete the glow' section")
  ok((await ev(`(()=>{const s=document.querySelector('#related-title').parentElement;return s.querySelectorAll('article').length+'|'+s.querySelectorAll('button').length})()`)) === "4|0", "4 compact cards, no quick-add buttons")
  ok((await ev(`document.querySelectorAll('main img:not([alt]), main img[alt=""]').length`)) === 0, "every image has alt text")
  ok((await ev(`[...document.images].filter(i=>i.complete&&i.naturalWidth===0).length`)) === 0, "no broken images")
  // Header badge
  const badge = await ev(`(()=>{const a=document.querySelector('header a[href="/cart"]');return a.querySelector('[data-slot=cart-count]').textContent+'|'+a.textContent})()`)
  ok(badge === "3|Cart3, 3 items", `header badge = heading count = 3 available units, with screen-reader text (${badge})`)

  console.log("[stock-issues scenario]")
  await go("/dev/cart-preview?scenario=stock-issues")
  ok((await ev(`${lines}.map(l=>l.dataset.issue).join()`)) === "none,limited,unavailable,unavailable,out_of_stock", "line states: ok, limited, inactive size, no inventory record, available 0")
  ok((await ev(`document.querySelector('main h1').textContent`)) === "Your cart (5)", "count = available units only: 2 + 3 (limited line counts 3 of 5) = 5")
  ok((await ev(`${aside}.querySelector('dt').textContent`)) === "Subtotal (5 items)", "subtotal counts the same 5 units")
  ok((await ev(`document.querySelector('[data-slot=cart-count]').textContent`)) === "5", "header badge = 5 (heading and subtotal also 5; unavailable lines not counted)")
  ok((await ev(`${lines}.map(l=>l.querySelector('p.text-destructive')?.textContent??'').join('|')`)) === "|Only 3 available|No longer available|No longer available|Currently out of stock", "messages: 'Only 3 available', 'No longer available', 'Currently out of stock'")
  ok((await ev(`[2,3,4].every(i=>${lines}[i].querySelector('[data-slot=quantity-stepper] input').disabled)`)) === true, "unavailable / out-of-stock lines: stepper disabled")
  ok((await ev(`[2,3,4].every(i=>!${lines}[i].querySelector('button[aria-label^="Remove"]').disabled)`)) === true, "unavailable / out-of-stock lines: Remove still enabled")
  ok((await ev(`[2,3,4].every(i=>!${lines}[i].innerText.includes('[₹ PRICE]'))`)) === true, "unavailable lines show no price")
  ok((await ev(`${input(1)}.value`)) === "5" && (await ev(`${inc(1)}.disabled`)) === true, "limited line keeps its stored 5 (no write on view), + disabled")
  await clickAt(dec(1))
  ok((await ev(`${input(1)}.value`)) === "3", `limited line: − brings it straight to the available 3 (value ${await ev(`${input(1)}.value`)})`)
  await shot("interaction-stock-issues", { x: 0, y: 280, width: 1440, height: 760 })

  console.log("[empty scenario]")
  await go("/dev/cart-preview?scenario=empty")
  ok((await ev(`document.querySelector('main h1').textContent`)) === "Your cart", "title 'Your cart' without a count")
  ok((await ev(`!!document.querySelector('[data-slot=cart-empty]') && !document.querySelector('aside[aria-labelledby=order-summary-title]')`)) === true, "empty card shown, order summary hidden")
  ok((await ev(`document.querySelector('[data-slot=cart-empty] a').getAttribute('href')+'|'+document.querySelector('[data-slot=cart-empty] a').textContent`)) === "/shop|Continue shopping", "'Continue shopping' button → /shop")
  ok((await ev(`![...document.querySelectorAll('main a')].some(a=>a.textContent.includes('← Continue shopping'))`)) === true, "title-row link hidden when empty (the button replaces it)")
  ok((await ev(`!!document.querySelector('#related-title')`)) === true, "'Complete the glow' still shown when products exist")
  ok((await ev(`document.querySelector('[data-slot=cart-count]').textContent`)) === "0", "header badge = 0 for the empty scenario")
  // Leaving the preview by client-side navigation restores the real count.
  await go("/dev/cart-preview")
  ok((await ev(`document.querySelector('[data-slot=cart-count]').textContent`)) === "3", "back on the design scenario: badge 3")
  await clickAt(`document.querySelector('header a[href="/cart"]')`); await sleep(2500)
  ok((await ev("location.pathname")) === "/cart" && (await ev(`document.querySelector('[data-slot=cart-count]').textContent`)) === "0", "client-side navigation to the real /cart: preview count released, badge back to the real 0")

  console.log("[real /cart route — no cookie, no session]")
  posts.length = 0
  await go("/cart")
  ok((await ev(`!!document.querySelector('[data-slot=cart-empty]')`)) === true, "visitor with no cart sees the empty state")
  ok((await ev(`document.querySelector('[data-slot=cart-count]').textContent`)) === "0" && (await ev(`document.querySelector('main h1').textContent`)) === "Your cart", "header badge 0 and heading without a count — consistent (guest with no cart)")
  ok((await ev(`!document.querySelector('#related-title')`)) === true, "no suggestions (no ACTIVE products in the database) — section hidden")
  const cookies = (await send("Network.getCookies", { urls: [base] })).result.cookies.map((c) => c.name)
  ok(!cookies.includes("bh_cart"), `viewing the cart does not create a guest cookie (cookies: ${cookies.join(",") || "none"})`)
  ok(posts.length === 0, "viewing the cart sends no server actions")

  console.log(`\n${passed} passed, ${failed} failed`)
  console.log("console errors/warnings:", logs.length ? "\n  " + logs.join("\n  ") : "none")
} finally { try { ws?.close() } catch {} proc.kill() }
