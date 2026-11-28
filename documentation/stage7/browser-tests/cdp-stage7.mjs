// Stage 7 functional checks (content pages + 404) with real CDP mouse/keyboard input.
// Read-only: the content pages have no data access; nothing is submitted.
// usage: node cdp-stage7.mjs <chrome> <profileDir> <baseUrl> [dev|production]
import { spawn } from "node:child_process"

const [chrome, profile, base, mode = "dev"] = process.argv.slice(2)
const port = 9381
const proc = spawn(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--user-data-dir=${profile}-s7-${Date.now()}`, `--remote-debugging-port=${port}`, "--window-size=1440,1000", "about:blank"], { stdio: "ignore" })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let passed = 0, failed = 0
const ok = (cond, label) => { cond ? passed++ : failed++; console.log(`  ${cond ? "PASS" : "FAIL"}  ${label}`) }
const logs = [], posts = []
let ws, id = 0
const pending = new Map()

try {
  let t; for (let i = 0; i < 40; i++) { try { t = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); break } catch { await sleep(250) } }
  ws = new WebSocket(t.find((x) => x.type === "page").webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener("open", r))
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data)
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) }
    if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) logs.push(`${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(" ")}`.slice(0, 200))
    if (m.method === "Runtime.exceptionThrown") logs.push("exception: " + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).slice(0, 200))
    if (m.method === "Network.requestWillBeSent" && m.params.request.method !== "GET") posts.push(`${m.params.request.method} ${m.params.request.url}`)
  })
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
  const ev = async (expr) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result.result?.value
  await send("Runtime.enable"); await send("Page.enable"); await send("Network.enable")
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false })
  await send("Emulation.setFocusEmulationEnabled", { enabled: true })
  const settle = async () => { for (let i = 0; i < 80 && (await ev("document.readyState")) !== "complete"; i++) await sleep(250); await ev("document.fonts.ready.then(()=>1)"); await sleep(1200) }
  const go = async (p) => { await send("Page.navigate", { url: base + p }); await settle() }
  const hydrated = async () => { for (let i = 0; i < 60; i++) { if (await ev(`!!document.querySelector('header a[href="/cart"]') && Object.keys(document.querySelector('header a[href="/cart"]')).some(k=>k.startsWith('__react'))`)) return; await sleep(250) } }
  const clickAt = async (expr) => {
    await ev(`${expr}.scrollIntoView({block:'center'})`); await sleep(150)
    const r = await ev(`(()=>{const b=${expr}.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()`)
    for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: r.x, y: r.y, button: "left", clickCount: 1 })
    await sleep(500)
  }
  const key = async (k, code, vk, text) => { await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, ...(text ? { text, unmodifiedText: text } : {}) }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }) }
  const type = async (text) => { for (const ch of text) await send("Input.dispatchKeyEvent", { type: "char", text: ch, key: ch, unmodifiedText: ch }) }
  const status = async (p) => (await fetch(base + p, { redirect: "manual" })).status
  const activeNav = `[...document.querySelectorAll('nav[aria-label=Primary] a')].filter(a=>a.getAttribute('aria-current')==='page').map(a=>a.textContent).join()`
  const badge = `document.querySelector('[data-slot=cart-count]')?.textContent`
  /** Tabs through the page; returns focused elements inside the given selector (should be none). */
  const tabInto = async (selector, presses = 90) => {
    await ev("document.activeElement?.blur(); window.scrollTo(0,0)")
    const hits = new Set()
    for (let i = 0; i < presses; i++) {
      await key("Tab", "Tab", 9)
      const hit = await ev(`(()=>{const e=document.activeElement;return e && e.closest(${JSON.stringify(selector)}) ? (e.id||e.tagName+':'+e.textContent.trim().slice(0,30)) : ''})()`)
      if (hit) hits.add(hit)
    }
    return [...hits]
  }
  const common = async (label, h1, nav, placeholders) => {
    ok((await ev(`document.querySelector('main h1')?.textContent.replace(/\\s+/g,' ').trim()`))?.startsWith(h1), `${label}: h1 starts "${h1}"`)
    ok((await ev(activeNav)) === nav, `${label}: header highlights "${nav || "nothing"}" (${await ev(activeNav)})`)
    ok((await ev(`document.querySelectorAll('header').length+'|'+document.querySelectorAll('footer').length`)) === "1|1", `${label}: one header and one Footer B`)
    ok((await ev(`[...document.images].filter(i=>i.complete&&i.naturalWidth===0).length`)) === 0, `${label}: no broken images`)
    ok((await ev(`[...document.querySelectorAll('main img')].every(i=>i.hasAttribute('alt'))`)) === true, `${label}: every image has an alt attribute`)
    const ph = await ev(`[...document.querySelectorAll('main [data-slot=image-placeholder]')].filter(p=>p.getAttribute('role')==='img'&&p.getAttribute('aria-label')?.startsWith('Photo coming soon')).length+'/'+document.querySelectorAll('main [data-slot=image-placeholder]').length`)
    ok(ph === `${placeholders}/${placeholders}`, `${label}: ${placeholders} labelled photo placeholders (${ph})`)
  }

  console.log("[routes]")
  for (const [p, code] of [["/process", 200], ["/story", 200], ["/help", 200], ["/contact", 200], ["/gifting", 200], ["/this-page-does-not-exist", 404], ["/shop", 200]]) {
    ok((await status(p)) === code, `${p} → ${code}`)
  }

  console.log("[/process]")
  await go("/process"); await hydrated(); posts.length = 0
  await common("process", "From the Western Ghats", "Our Process", 3)
  ok((await ev(`document.querySelectorAll('ol[aria-label="How a Beehills candle is made"] > li').length`)) === 6, "six steps")
  ok((await ev(`[...document.querySelectorAll('main a')].map(a=>a.getAttribute('href')).filter(h=>h==='/shop'||h==='/story').join()`)) === "/shop,/story", "closing CTAs → /shop and /story")
  await clickAt(`[...document.querySelectorAll('main a')].find(a=>a.textContent.trim()==='Read our story')`)
  ok(await (async () => { for (let i = 0; i < 20; i++) { if ((await ev("location.pathname")) === "/story") return true; await sleep(250) } return false })(), "clicking 'Read our story' opens /story")

  console.log("[/story]")
  await go("/story"); await hydrated(); posts.length = 0
  await common("story", "Our home, our heritage,", "Story", 3)
  ok((await ev(`!!document.getElementById('western-ghats')`)) === true, "footer target #western-ghats exists")
  ok((await ev(`document.querySelector('main').textContent.includes('Western Ghats ridges')`)) === false, "mismatched hero caption not rendered (D7)")
  ok((await ev(`document.querySelector('main').textContent.includes('[Founder name]')`)) === true, "founder placeholder visible (D9)")
  const notify = `[...document.querySelectorAll('main button')].find(b=>b.textContent.includes('Notify me'))`
  ok((await ev(`${notify}.disabled && ${notify}.textContent.includes('Coming soon')`)) === true, "'Notify me when they launch' disabled with visible 'Coming soon'")
  await clickAt(notify)
  ok(posts.length === 0 && (await ev("location.pathname")) === "/story", "clicking 'Notify me' does nothing (no request, no navigation)")

  console.log("[/help]")
  await go("/help"); await hydrated(); posts.length = 0
  await common("help", "How can we help?", "", 0)
  const activeTab = `[...document.querySelectorAll('nav[aria-label="Help topics"] a')].filter(a=>a.getAttribute('aria-current')).map(a=>a.textContent).join()`
  ok((await ev(activeTab)) === "FAQ", "FAQ tab active by default (D4)")
  for (const [tab, target] of [["Sizes", "sizes"], ["Burn & care", "burn-care"], ["Shipping & returns", "shipping"], ["Policies", "policies"], ["FAQ", "faq"]]) {
    await clickAt(`[...document.querySelectorAll('nav[aria-label="Help topics"] a')].find(a=>a.textContent==='${tab}')`)
    await sleep(500)
    const top = await ev(`Math.round(document.getElementById('${target}').getBoundingClientRect().top)`)
    ok((await ev("location.hash")) === `#${target}` && (await ev(activeTab)) === tab && top >= -2 && top <= 120, `tab '${tab}' → #${target}, highlighted, section in view (top ${top}px)`)
  }
  await send("Page.navigateToHistoryEntry", { entryId: (await send("Page.getNavigationHistory")).result.entries.at(-2).id }); await sleep(800)
  ok((await ev("location.hash")) === "#policies" && (await ev(activeTab)) === "Policies", `browser Back → #policies, tab follows (${await ev("location.hash")}, ${await ev(activeTab)})`)
  await go("/help#shipping"); await hydrated(); await sleep(500)
  ok((await ev(activeTab)) === "Shipping & returns" && Math.abs(await ev(`Math.round(document.getElementById('shipping').getBoundingClientRect().top)`)) < 60, "direct link /help#shipping highlights its tab and scrolls to it")
  await go("/help"); await hydrated()
  const triggers = `[...document.querySelectorAll('#faq [data-slot=accordion-trigger]')]`
  ok((await ev(`${triggers}.length`)) === 8 && (await ev(`${triggers}[0].getAttribute('aria-expanded')`)) === "true", "8 FAQ questions, the first open")
  await clickAt(`${triggers}[1]`)
  ok((await ev(`${triggers}[1].getAttribute('aria-expanded')`)) === "true" && (await ev(`document.querySelector('#faq').textContent.includes('only from the Western Ghats')`)) === true, "mouse: opening Q2 shows the PDF-sourced answer")
  await ev(`${triggers}[6].focus()`); await key("Enter", "Enter", 13, "\r"); await sleep(400)
  ok((await ev(`${triggers}[6].getAttribute('aria-expanded')`)) === "true" && (await ev(`document.querySelector('#faq').textContent.includes('[To be confirmed by BeeHills.]')`)) === true, "keyboard: Enter opens Q7 → '[To be confirmed by BeeHills.]' (D2)")
  await key(" ", "Space", 32, " "); await sleep(400)
  ok((await ev(`${triggers}[6].getAttribute('aria-expanded')`)) === "false", "keyboard: Space closes it again")
  ok((await ev(`document.querySelector('main').textContent.includes('Burn times to be confirmed')`)) === false, "design note 'Burn times to be confirmed…' hidden (D6)")
  ok((await ev(`document.getElementById('help-search').disabled && document.querySelector('[role=search] button').disabled && document.getElementById('help-search').placeholder.includes('Coming soon')`)) === true, "search field and button disabled, 'Coming soon' visible")
  ok((await ev(`[...document.querySelectorAll('#policies li')].every(li=>li.hasAttribute('data-disabled')&&li.textContent.includes('Coming soon')&&!li.querySelector('a,button'))`)) === true, "policy cards disabled with 'Coming soon' (no links)")
  ok((await tabInto("[role=search], #policies")).length === 0, "keyboard: Tab never reaches the search controls or policy cards")
  ok((await ev(`document.querySelector('section[aria-label="Still have a question?"] a').getAttribute('href')`)) === "/contact", "'Contact us' → /contact (D10)")
  ok(["faq", "burn-care", "shipping"].every(Boolean) && (await ev(`['faq','burn-care','shipping'].every(id=>document.getElementById(id))`)) === true, "footer targets #faq, #burn-care, #shipping exist")
  ok(posts.length === 0, `no requests sent from /help (${posts.length})`)

  console.log("[/contact]")
  await go("/contact"); await hydrated(); posts.length = 0
  await common("contact", "We’d love to", "", 0)
  ok((await ev(`document.querySelectorAll('main form').length`)) === 0 && (await ev(`!!document.querySelector('main [role=form][data-disabled]')`)) === true, "no <form> element: the designed form cannot submit (D5)")
  ok((await ev(`[...document.querySelectorAll('[role=form] input, [role=form] textarea, [role=form] button')].every(e=>e.disabled)`)) === true, "every field, the topic select and Send are disabled")
  ok((await ev(`document.querySelector('[role=form] > span > button').textContent.includes('Coming soon')`)) === true, "Send message shows 'Coming soon'")
  await clickAt(`document.getElementById('contact-name')`); await type("hello")
  await clickAt(`document.querySelector('[role=form] > span > button')`)
  ok((await ev(`document.getElementById('contact-name').value`)) === "" && posts.length === 0 && (await ev("location.pathname")) === "/contact", "mouse + typing: nothing entered, nothing sent")
  ok((await tabInto("[role=form]")).length === 0, "keyboard: Tab never reaches the form controls")
  await key("Enter", "Enter", 13, "\r"); await sleep(400)
  ok(posts.length === 0, "Enter sends nothing")
  ok((await ev(`document.querySelector('main').textContent.includes('Map embed goes here')`)) === false, "'Map embed goes here' hidden (D6)")
  ok((await ev(`['[+91 NUMBER]','[hello@beehills.in]','[Business address]','[City], [State] [PIN], India'].every(t=>document.querySelector('main').textContent.includes(t))`)) === true, "business placeholders visible (D9)")
  ok((await ev(`(()=>{const w=document.querySelector('section[aria-labelledby=workshop-title]').textContent;return w.includes('[Opening hours]')&&!/10am|6pm|Mon–Sat/.test(w)})()`)) === true, "workshop shows '[Opening hours]', no unconfirmed hours (correction)")
  ok((await ev(`[...document.querySelectorAll('main a')].map(a=>a.getAttribute('href')).filter(h=>h==='/gifting#corporate'||h==='/help').join()`)) === "/gifting#corporate,/help", "contextual links: Bulk & corporate → /gifting#corporate, Visit help & FAQ → /help")

  console.log("[/gifting]")
  await go("/gifting"); await hydrated(); posts.length = 0
  await common("gifting", "Gifts that carry", "Gifting", 5)
  const before = await ev(badge)
  const cartButtons = `[...document.querySelectorAll('#gift-sets button')]`
  ok((await ev(`${cartButtons}.length`)) === 6 && (await ev(`${cartButtons}.every(b=>b.disabled)`)) === true, "3 × Add to cart and 3 × Add a note, all disabled (D8)")
  ok((await ev(`${cartButtons}.filter(b=>b.textContent.includes('Add to cart')).every(b=>b.textContent.includes('Coming soon'))`)) === true && (await ev(`${cartButtons}.filter(b=>b.textContent.includes('Add a note')).every(b=>b.textContent.includes('Coming soon')&&b.querySelector('[data-slot=coming-soon]').getBoundingClientRect().width>0&&/coming soon/.test(b.getAttribute('aria-label'))&&/coming soon/.test(b.parentElement.title))`)) === true, "Add to cart and Add a note both show a visible 'Coming soon' (+ aria-label + tooltip)")
  ok((await ev(`${cartButtons}.filter(b=>b.textContent.includes('Add a note')).every(b=>{const r=b.getBoundingClientRect(),t=b.querySelector('[data-slot=coming-soon]').getBoundingClientRect();return Math.round(r.width)===121&&Math.round(r.height)===50&&t.left>=r.left&&t.right<=r.right&&t.top>=r.top&&t.bottom<=r.bottom})`)) === true, "Add a note keeps its designed 121×50 size; the tag fits inside it")
  for (let i = 0; i < 6; i++) await clickAt(`${cartButtons}[${i}]`)
  ok(posts.length === 0 && (await ev(badge)) === before, `clicking gift-set buttons adds nothing (no request, cart badge stays ${before})`)
  ok((await ev(`document.querySelectorAll('main [data-slot=image-placeholder]').length`)) === 5, "five photo placeholders (D3)")
  ok((await ev(`document.querySelector('main').textContent.includes('Set contents and prices to confirm')`)) === false, "design note on set contents hidden (D6)")
  ok((await ev(`(document.querySelector('main').textContent.match(/\\[₹ PRICE\\]/g)||[]).length`)) === 3, "[₹ PRICE] on all three sets")
  await clickAt(`[...document.querySelectorAll('main a')].find(a=>a.textContent.includes('Shop gift sets'))`); await sleep(500)
  ok((await ev("location.hash")) === "#gift-sets" && Math.abs(await ev(`Math.round(document.getElementById('gift-sets').getBoundingClientRect().top)`)) < 60, "'Shop gift sets' → #gift-sets")
  await clickAt(`[...document.querySelectorAll('main a')].find(a=>a.textContent.includes('Corporate & bulk orders'))`); await sleep(500)
  ok((await ev("location.hash")) === "#corporate", "'Corporate & bulk orders' → #corporate")
  ok((await ev(`[...document.querySelectorAll('#corporate [role=form] input, #corporate [role=form] textarea, #corporate [role=form] button')].every(e=>e.disabled)`)) === true && (await ev(`document.querySelector('#corporate [role=form] > span > button').textContent.includes('Coming soon')`)) === true, "corporate enquiry: all controls disabled, 'Send enquiry' shows 'Coming soon'")
  ok((await tabInto("#gift-sets ul, [role=form]")).length === 0, "keyboard: Tab never reaches gift-set buttons or the enquiry form")
  ok(posts.length === 0, `no requests sent from /gifting (${posts.length})`)
  await go("/"); await hydrated()
  await clickAt(`[...document.querySelectorAll('footer a')].find(a=>a.textContent==='Corporate gifting')`); await sleep(1200)
  ok((await ev("location.pathname+location.hash")) === "/gifting#corporate", "footer 'Corporate gifting' → /gifting#corporate")

  console.log("[404]")
  await go("/this-page-does-not-exist"); await hydrated()
  await common("404", "404 — This path got lost", "", 0)
  ok((await ev(`[...document.querySelectorAll('main a')].map(a=>a.getAttribute('href')).join()`)) === "/,/shop,/help", "buttons → /, /shop, /help")
  ok((await ev(`!!document.querySelector('meta[name=robots][content*=noindex]')`)) === true, "noindex")
  await go("/shop/no-such-product-xyz")
  ok((await ev(`document.querySelector('#not-found-title')?.textContent.includes('This path got lost')`)) === true && (await ev(`document.querySelectorAll('header').length+'|'+document.querySelectorAll('footer').length`)) === "1|1", "unknown product → custom 404 with one header and one footer")
  await clickAt(`[...document.querySelectorAll('main a')].find(a=>a.textContent.trim()==='Get help')`); await sleep(1000)
  ok((await ev("location.pathname")) === "/help", "404 'Get help' → /help")
  if (mode === "production") {
    ok((await status("/dev/product-preview")) === 404, "production: dev-only product preview stays 404")
  } else {
    await go("/dev/product-preview")
    ok((await ev(`document.querySelector('main h1')?.textContent`))?.length > 0 && !(await ev(`!!document.querySelector('#not-found-title')`)), "product detail route still renders (dev product preview)")
  }

  console.log(`\n${passed} passed, ${failed} failed`)
  console.log("console errors/warnings:", logs.length ? "\n  " + [...new Set(logs)].join("\n  ") : "none")
} finally { try { ws?.close() } catch {} proc.kill() }
