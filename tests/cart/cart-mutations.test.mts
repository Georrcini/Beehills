// Stage 5 cart-line update/remove tests. Run: node tests/cart/cart-mutations.test.mts
// lib/cart/cart-mutations.ts against the in-memory database (no real database).
import assert from "node:assert/strict"

import { DAY, FakeDb, guest, importProject, now, otherGuest, seed, summary, test, user } from "./harness.mjs"

const { updateCartLine, removeCartLine } = await importProject("lib/cart/cart-mutations.ts")
const { addItemToCart } = await importProject("lib/cart/cart-core.ts")
const { updateCartItemSchema, removeCartItemSchema } = await importProject("schemas/cart.schema.ts")
const { cartConfig } = await importProject("lib/cart/config.ts")

const limits = { maxLineQuantity: cartConfig.maxLineQuantity, guestCartDays: cartConfig.guestCartDays }

/** Guest cart (expires in 30 days) holding the given lines; returns the db and item ids by variant. */
function cartWith(lines: Record<string, number>, owner: { kind: string; userId?: string; tokenHash?: string } = guest) {
  const state = seed()
  state.carts.push({
    id: "cart_1",
    userId: owner.kind === "user" ? owner.userId : null,
    guestTokenHash: owner.kind === "guest" ? owner.tokenHash : null,
    status: "ACTIVE",
    expiresAt: owner.kind === "guest" ? new Date(now.getTime() + 5 * DAY) : null,
    updatedAt: now,
  })
  const ids: Record<string, string> = {}
  for (const [variantId, quantity] of Object.entries(lines)) {
    ids[variantId] = `item_${variantId}`
    state.items.push({ id: ids[variantId], cartId: "cart_1", variantId, quantity })
  }
  return { db: new FakeDb(state), ids }
}
type ItemRow = { id: string; cartId: string; variantId: string; quantity: number }
const qty = (db: InstanceType<typeof FakeDb>, id: string) => db.state.items.find((i: ItemRow) => i.id === id)?.quantity

console.log("[cart-mutations]")

await test("update: sets the line to the requested quantity (within 10 and stock)", async () => {
  const { db, ids } = cartWith({ v_ok: 2 })
  assert.deepEqual(await updateCartLine(db, { ...limits, owner: guest, itemId: ids.v_ok, quantity: 7, now }), { ok: true, quantity: 7 })
  assert.equal(qty(db, ids.v_ok), 7)
  assert.deepEqual(await updateCartLine(db, { ...limits, owner: guest, itemId: ids.v_ok, quantity: 1, now }), { ok: true, quantity: 1 })
  assert.equal(qty(db, ids.v_ok), 1)
})

await test("update: above the 10-per-line maximum is rejected, nothing changes", async () => {
  const { db, ids } = cartWith({ v_ok: 2 }) // available 12, so 10 is the cap
  const before = JSON.stringify(db.state)
  assert.deepEqual(await updateCartLine(db, { ...limits, owner: guest, itemId: ids.v_ok, quantity: 11, now }), { ok: false, code: "limit", limit: 10 })
  assert.equal(JSON.stringify(db.state), before)
  assert.deepEqual(await updateCartLine(db, { ...limits, owner: guest, itemId: ids.v_ok, quantity: 10, now }), { ok: true, quantity: 10 })
})

await test("update: above available stock (onHand − reserved = 3) is rejected; 3 is accepted", async () => {
  const { db, ids } = cartWith({ v_low: 1 })
  assert.deepEqual(await updateCartLine(db, { ...limits, owner: guest, itemId: ids.v_low, quantity: 4, now }), { ok: false, code: "limit", limit: 3 })
  assert.equal(qty(db, ids.v_low), 1)
  assert.deepEqual(await updateCartLine(db, { ...limits, owner: guest, itemId: ids.v_low, quantity: 3, now }), { ok: true, quantity: 3 })
})

