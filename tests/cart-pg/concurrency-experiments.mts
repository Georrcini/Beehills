/* eslint-disable @typescript-eslint/no-explicit-any -- experiment script: raw Prisma calls with deliberate interleaving */
// Stage 6 pre-implementation check: how PostgreSQL (read committed) + the
// project's Prisma 7 / Neon adapter behave for the statements a guest-cart
// merge needs. DISPOSABLE local database only (see pg-harness.mjs safety checks).
//   BEEHILLS_TEST_DATABASE_URL=... node --no-warnings tests/cart-pg/concurrency-experiments.mts
// Output recorded in documentation/stage6/concurrency-experiments.log.
import { connectTestDb } from "./pg-harness.mjs"

const { db: client, close } = await connectTestDb()
const db = client as any
const TX = { timeout: 20000, maxWait: 10000 }
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const t0 = Date.now()
const log = (...a: unknown[]) => console.log(`  +${String(Date.now() - t0).padStart(5)}ms`, ...a)
const err = (e: any) => `${e.code ?? ""} ${e.meta ? JSON.stringify(e.meta) : ""} ${String(e.message).split("\n").slice(-1)[0].slice(0, 140)}`

async function reset() {
  await db.$executeRawUnsafe(`TRUNCATE users, products, carts CASCADE`)
  await db.product.create({ data: { id: "p1", name: "P", slug: "p", status: "ACTIVE", variants: { create: [{ id: "v1", name: "2 × 3", sku: "S1", price: 1 }, { id: "v2", name: "2 × 6", sku: "S2", price: 1 }] } } })
  await db.user.create({ data: { id: "u1", email: "a@x.test", emailNormalized: "a@x.test" } })
  await db.cart.create({ data: { id: "g1", guestTokenHash: "h1", status: "ACTIVE", items: { create: { variantId: "v1", quantity: 2 } } } })
}
const lockGuest = (tx: any, label: string) =>
  tx.$queryRaw`SELECT id FROM carts WHERE "guestTokenHash" = ${"h1"} AND status = 'ACTIVE' FOR UPDATE`.then((rows: unknown[]) => (log(label, "FOR UPDATE rows:", rows.length), rows))

console.log("E1  two transactions lock the same guest cart with SELECT … FOR UPDATE; the first deletes it")
await reset()
await Promise.all([
  db.$transaction(async (tx: any) => { await lockGuest(tx, "A"); await sleep(1500); await tx.cart.deleteMany({ where: { id: "g1" } }); log("A deleted guest cart, committing") }, TX),
  sleep(300).then(() => db.$transaction(async (tx: any) => { log("B requests lock (waits for A)"); await lockGuest(tx, "B") }, TX)),
])

console.log("E2  conditional UPDATE … WHERE status='ACTIVE' as a claim (no explicit lock)")
await reset()
await Promise.all([
  db.$transaction(async (tx: any) => { log("A claim count:", (await tx.cart.updateMany({ where: { guestTokenHash: "h1", status: "ACTIVE" }, data: { status: "ABANDONED" } })).count); await sleep(1500); log("A committing") }, TX),
  sleep(300).then(() => db.$transaction(async (tx: any) => { log("B claim count:", (await tx.cart.updateMany({ where: { guestTokenHash: "h1", status: "ACTIVE" }, data: { status: "ABANDONED" } })).count) }, TX)),
])
console.log("E2b plain read (no lock) while A holds the claim: B still sees the old row until A commits")
await reset()
await Promise.all([
  db.$transaction(async (tx: any) => { await tx.cart.updateMany({ where: { guestTokenHash: "h1", status: "ACTIVE" }, data: { status: "ABANDONED" } }); await sleep(1200); log("A committing") }, TX),
  sleep(300).then(async () => log("B plain findFirst ACTIVE:", !!(await db.cart.findFirst({ where: { guestTokenHash: "h1", status: "ACTIVE" } })))),
])

