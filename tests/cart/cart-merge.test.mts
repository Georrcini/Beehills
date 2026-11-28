// Stage 6 guest-cart merge tests — SIMULATED (in-memory database with emulated
// row locks). Run: node tests/cart/cart-merge.test.mts
// Real PostgreSQL behaviour is tested separately in tests/cart-pg/.
import assert from "node:assert/strict"
import { randomBytes } from "node:crypto"

import { DAY, FakeDb, importProject, now, seed, summary, test } from "./harness.mjs"

const merge = (await importProject("lib/cart/cart-merge.ts")) as typeof import("../../lib/cart/cart-merge")
const { hashGuestToken } = (await importProject("lib/cart/guest-token.ts")) as typeof import("../../lib/cart/guest-token")
const { cartConfig } = await importProject("lib/cart/config.ts")
const { addItemToCart } = await importProject("lib/cart/cart-core.ts")

type Item = { id: string; cartId: string; variantId: string; quantity: number }
type Cart = { id: string; userId: string | null; guestTokenHash: string | null; status: string; expiresAt: Date | null }

const MAX = cartConfig.maxLineQuantity
const newToken = () => randomBytes(32).toString("base64url")

/** Seeds a guest cart (token → lines) and optionally the user's ACTIVE cart. */
function setup(opts: { guest?: Record<string, number> | null; user?: Record<string, number>; userId?: string; guestExpired?: boolean } = {}) {
  const state = seed()
  const token = newToken()
  if (opts.guest !== null) {
    state.carts.push({ id: "guest_cart", userId: null, guestTokenHash: hashGuestToken(token), status: "ACTIVE", expiresAt: new Date(now.getTime() + (opts.guestExpired ? -1 : 20 * DAY)), updatedAt: now })
    for (const [variantId, quantity] of Object.entries(opts.guest ?? {})) state.items.push({ id: `g_${variantId}`, cartId: "guest_cart", variantId, quantity })
  }
  if (opts.user) {
    state.carts.push({ id: "user_cart", userId: opts.userId ?? "user_1", guestTokenHash: null, status: "ACTIVE", expiresAt: null, updatedAt: now })
    for (const [variantId, quantity] of Object.entries(opts.user)) state.items.push({ id: `u_${variantId}`, cartId: "user_cart", variantId, quantity })
  }
  return { db: new FakeDb(state), token }
}

const userCartOf = (db: InstanceType<typeof FakeDb>, userId = "user_1") =>
  db.state.carts.find((c: Cart) => c.userId === userId && c.status === "ACTIVE") as Cart | undefined
const linesOf = (db: InstanceType<typeof FakeDb>, userId = "user_1") => {
  const cart = userCartOf(db, userId)
  return Object.fromEntries(db.state.items.filter((i: Item) => i.cartId === cart?.id).map((i: Item) => [i.variantId, i.quantity]))
}
const guestCartExists = (db: InstanceType<typeof FakeDb>) => db.state.carts.some((c: Cart) => c.id === "guest_cart")

/** Runs the request flow with a fake cookie jar. */
async function flow(db: InstanceType<typeof FakeDb>, userId: string | null, token: string | undefined) {
  const jar = { value: token, cleared: 0 }
  const errors: string[] = []
  const result = await merge.completeGuestCartMerge({
    db,
    userId,
    guestToken: jar.value,
    clearGuestCookie: () => {
      jar.value = undefined
      jar.cleared++
    },
    maxLineQuantity: MAX,
    now,
    onError: (code) => errors.push(code),
  })
  return { result, jar, errors }
}

console.log("[cart-merge — simulated]")

await test("guest cart with no lines: deleted, cookie cleared, no user cart created, no notice", async () => {
  const { db, token } = setup({ guest: {} })
  const { result, jar } = await flow(db, "user_1", token)
  assert.deepEqual(result, { status: "merged", notice: false })
  assert.equal(guestCartExists(db), false)
  assert.equal(userCartOf(db), undefined)
  assert.equal(jar.cleared, 1)
})

await test("guest lines, user has no cart: user cart created, lines moved, guest cart deleted", async () => {
  const { db, token } = setup({ guest: { v_ok: 2, v_low: 1 } })
  const { result, jar } = await flow(db, "user_1", token)
  assert.deepEqual(result, { status: "merged", notice: false })
  assert.deepEqual(linesOf(db), { v_ok: 2, v_low: 1 })
  assert.equal(userCartOf(db)?.expiresAt, null)
  assert.equal(guestCartExists(db), false)
  assert.equal(db.state.items.filter((i: Item) => i.cartId === "guest_cart").length, 0)
  assert.equal(jar.value, undefined)
})

