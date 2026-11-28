// Stage 4 add-to-cart tests (moved from the Stage 4 scratch harness; the 13
// tests and their assertions are unchanged). Run: node tests/cart/cart-core.test.mts
// Isolated tests for lib/cart/cart-core.ts against an in-memory database that
// mirrors the approved schema's rules. No real database is touched.
import assert from "node:assert/strict"

import { DAY, FakeDb, guest, importProject, now, seed, summary, test, user } from "./harness.mjs"

const { addItemToCart } = await importProject("lib/cart/cart-core.ts")
const { addToCartSchema } = await importProject("schemas/cart.schema.ts")
const { cartConfig } = await importProject("lib/cart/config.ts")

type CartRow = { userId: string | null; status: string }

const base = { maxLineQuantity: cartConfig.maxLineQuantity, guestCartDays: cartConfig.guestCartDays }

console.log(`[cart-core] config: maxLineQuantity=${cartConfig.maxLineQuantity}, guestCartDays=${cartConfig.guestCartDays}, cookie=${cartConfig.guestCookieName}`)

// ----------------------------------------------------------------- tests ---
await test("guest: first add creates one ACTIVE guest cart with a 30-day expiry", async () => {
  const db = new FakeDb(seed())
  const r = await addItemToCart(db, { ...base, owner: guest, variantId: "v_ok", quantity: 2, now })
  assert.equal(r.ok, true); assert.equal(r.lineQuantity, 2)
  assert.equal(db.state.carts.length, 1)
  const cart = db.state.carts[0]
  assert.equal(cart.guestTokenHash, "hash-guest-A"); assert.equal(cart.userId, null); assert.equal(cart.status, "ACTIVE")
  assert.equal(cart.expiresAt!.getTime(), now.getTime() + 30 * DAY)
})

await test("same variant again: increments the single existing line (no duplicate line)", async () => {
  const db = new FakeDb(seed())
  await addItemToCart(db, { ...base, owner: guest, variantId: "v_ok", quantity: 2, now })
  const r = await addItemToCart(db, { ...base, owner: guest, variantId: "v_ok", quantity: 3, now })
  assert.equal(r.lineQuantity, 5); assert.equal(db.state.items.length, 1); assert.equal(db.state.carts.length, 1)
})

await test("line limit 10: 5 in cart + 6 more is rejected, nothing changes (rolled back)", async () => {
  const db = new FakeDb(seed())
  await addItemToCart(db, { ...base, owner: guest, variantId: "v_ok", quantity: 5, now })
  const before = JSON.stringify(db.state)
  const r = await addItemToCart(db, { ...base, owner: guest, variantId: "v_ok", quantity: 6, now })
  assert.deepEqual(r, { ok: false, code: "limit", remaining: 5, limit: 10 })
  assert.equal(JSON.stringify(db.state), before)
  const ok = await addItemToCart(db, { ...base, owner: guest, variantId: "v_ok", quantity: 5, now })
  assert.equal(ok.lineQuantity, 10)
  const full = await addItemToCart(db, { ...base, owner: guest, variantId: "v_ok", quantity: 1, now })
  assert.deepEqual(full, { ok: false, code: "limit", remaining: 0, limit: 10 })
})

await test("insufficient stock: available 3 caps the line at 3", async () => {
  const db = new FakeDb(seed())
  assert.deepEqual(await addItemToCart(db, { ...base, owner: guest, variantId: "v_low", quantity: 4, now }), { ok: false, code: "limit", remaining: 3, limit: 3 })
  assert.equal(db.state.items.length, 0)
  assert.equal((await addItemToCart(db, { ...base, owner: guest, variantId: "v_low", quantity: 3, now })).lineQuantity, 3)
  assert.deepEqual(await addItemToCart(db, { ...base, owner: guest, variantId: "v_low", quantity: 1, now }), { ok: false, code: "limit", remaining: 0, limit: 3 })
})

await test("available 0 (onHand 4 − reserved 4) → out_of_stock, no cart created", async () => {
  const db = new FakeDb(seed())
  assert.deepEqual(await addItemToCart(db, { ...base, owner: guest, variantId: "v_zero", quantity: 1, now }), { ok: false, code: "out_of_stock" })
  assert.equal(db.state.carts.length, 0)
})

