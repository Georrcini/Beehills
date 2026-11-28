// Stage 6 guest-cart merge — REAL PostgreSQL integration tests (not simulated).
// Needs a disposable database: see tests/cart-pg/disposable-postgres.mjs.
//   BEEHILLS_TEST_DATABASE_URL=postgresql://bh_test:bh_test_only@127.0.0.1:55432/beehills_test \
//     node --no-warnings tests/cart-pg/cart-merge.pg.test.mts
// Runs the project's own merge/add-to-cart/read code through the generated
// Prisma client and the Neon adapter; statements are paused with a Prisma query
// extension to force the interleavings that matter.
import assert from "node:assert/strict"
import { randomBytes } from "node:crypto"

import { importProject, summary, test } from "../cart/harness.mjs"
import { connectTestDb, resetCatalogue } from "./pg-harness.mjs"

const merge = (await importProject("lib/cart/cart-merge.ts")) as typeof import("../../lib/cart/cart-merge")
const { hashGuestToken } = (await importProject("lib/cart/guest-token.ts")) as typeof import("../../lib/cart/guest-token")
const { addItemToCart } = (await importProject("lib/cart/cart-core.ts")) as typeof import("../../lib/cart/cart-core")
const { readCart } = (await importProject("lib/cart/cart-read.ts")) as typeof import("../../lib/cart/cart-read")
const { cartConfig } = await importProject("lib/cart/config.ts")

const MAX = cartConfig.maxLineQuantity
const { db, close } = await connectTestDb()
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const newToken = () => randomBytes(32).toString("base64url")
const guestOwner = (token: string) => ({ kind: "guest" as const, tokenHash: hashGuestToken(token) })
const userOwner = (userId: string) => ({ kind: "user" as const, userId })

/** Fresh catalogue + a guest cart (via the real add-to-cart) + optional user cart lines. */
async function setup(guest: Record<string, number>, user: Record<string, number> = {}, userId = "user_1") {
  await resetCatalogue(db)
  const token = newToken()
  await db.cart.create({ data: { guestTokenHash: hashGuestToken(token), status: "ACTIVE", expiresAt: new Date(Date.now() + 20 * 864e5) } })
  const guestCart = await db.cart.findFirst({ where: { guestTokenHash: hashGuestToken(token) } })
  for (const [variantId, quantity] of Object.entries(guest)) await db.cartItem.create({ data: { cartId: guestCart.id, variantId, quantity } })
  if (Object.keys(user).length) {
    const userCart = await db.cart.create({ data: { userId, status: "ACTIVE" } })
    for (const [variantId, quantity] of Object.entries(user)) await db.cartItem.create({ data: { cartId: userCart.id, variantId, quantity } })
  }
  return token
}
async function linesOf(userId = "user_1") {
  const cart = await db.cart.findFirst({ where: { userId, status: "ACTIVE" }, include: { items: true } })
  return Object.fromEntries((cart?.items ?? []).map((i: { variantId: string; quantity: number }) => [i.variantId, i.quantity]).sort())
}
const activeCartsPerUser = async () =>
  (await db.$queryRaw`SELECT "userId", count(*)::int AS n FROM carts WHERE status = 'ACTIVE' AND "userId" IS NOT NULL GROUP BY "userId"`) as { n: number }[]
const mergeAs = (client: unknown, userId: string, token: string) =>
  merge.mergeGuestCartIntoUser(client as Parameters<typeof merge.mergeGuestCartIntoUser>[0], { userId, guestTokenHash: hashGuestToken(token), maxLineQuantity: MAX })

/** A client whose `model.operation` waits for `gate` (once) before running. */
function pausedClient(model: string, operation: string, gate: Promise<void>, onReach?: () => void) {
  let used = false
  return db.$extends({
    query: {
      [model]: {
        async [operation]({ args, query }: { args: unknown; query: (a: unknown) => Promise<unknown> }) {
          if (!used) {
            used = true
            onReach?.()
            await gate
          }
          return query(args)
        },
      },
    },
  })
}

console.log("[cart-merge — real PostgreSQL]")