await test("update: a line stored above current stock can be lowered to the available amount", async () => {
  const { db, ids } = cartWith({ v_low: 6 }) // stock dropped to 3 after it was added
  assert.deepEqual(await updateCartLine(db, { ...limits, owner: guest, itemId: ids.v_low, quantity: 5, now }), { ok: false, code: "limit", limit: 3 })
  assert.deepEqual(await updateCartLine(db, { ...limits, owner: guest, itemId: ids.v_low, quantity: 3, now }), { ok: true, quantity: 3 })
})

await test("update: available 0 → out_of_stock; missing InventoryBalance → unavailable", async () => {
  const { db, ids } = cartWith({ v_zero: 1, v_nobal: 1 })
  assert.deepEqual(await updateCartLine(db, { ...limits, owner: guest, itemId: ids.v_zero, quantity: 1, now }), { ok: false, code: "out_of_stock" })
  assert.deepEqual(await updateCartLine(db, { ...limits, owner: guest, itemId: ids.v_nobal, quantity: 1, now }), { ok: false, code: "unavailable" })
})

await test("update: inactive size or archived product → unavailable, quantity unchanged", async () => {
  const { db, ids } = cartWith({ v_inactive: 2, v_archived: 2 })
  for (const variantId of ["v_inactive", "v_archived"]) {
    assert.deepEqual(await updateCartLine(db, { ...limits, owner: guest, itemId: ids[variantId], quantity: 1, now }), { ok: false, code: "unavailable" })
    assert.equal(qty(db, ids[variantId]), 2)
  }
})

await test("ownership: another guest or a signed-in user cannot update or remove this guest's line", async () => {
  const { db, ids } = cartWith({ v_ok: 2 })
  const before = JSON.stringify(db.state)
  for (const owner of [otherGuest, user]) {
    assert.deepEqual(await updateCartLine(db, { ...limits, owner, itemId: ids.v_ok, quantity: 5, now }), { ok: false, code: "not_found" })
    assert.deepEqual(await removeCartLine(db, { ...limits, owner, itemId: ids.v_ok, now }), { ok: false, code: "not_found" })
  }
  assert.equal(JSON.stringify(db.state), before)
})

await test("ownership: a line id from another customer's cart is not found in my own cart", async () => {
  const db = new FakeDb(seed())
  const mine = await addItemToCart(db, { ...limits, owner: guest, variantId: "v_ok", quantity: 1, now })
  await addItemToCart(db, { ...limits, owner: user, variantId: "v_ok", quantity: 1, now })
  const theirs = db.state.items.find((i: ItemRow) => i.cartId !== mine.cartId).id
  assert.deepEqual(await updateCartLine(db, { ...limits, owner: guest, itemId: theirs, quantity: 3, now }), { ok: false, code: "not_found" })
  assert.deepEqual(await removeCartLine(db, { ...limits, owner: guest, itemId: theirs, now }), { ok: false, code: "not_found" })
  assert.equal(db.state.items.length, 2)
})

await test("signed-in user: updates and removes lines in their own cart (no expiry set)", async () => {
  const { db, ids } = cartWith({ v_ok: 1, v_low: 1 }, user)
  assert.deepEqual(await updateCartLine(db, { ...limits, owner: user, itemId: ids.v_ok, quantity: 4, now }), { ok: true, quantity: 4 })
  assert.deepEqual(await removeCartLine(db, { ...limits, owner: user, itemId: ids.v_low, now }), { ok: true })
  assert.equal(db.state.carts[0].expiresAt, null)
  assert.deepEqual(db.state.items.map((i: ItemRow) => i.variantId), ["v_ok"])
})