await test("missing InventoryBalance record → out_of_stock (not treated as made-to-order)", async () => {
  const db = new FakeDb(seed())
  assert.deepEqual(await addItemToCart(db, { ...base, owner: guest, variantId: "v_nobal", quantity: 1, now }), { ok: false, code: "out_of_stock" })
  assert.equal(db.state.carts.length, 0)
})

await test("inactive variant / archived product / unknown id → unavailable", async () => {
  const db = new FakeDb(seed())
  for (const variantId of ["v_inactive", "v_archived", "does-not-exist"]) {
    assert.deepEqual(await addItemToCart(db, { ...base, owner: guest, variantId, quantity: 1, now }), { ok: false, code: "unavailable" })
  }
  assert.equal(db.state.carts.length, 0)
})

await test("stock is never reserved or deducted by adding to cart", async () => {
  const db = new FakeDb(seed())
  const before = JSON.stringify(db.state.balances)
  await addItemToCart(db, { ...base, owner: guest, variantId: "v_ok", quantity: 4, now })
  await addItemToCart(db, { ...base, owner: user, variantId: "v_low", quantity: 2, now })
  await addItemToCart(db, { ...base, owner: guest, variantId: "v_ok", quantity: 9, now }) // rejected
  assert.equal(JSON.stringify(db.state.balances), before)
})

await test("signed-in user: cart owned by userId with no expiry; separate from guest cart", async () => {
  const db = new FakeDb(seed())
  await addItemToCart(db, { ...base, owner: guest, variantId: "v_ok", quantity: 1, now })
  const r = await addItemToCart(db, { ...base, owner: user, variantId: "v_ok", quantity: 2, now })
  assert.equal(r.lineQuantity, 2)
  const userCart = db.state.carts.find((c: CartRow) => c.userId === "user_1")!
  assert.equal(userCart.guestTokenHash, null); assert.equal(userCart.expiresAt, null)
  assert.equal(db.state.carts.length, 2)
})

await test("expired guest cart is marked ABANDONED and a fresh cart is started", async () => {
  const db = new FakeDb(seed())
  await addItemToCart(db, { ...base, owner: guest, variantId: "v_ok", quantity: 3, now })
  const later = new Date(now.getTime() + 31 * DAY)
  const r = await addItemToCart(db, { ...base, owner: guest, variantId: "v_ok", quantity: 1, now: later })
  assert.equal(r.lineQuantity, 1)
  assert.deepEqual(db.state.carts.map((c: CartRow) => c.status), ["ABANDONED", "ACTIVE"])
})

await test("guest expiry rolls forward on every successful add", async () => {
  const db = new FakeDb(seed())
  await addItemToCart(db, { ...base, owner: guest, variantId: "v_ok", quantity: 1, now })
  const later = new Date(now.getTime() + 10 * DAY)
  await addItemToCart(db, { ...base, owner: guest, variantId: "v_ok", quantity: 1, now: later })
  assert.equal(db.state.carts[0].expiresAt!.getTime(), later.getTime() + 30 * DAY)
})

await test("race: a concurrent request creates the cart first → P2002 → retried, one ACTIVE cart", async () => {
  const db = new FakeDb(seed())
  db.beforeCartCreate = () => {
    db.state.carts.push({ id: "cart_other", userId: null, guestTokenHash: "hash-guest-A", status: "ACTIVE", expiresAt: new Date(now.getTime() + 30 * DAY), updatedAt: now })
  }
  const r = await addItemToCart(db, { ...base, owner: guest, variantId: "v_ok", quantity: 2, now })
  assert.equal(r.ok, true); assert.equal(r.cartId, "cart_other")
  assert.equal(db.state.carts.filter((c: CartRow) => c.status === "ACTIVE").length, 1)
  assert.equal(db.transactions.rolledBack, 1)
})

await test("schema: rejects 0, negatives, decimals, >10, missing variant; accepts 1 and 10", async () => {
  const bad = [{ variantId: "v", quantity: 0 }, { variantId: "v", quantity: -1 }, { variantId: "v", quantity: 1.5 },
    { variantId: "v", quantity: 11 }, { variantId: "", quantity: 1 }, { quantity: 1 }, { variantId: "v", quantity: "2" }]
  for (const input of bad) assert.equal(addToCartSchema.safeParse(input).success, false, JSON.stringify(input))
  for (const quantity of [1, 10]) assert.equal(addToCartSchema.safeParse({ variantId: "v", quantity }).success, true)
})

summary()