await test("user already has an ACTIVE cart: guest lines join it, the user's other lines are untouched", async () => {
  const { db, token } = setup({ guest: { v_low: 2 }, user: { v_ok: 4 } })
  await flow(db, "user_1", token)
  assert.equal(userCartOf(db)?.id, "user_cart")
  assert.deepEqual(linesOf(db), { v_ok: 4, v_low: 2 })
  assert.equal(db.state.carts.filter((c: Cart) => c.userId === "user_1").length, 1)
})

await test("same variant in both carts: quantities combine (2 + 3 = 5, stock 12)", async () => {
  const { db, token } = setup({ guest: { v_ok: 3 }, user: { v_ok: 2 } })
  const { result } = await flow(db, "user_1", token)
  assert.deepEqual(linesOf(db), { v_ok: 5 })
  assert.equal(result.notice, false)
})

await test("combined above 10: capped at 10, counted as adjusted → notice", async () => {
  const { db, token } = setup({ guest: { v_ok: 7 }, user: { v_ok: 6 } })
  const outcome = await merge.mergeGuestCartIntoUser(db, { userId: "user_1", guestTokenHash: hashGuestToken(token), maxLineQuantity: MAX, now })
  assert.deepEqual(outcome, { status: "merged", lines: 1, adjusted: 1, unavailable: 0 })
  assert.deepEqual(linesOf(db), { v_ok: 10 })
})

await test("combined above available stock (3): capped at 3, adjusted → notice", async () => {
  const { db, token } = setup({ guest: { v_low: 4 }, user: { v_low: 1 } })
  const { result } = await flow(db, "user_1", token)
  assert.deepEqual(linesOf(db), { v_low: 3 })
  assert.deepEqual(result, { status: "merged", notice: true })
})

await test("user's existing quantity already above stock (5 > 3): preserved, guest units not added, notice", async () => {
  const { db, token } = setup({ guest: { v_low: 2 }, user: { v_low: 5 } })
  const outcome = await merge.mergeGuestCartIntoUser(db, { userId: "user_1", guestTokenHash: hashGuestToken(token), maxLineQuantity: MAX, now })
  assert.deepEqual(linesOf(db), { v_low: 5 }) // the cart page then shows "Only 3 available"
  assert.deepEqual(outcome, { status: "merged", lines: 1, adjusted: 1, unavailable: 0 })
})

await test("missing stock record, inactive size, archived product, available 0: moved as-is, flagged unavailable", async () => {
  const { db, token } = setup({ guest: { v_nobal: 2, v_inactive: 1, v_archived: 3, v_zero: 1 } })
  const outcome = await merge.mergeGuestCartIntoUser(db, { userId: "user_1", guestTokenHash: hashGuestToken(token), maxLineQuantity: MAX, now })
  assert.deepEqual(outcome, { status: "merged", lines: 4, adjusted: 0, unavailable: 4 })
  assert.deepEqual(linesOf(db), { v_archived: 3, v_inactive: 1, v_nobal: 2, v_zero: 1 })
})

await test("unavailable variant already in the user's cart: the user's line is kept as it was", async () => {
  const { db, token } = setup({ guest: { v_inactive: 4 }, user: { v_inactive: 2 } })
  const { result } = await flow(db, "user_1", token)
  assert.deepEqual(linesOf(db), { v_inactive: 2 })
  assert.equal(result.notice, true)
})

await test("expired guest cart: nothing merged, marked ABANDONED (not deleted), cookie cleared", async () => {
  const { db, token } = setup({ guest: { v_ok: 2 }, guestExpired: true })
  const { result, jar } = await flow(db, "user_1", token)
  assert.deepEqual(result, { status: "expired", notice: false })
  assert.equal(db.state.carts.find((c: Cart) => c.id === "guest_cart")?.status, "ABANDONED")
  assert.equal(userCartOf(db), undefined)
  assert.equal(jar.cleared, 1)
})