try {
  await test("policy on real data: combine, cap at 10, cap at stock, keep over-stock user line, move unavailable", async () => {
    const token = await setup(
      { v_ok: 7, v_low: 2, v_nobal: 1, v_inactive: 2, v_archived: 1, v_zero: 1 },
      { v_ok: 6, v_low: 5 } // v_low: user already holds 5 with only 3 available
    )
    const outcome = await mergeAs(db, "user_1", token)
    assert.deepEqual(outcome, { status: "merged", lines: 6, adjusted: 2, unavailable: 4 })
    assert.deepEqual(await linesOf(), { v_archived: 1, v_inactive: 2, v_low: 5, v_nobal: 1, v_ok: 10, v_zero: 1 })
    assert.equal(await db.cart.count({ where: { guestTokenHash: hashGuestToken(token) } }), 0)
    assert.equal(await db.cartItem.count({ where: { cart: { guestTokenHash: { not: null } } } }), 0)
  })

  await test("header count = cart heading after merge (same read): available units only — 10 + 3 = 13", async () => {
    const token = await setup({ v_ok: 7, v_low: 2, v_nobal: 1 }, { v_ok: 6, v_low: 5 })
    await mergeAs(db, "user_1", token)
    const view = await readCart(db, userOwner("user_1"), MAX)
    assert.equal(view.itemCount, 13) // v_ok 10 + v_low limited to 3; v_nobal unavailable → 0
    assert.deepEqual(view.lines.map((l) => `${l.title}: ${l.issue?.kind ?? "ok"}`).sort(), [
      "Pillar Candle · 2 × 3: ok",
      "Pillar Candle · 2 × 6: limited",
      "Pillar Candle · 2.5 × 6: unavailable",
    ])
    assert.equal((await readCart(db, guestOwner(token), MAX)).itemCount, 0) // the guest cart is gone
  })

  await test("five concurrent merge requests for one guest cart: exactly one merges (row lock), no double counting", async () => {
    const token = await setup({ v_ok: 3, v_low: 2 }, { v_ok: 1 })
    const results = await Promise.all([1, 2, 3, 4, 5].map(() => mergeAs(db, "user_1", token)))
    assert.deepEqual(results.map((r) => r.status).sort(), ["merged", "nothing", "nothing", "nothing", "nothing"])
    assert.deepEqual(await linesOf(), { v_low: 2, v_ok: 4 })
  })

  await test("concurrent user-cart creation: two browsers' guest carts merge into a user with no cart at the same time", async () => {
    await resetCatalogue(db)
    const [a, b] = [newToken(), newToken()]
    await addItemToCart(db, { owner: guestOwner(a), variantId: "v_ok", quantity: 2, maxLineQuantity: MAX, guestCartDays: 30 })
    await addItemToCart(db, { owner: guestOwner(b), variantId: "v_low", quantity: 1, maxLineQuantity: MAX, guestCartDays: 30 })
    // Hold A just after it inserted the user's cart, so B's insert collides on the partial unique index.
    let release!: () => void
    const gate = new Promise<void>((r) => (release = r))
    let reached!: () => void
    const atCreate = new Promise<void>((r) => (reached = r))
    const heldA = db.$extends({
      query: { cartItem: { async upsert({ args, query }: { args: unknown; query: (a: unknown) => Promise<unknown> }) { reached(); await gate; return query(args) } } },
    })
    const runA = mergeAs(heldA, "user_1", a)
    await atCreate
    const runB = mergeAs(db, "user_1", b) // blocks on the index, then P2002 → retried
    await sleep(800)
    release()
    const results = await Promise.all([runA, runB])
    assert.deepEqual(results.map((r) => r.status), ["merged", "merged"])
    assert.deepEqual(await linesOf(), { v_low: 1, v_ok: 2 })
    assert.deepEqual((await activeCartsPerUser()).map((r) => r.n), [1])
  })

  await test("simultaneous add-to-cart on the account while the merge holds the line: both units kept (2 + 3 = 5)", async () => {
    const token = await setup({ v_ok: 3 }, {})
    await db.cart.create({ data: { userId: "user_1", status: "ACTIVE" } })
    let release!: () => void
    const gate = new Promise<void>((r) => (release = r))
    let reached!: () => void
    const atUpdate = new Promise<void>((r) => (reached = r))
    // Pause the merge after its upsert (line locked), before the cart touch/commit.
    const held = pausedClient("cart", "update", gate, () => reached())
    const merging = mergeAs(held, "user_1", token)
    await atUpdate
    const adding = addItemToCart(db, { owner: userOwner("user_1"), variantId: "v_ok", quantity: 2, maxLineQuantity: MAX, guestCartDays: 30 })
    await sleep(600)
    release()
    const [m, a] = await Promise.all([merging, adding])
    assert.equal(m.status, "merged")
    assert.equal(a.ok, true)
    assert.deepEqual(await linesOf(), { v_ok: 5 })
  })

  await test("guest add-to-cart racing the merge (deadlock 40P01 → P2034): bounded retry, nothing lost or doubled", async () => {
    const token = await setup({ v_ok: 2 })
    let release!: () => void
    const gate = new Promise<void>((r) => (release = r))
    let reached!: () => void
    const heldLine = new Promise<void>((r) => (reached = r))
    // The guest add increments its existing line (line lock), then pauses before touching the cart row.
    const guestClient = pausedClient("cart", "update", gate, () => reached())
    const adding = addItemToCart(guestClient as never, { owner: guestOwner(token), variantId: "v_ok", quantity: 1, maxLineQuantity: MAX, guestCartDays: 30 }).then(
      (r) => r,
      (e: { code?: string }) => ({ ok: false as const, code: e.code ?? "error" })
    )
    await heldLine
    const merging = mergeAs(db, "user_1", token) // locks the cart row, then waits on the line
    await sleep(500)
    release() // the add now needs the cart row → deadlock; PostgreSQL aborts one side
    const [a, m] = await Promise.all([adding, merging])
    assert.equal(m.status, "merged")
    const final = (await linesOf()).v_ok
    if (a.ok) assert.equal(final, 3) // add won, the retried merge moved 2 + 1
    else assert.equal(final, 2) // add was aborted (reported as an error), merge moved 2
    assert.equal(await db.cart.count({ where: { guestTokenHash: hashGuestToken(token), status: "ACTIVE" } }), 0)
    console.log(`        (outcome: add ${a.ok ? "committed first; merge retried" : `aborted with ${"code" in a ? a.code : "?"}`}; user line ${final})`)
  })

  await test("failure late in the transaction rolls everything back: guest cart, lines and user cart unchanged", async () => {
    const token = await setup({ v_ok: 2, v_low: 1 }, { v_ok: 1 })
    const snapshot = async () => JSON.stringify(await db.cart.findMany({ orderBy: { id: "asc" }, include: { items: { orderBy: { variantId: "asc" }, select: { variantId: true, quantity: true } } } }))
    const before = await snapshot()
    const failing = db.$extends({ query: { cart: { async delete() { throw new Error("simulated failure before commit") } } } })
    await assert.rejects(mergeAs(failing, "user_1", token), /simulated failure/)
    assert.equal(await snapshot(), before)
    assert.equal((await mergeAs(db, "user_1", token)).status, "merged") // a later attempt succeeds
  })

  await test("expired guest cart → ABANDONED, not merged; suspended user → nothing changes", async () => {
    const token = await setup({ v_ok: 2 })
    await db.cart.updateMany({ where: { guestTokenHash: hashGuestToken(token) }, data: { expiresAt: new Date(Date.now() - 1000) } })
    assert.deepEqual(await mergeAs(db, "user_1", token), { status: "expired" })
    assert.equal((await db.cart.findFirst({ where: { guestTokenHash: hashGuestToken(token) } })).status, "ABANDONED")
    assert.deepEqual(await linesOf(), {})

    const token2 = await setup({ v_ok: 2 })
    assert.deepEqual(await mergeAs(db, "user_suspended", token2), { status: "user_inactive" })
    assert.equal(await db.cart.count({ where: { guestTokenHash: hashGuestToken(token2), status: "ACTIVE" } }), 1)
  })

  await test("logout → new guest cart → login as another user: carts never cross accounts", async () => {
    const token = await setup({ v_ok: 2 })
    await mergeAs(db, "user_1", token)
    const token2 = newToken()
    await addItemToCart(db, { owner: guestOwner(token2), variantId: "v_low", quantity: 1, maxLineQuantity: MAX, guestCartDays: 30 })
    await mergeAs(db, "user_2", token2)
    assert.deepEqual(await linesOf("user_1"), { v_ok: 2 })
    assert.deepEqual(await linesOf("user_2"), { v_low: 1 })
  })

  await test("stock is never reserved or deducted by merging", async () => {
    const token = await setup({ v_ok: 9, v_low: 3, v_zero: 1 }, { v_ok: 2 })
    const before = JSON.stringify(await db.inventoryBalance.findMany({ orderBy: { variantId: "asc" }, select: { variantId: true, onHandQuantity: true, reservedQuantity: true } }))
    await mergeAs(db, "user_1", token)
    assert.equal(JSON.stringify(await db.inventoryBalance.findMany({ orderBy: { variantId: "asc" }, select: { variantId: true, onHandQuantity: true, reservedQuantity: true } })), before)
  })
} finally {
  await db.$executeRawUnsafe(`TRUNCATE "users", "products", "carts" CASCADE`).catch(() => {})
  await close()
}

summary()