await test("expired guest cart: update and remove report not_found and change nothing", async () => {
  const { db, ids } = cartWith({ v_ok: 2 })
  const later = new Date(now.getTime() + 6 * DAY) // the cart expired after 5 days
  const before = JSON.stringify(db.state)
  assert.deepEqual(await updateCartLine(db, { ...limits, owner: guest, itemId: ids.v_ok, quantity: 3, now: later }), { ok: false, code: "not_found" })
  assert.deepEqual(await removeCartLine(db, { ...limits, owner: guest, itemId: ids.v_ok, now: later }), { ok: false, code: "not_found" })
  assert.equal(JSON.stringify(db.state), before)
})

await test("guest expiry rolls forward 30 days on a successful update or remove", async () => {
  const { db, ids } = cartWith({ v_ok: 2, v_low: 1 })
  const t1 = new Date(now.getTime() + 2 * DAY)
  await updateCartLine(db, { ...limits, owner: guest, itemId: ids.v_ok, quantity: 3, now: t1 })
  assert.equal(db.state.carts[0].expiresAt.getTime(), t1.getTime() + 30 * DAY)
  const t2 = new Date(now.getTime() + 3 * DAY)
  await removeCartLine(db, { ...limits, owner: guest, itemId: ids.v_low, now: t2 })
  assert.equal(db.state.carts[0].expiresAt.getTime(), t2.getTime() + 30 * DAY)
})

await test("remove: deletes only that line; works for unavailable and out-of-stock lines", async () => {
  const { db, ids } = cartWith({ v_ok: 1, v_inactive: 1, v_nobal: 1, v_zero: 1 })
  for (const variantId of ["v_inactive", "v_nobal", "v_zero"]) {
    assert.deepEqual(await removeCartLine(db, { ...limits, owner: guest, itemId: ids[variantId], now }), { ok: true })
  }
  assert.deepEqual(db.state.items.map((i: ItemRow) => i.variantId), ["v_ok"])
  assert.deepEqual(await removeCartLine(db, { ...limits, owner: guest, itemId: ids.v_inactive, now }), { ok: false, code: "not_found" })
})

await test("no cart at all: update and remove report not_found and create nothing", async () => {
  const db = new FakeDb(seed())
  assert.deepEqual(await updateCartLine(db, { ...limits, owner: guest, itemId: "item_x", quantity: 1, now }), { ok: false, code: "not_found" })
  assert.deepEqual(await removeCartLine(db, { ...limits, owner: guest, itemId: "item_x", now }), { ok: false, code: "not_found" })
  assert.equal(db.state.carts.length, 0)
})

await test("stock is never reserved or deducted by updates or removals", async () => {
  const { db, ids } = cartWith({ v_ok: 1, v_low: 1 })
  const before = JSON.stringify(db.state.balances)
  await updateCartLine(db, { ...limits, owner: guest, itemId: ids.v_ok, quantity: 9, now })
  await updateCartLine(db, { ...limits, owner: guest, itemId: ids.v_low, quantity: 8, now }) // rejected
  await removeCartLine(db, { ...limits, owner: guest, itemId: ids.v_low, now })
  assert.equal(JSON.stringify(db.state.balances), before)
})

await test("schemas: update rejects 0, negatives, decimals, >10, strings, missing/blank id; remove needs an id", async () => {
  const bad = [
    { itemId: "i", quantity: 0 }, { itemId: "i", quantity: -2 }, { itemId: "i", quantity: 2.5 },
    { itemId: "i", quantity: 11 }, { itemId: "i", quantity: "3" }, { quantity: 1 }, { itemId: "  ", quantity: 1 },
    { itemId: "x".repeat(65), quantity: 1 },
  ]
  for (const input of bad) assert.equal(updateCartItemSchema.safeParse(input).success, false, JSON.stringify(input))
  for (const quantity of [1, 10]) assert.equal(updateCartItemSchema.safeParse({ itemId: "i", quantity }).success, true)
  assert.equal(removeCartItemSchema.safeParse({}).success, false)
  assert.equal(removeCartItemSchema.safeParse({ itemId: "" }).success, false)
  assert.equal(removeCartItemSchema.safeParse({ itemId: "item_1" }).success, true)
})

summary()