await test("malformed guest cookie: cleared without touching the database", async () => {
  const { db } = setup({ guest: { v_ok: 1 } })
  for (const bad of ["abc", "x".repeat(43) + "!", "../" + "a".repeat(40)]) {
    const { result, jar } = await flow(db, "user_1", bad)
    assert.deepEqual(result, { status: "invalid_cookie", notice: false })
    assert.equal(jar.cleared, 1)
  }
  assert.equal(db.transactions.committed + db.transactions.rolledBack, 0)
})

await test("no guest cookie, or a cookie with no matching cart: nothing changes", async () => {
  const { db } = setup({ guest: { v_ok: 1 } })
  assert.deepEqual((await flow(db, "user_1", undefined)).result, { status: "no_cookie", notice: false })
  const unknown = await flow(db, "user_1", newToken())
  assert.deepEqual(unknown.result, { status: "nothing", notice: false })
  assert.equal(unknown.jar.cleared, 1) // a token with no cart is useless
  assert.equal(guestCartExists(db), true)
})

await test("no verified session: nothing happens, guest cookie kept", async () => {
  const { db, token } = setup({ guest: { v_ok: 1 } })
  const { result, jar } = await flow(db, null, token)
  assert.deepEqual(result, { status: "no_session", notice: false })
  assert.equal(jar.value, token)
  assert.equal(guestCartExists(db), true)
})

await test("unknown/deleted or suspended user: no change at all, cookie kept", async () => {
  for (const userId of ["user_deleted", "user_suspended"]) {
    const { db, token } = setup({ guest: { v_ok: 1 } })
    const before = JSON.stringify(db.state)
    const { result, jar } = await flow(db, userId, token)
    assert.deepEqual(result, { status: "user_inactive", notice: false })
    assert.equal(JSON.stringify(db.state), before)
    assert.equal(jar.value, token)
  }
})

await test("repeated merge request: the second finds nothing, quantities not doubled", async () => {
  const { db, token } = setup({ guest: { v_ok: 3 }, user: { v_ok: 1 } })
  await flow(db, "user_1", token)
  const again = await flow(db, "user_1", token) // e.g. the cookie deletion was lost
  assert.deepEqual(again.result, { status: "nothing", notice: false })
  assert.deepEqual(linesOf(db), { v_ok: 4 })
})

await test("concurrent merges of the same guest cart (row lock): one merges, the other finds nothing", async () => {
  const { db, token } = setup({ guest: { v_ok: 3, v_low: 2 }, user: { v_ok: 1 } })
  const hash = hashGuestToken(token)
  const results = await Promise.all([1, 2, 3].map(() => merge.mergeGuestCartIntoUser(db, { userId: "user_1", guestTokenHash: hash, maxLineQuantity: MAX, now })))
  assert.deepEqual(results.map((r) => r.status).sort(), ["merged", "nothing", "nothing"])
  assert.deepEqual(linesOf(db), { v_ok: 4, v_low: 2 })
})

await test("concurrent user-cart creation (P2002 on one ACTIVE cart per user): retried once, reuses the winner's cart", async () => {
  const { db, token } = setup({ guest: { v_low: 2 } })
  let creates = 0
  db.beforeCartCreate = () => {
    creates++
    // Another request committed the user's cart just before this insert.
    db.state.carts.push({ id: "won_cart", userId: "user_1", guestTokenHash: null, status: "ACTIVE", expiresAt: null, updatedAt: now })
    db.state.items.push({ id: "won_line", cartId: "won_cart", variantId: "v_ok", quantity: 1 })
  }
  const { result } = await flow(db, "user_1", token)
  assert.equal(result.status, "merged")
  assert.equal(creates, 1)
  assert.equal(db.transactions.rolledBack, 1)
  assert.equal(userCartOf(db)?.id, "won_cart")
  assert.deepEqual(linesOf(db), { v_ok: 1, v_low: 2 })
})