console.log("E3  two transactions create the user's ACTIVE cart at the same time")
await reset()
await Promise.all([
  db.$transaction(async (tx: any) => { await tx.cart.create({ data: { userId: "u1", status: "ACTIVE" } }); log("A created, holding"); await sleep(1500); log("A committing") }, TX),
  sleep(300).then(() => db.$transaction(async (tx: any) => { log("B creating (waits on the partial unique index)"); await tx.cart.create({ data: { userId: "u1", status: "ACTIVE" } }) }, TX).catch((e: any) => log("B failed:", err(e)))),
])

console.log("E4  two increments of the same user line (ON CONFLICT DO UPDATE) at the same time")
await reset()
await db.cart.create({ data: { id: "uc", userId: "u1", status: "ACTIVE" } })
const inc = (tx: any, n: number) => tx.cartItem.upsert({ where: { cartId_variantId: { cartId: "uc", variantId: "v2" } }, create: { cartId: "uc", variantId: "v2", quantity: n }, update: { quantity: { increment: n } }, select: { quantity: true } })
await Promise.all([
  db.$transaction(async (tx: any) => { log("A line ->", (await inc(tx, 3)).quantity); await sleep(1200); log("A committing") }, TX),
  sleep(300).then(() => db.$transaction(async (tx: any) => { log("B line ->", (await inc(tx, 4)).quantity, "(after waiting for A)") }, TX)),
])
log("final line:", (await db.cartItem.findFirst({ where: { cartId: "uc", variantId: "v2" } })).quantity)

console.log("E5  guest add-to-cart of a NEW line while a merge holds FOR UPDATE on the guest cart and then deletes it")
await reset()
await Promise.all([
  db.$transaction(async (tx: any) => { await lockGuest(tx, "merge"); await sleep(1500); await tx.cart.deleteMany({ where: { id: "g1" } }); log("merge deleted guest cart, committing") }, TX),
  sleep(300).then(() => db.$transaction(async (tx: any) => { log("guest add inserts a new line (FK check needs KEY SHARE on the cart row)"); await tx.cartItem.upsert({ where: { cartId_variantId: { cartId: "g1", variantId: "v2" } }, create: { cartId: "g1", variantId: "v2", quantity: 1 }, update: { quantity: { increment: 1 } } }); log("guest add done") }, TX).catch((e: any) => log("guest add failed:", err(e)))),
])

console.log("E6  guest add INCREMENTS an existing line (holds the line lock, then touches the cart) while a merge locks the cart and then deletes it")
await reset()
await Promise.all([
  db.$transaction(async (tx: any) => {
    await tx.cartItem.update({ where: { cartId_variantId: { cartId: "g1", variantId: "v1" } }, data: { quantity: { increment: 1 } } }); log("guest add holds line lock")
    await sleep(800); log("guest add touches cart row"); await tx.cart.update({ where: { id: "g1" }, data: { expiresAt: new Date() } }); log("guest add done")
  }, TX).catch((e: any) => log("guest add failed:", err(e))),
  sleep(300).then(() => db.$transaction(async (tx: any) => { await lockGuest(tx, "merge"); await tx.cart.deleteMany({ where: { id: "g1" } }); log("merge deleted, committing") }, TX).catch((e: any) => log("merge failed:", err(e)))),
])

console.log("E7  merge locks the guest cart and its lines FIRST (cart row, then lines) — guest increment arrives after")
await reset()
await Promise.all([
  db.$transaction(async (tx: any) => { await lockGuest(tx, "merge"); log("merge lines locked:", (await tx.$queryRaw`SELECT id FROM cart_items WHERE "cartId" = ${"g1"} FOR UPDATE`).length); await sleep(1200); await tx.cart.deleteMany({ where: { id: "g1" } }); log("merge deleted, committing") }, TX),
  sleep(300).then(() => db.$transaction(async (tx: any) => { log("guest add increments existing line"); const r = await tx.cartItem.updateMany({ where: { cartId: "g1", variantId: "v1" }, data: { quantity: { increment: 1 } } }); log("guest add updated rows:", r.count) }, TX).catch((e: any) => log("guest add failed:", err(e)))),
])

await close()
