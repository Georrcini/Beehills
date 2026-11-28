// Stage 5 cart read tests (page heading + header badge). Run: node tests/cart/cart-read.test.mts
// lib/cart/cart-read.ts against an in-memory cart table (no real database).
import assert from "node:assert/strict"

import { DAY, guest, importProject, now, otherGuest, summary, test, user } from "./harness.mjs"

const { readCart } = (await importProject("lib/cart/cart-read.ts")) as typeof import("../../lib/cart/cart-read")

type Owner = Parameters<typeof readCart>[1]
type Row = NonNullable<Awaited<ReturnType<Parameters<typeof readCart>[0]["cart"]["findFirst"]>>>
type StoredCart = Row & { userId: string | null; guestTokenHash: string | null; status: string }

const item = (id: string, quantity: number, o: { available?: number | null; variantStatus?: string; productStatus?: string } = {}) => ({
  id,
  quantity,
  variant: {
    id: `v_${id}`,
    name: "2 × 3",
    price: 100,
    status: o.variantStatus ?? "ACTIVE",
    inventoryBalance:
      o.available === null ? null : { onHandQuantity: (o.available ?? 12) + 1, reservedQuantity: 1 },
    product: { id: `p_${id}`, name: "Pillar Candle", slug: "pillar-candle", status: o.productStatus ?? "ACTIVE", categories: [], images: [] },
  },
})

/** In-memory cart table that applies the `where` the reader sends. */
function tableWith(carts: StoredCart[]) {
  const queries: unknown[] = []
  const db = {
    cart: {
      async findFirst({ where }: { where: Record<string, unknown> }) {
        queries.push(where)
        const match = carts.find((c) =>
          Object.entries(where).every(([key, value]) => (c as Record<string, unknown>)[key] === value)
        )
        return match ? { expiresAt: match.expiresAt, items: match.items } : null
      },
    },
  }
  return { db: db as unknown as Parameters<typeof readCart>[0], queries }
}

const mixedItems = [
  item("a", 2), // available → 2
  item("b", 6, { available: 4 }), // limited → 4
  item("c", 3, { available: null }), // no InventoryBalance → 0
  item("d", 1, { available: 0 }), // out of stock → 0
  item("e", 2, { variantStatus: "INACTIVE" }), // size no longer sold → 0
]
const guestCart: StoredCart = { userId: null, guestTokenHash: guest.tokenHash, status: "ACTIVE", expiresAt: new Date(now.getTime() + 10 * DAY), items: mixedItems }
const userCart: StoredCart = { userId: user.userId, guestTokenHash: null, status: "ACTIVE", expiresAt: null, items: [item("u", 3)] }

console.log("[cart-read]")

await test("guest: header count = page heading count = available units only (2 + 4)", async () => {
  const { db, queries } = tableWith([guestCart, userCart])
  const view = await readCart(db, guest as Owner, 10, now)
  assert.equal(view.itemCount, 6)
  assert.equal(view.lines.length, 5)
  assert.deepEqual(queries, [{ guestTokenHash: guest.tokenHash, status: "ACTIVE" }])
})

await test("signed-in user: reads only their own cart by user id", async () => {
  const { db, queries } = tableWith([guestCart, userCart])
  const view = await readCart(db, user as Owner, 10, now)
  assert.equal(view.itemCount, 3)
  assert.deepEqual(queries, [{ userId: user.userId, status: "ACTIVE" }])
})

await test("another guest or no cookie/session: count 0, no other cart is read", async () => {
  const { db, queries } = tableWith([guestCart, userCart])
  assert.equal((await readCart(db, otherGuest as Owner, 10, now)).itemCount, 0)
  assert.equal((await readCart(db, null, 10, now)).itemCount, 0)
  assert.equal(queries.length, 1) // no query at all without an owner
})

await test("expired guest cart and non-ACTIVE cart read as empty (0)", async () => {
  const expired = { ...guestCart, expiresAt: new Date(now.getTime() - 1) }
  assert.equal((await readCart(tableWith([expired]).db, guest as Owner, 10, now)).itemCount, 0)
  const converted = { ...userCart, status: "CONVERTED" }
  assert.equal((await readCart(tableWith([converted]).db, user as Owner, 10, now)).itemCount, 0)
})

await test("archived product lines are excluded; subtotal covers counted units only", async () => {
  const cart = { ...userCart, items: [item("x", 2), item("y", 4, { productStatus: "ARCHIVED" })] }
  const view = await readCart(tableWith([cart]).db, user as Owner, 10, now)
  assert.equal(view.itemCount, 2)
  assert.equal(view.subtotal, 200)
  assert.deepEqual(view.productIds, ["p_x", "p_y"])
})

summary()