await test("retries are bounded: a write conflict (P2034) once → succeeds on retry; always → stops after 3, rolled back", async () => {
  const once = setup({ guest: { v_ok: 1 } })
  let fired = false
  once.db.inject = (name) => {
    if (name === "cart.delete" && !fired) {
      fired = true
      throw Object.assign(new Error("deadlock detected"), { code: "P2034" })
    }
  }
  assert.equal((await flow(once.db, "user_1", once.token)).result.status, "merged")
  assert.equal(once.db.transactions.rolledBack, 1)

  const always = setup({ guest: { v_ok: 1 }, user: { v_ok: 2 } })
  const before = JSON.stringify(always.db.state)
  let attempts = 0
  always.db.inject = (name) => {
    if (name === "user.findUnique") attempts++
    if (name === "cart.delete") throw Object.assign(new Error("deadlock detected"), { code: "P2034" })
  }
  const { result, jar, errors } = await flow(always.db, "user_1", always.token)
  assert.deepEqual(result, { status: "failed", notice: false })
  assert.equal(attempts, merge.MAX_MERGE_ATTEMPTS)
  assert.equal(JSON.stringify(always.db.state), before)
  assert.equal(jar.value, always.token) // cookie kept for a later retry
  assert.deepEqual(errors, ["P2034"])
})

await test("a raw FOR UPDATE hitting a deadlock (P2010 + TransactionWriteConflict) is retried; other P2010 errors are not", async () => {
  const deadlock = Object.assign(new Error("Raw query failed. Code: `40P01`"), {
    code: "P2010",
    meta: { driverAdapterError: { cause: { kind: "TransactionWriteConflict", originalCode: "40P01" } } },
  })
  const syntax = Object.assign(new Error("Raw query failed. Code: `42601`"), {
    code: "P2010",
    meta: { driverAdapterError: { cause: { kind: "postgres", originalCode: "42601" } } },
  })
  for (const [error, expected, attemptsExpected] of [[deadlock, "merged", 2], [syntax, "failed", 1]] as const) {
    const { db, token } = setup({ guest: { v_ok: 1 } })
    let attempts = 0
    let thrown = false
    db.inject = (name) => {
      if (name === "user.findUnique") attempts++ // once per transaction attempt
      if (name === "$queryRaw" && !thrown) {
        thrown = true
        throw error
      }
    }
    assert.equal((await flow(db, "user_1", token)).result.status, expected)
    assert.equal(attempts, attemptsExpected)
  }
})

await test("other errors are not retried; the failed transaction rolls back completely and the cookie is kept", async () => {
  const { db, token } = setup({ guest: { v_ok: 2, v_low: 1 }, user: { v_ok: 1 } })
  const before = JSON.stringify(db.state)
  let attempts = 0
  db.inject = (name) => {
    if (name === "user.findUnique") attempts++
    if (name === "cart.delete") throw new Error("connection lost")
  }
  const { result, jar, errors } = await flow(db, "user_1", token)
  assert.deepEqual(result, { status: "failed", notice: false })
  assert.equal(attempts, 1)
  assert.equal(JSON.stringify(db.state), before) // guest cart and user lines exactly as before
  assert.equal(jar.cleared, 0)
  assert.deepEqual(errors, ["unknown"])
  db.inject = null
  assert.equal((await flow(db, "user_1", token)).result.status, "merged") // a later attempt succeeds
})

await test("logout, then a new guest cart, then login as another user: only the browser's new guest lines move", async () => {
  const { db, token } = setup({ guest: { v_ok: 2 } })
  await flow(db, "user_1", token) // user_1 signs in: guest lines → user_1
  // user_1 signs out; the browser now has no guest cookie. As a guest it adds a new item:
  const token2 = newToken()
  const guestOwner = { kind: "guest", tokenHash: hashGuestToken(token2) }
  await addItemToCart(db, { owner: guestOwner, variantId: "v_low", quantity: 1, maxLineQuantity: MAX, guestCartDays: 30, now })
  const { result } = await flow(db, "user_2", token2) // user_2 signs in on the same browser
  assert.equal(result.status, "merged")
  assert.deepEqual(linesOf(db, "user_1"), { v_ok: 2 })
  assert.deepEqual(linesOf(db, "user_2"), { v_low: 1 })
})

await test("no stock is reserved or deducted; results expose no token, hash or id", async () => {
  const { db, token } = setup({ guest: { v_ok: 9, v_low: 5, v_nobal: 1 }, user: { v_ok: 4 } })
  const balances = JSON.stringify(db.state.balances)
  const { result } = await flow(db, "user_1", token)
  assert.equal(JSON.stringify(db.state.balances), balances)
  assert.deepEqual(Object.keys(result).sort(), ["notice", "status"])
  assert.equal(JSON.stringify(result).includes(token) || JSON.stringify(result).includes(hashGuestToken(token)), false)
})

summary()
