// Stage 5 cart read-model tests. Run: node tests/cart/cart-view.test.mts
// lib/cart/cart-view.ts is pure: line states, counted units and subtotal.
import assert from "node:assert/strict"

import { importProject, summary, test } from "./harness.mjs"

const { buildCartView, sizeLabel } = (await importProject("lib/cart/cart-view.ts")) as typeof import("../../lib/cart/cart-view")

type Opts = { available?: number | null; quantity?: number; price?: number; variantActive?: boolean; productActive?: boolean; isCandle?: boolean; name?: string }
const source = (id: string, o: Opts = {}) => ({
  id,
  quantity: o.quantity ?? 1,
  variant: { id: `v_${id}`, name: o.name ?? "2 × 3", price: o.price ?? 100, active: o.variantActive ?? true, available: o.available === undefined ? 12 : o.available },
  product: { name: "Pillar Candle", slug: "pillar-candle", active: o.productActive ?? true, isCandle: o.isCandle ?? true, image: null },
})

console.log("[cart-view]")

await test("available lines count their full quantity in the item count and subtotal", async () => {
  const view = buildCartView([source("a", { quantity: 2, price: 100 }), source("b", { quantity: 3, price: 50 })], 10)
  assert.equal(view.itemCount, 5)
  assert.equal(view.subtotal, 350)
  assert.equal(view.hasIssues, false)
  assert.deepEqual(view.lines.map((l) => [l.issue, l.maxQuantity, l.countedUnits]), [[null, 10, 2], [null, 10, 3]])
})

await test("stepper cap is min(10, available): 12 available → 10, 3 available → 3", async () => {
  const view = buildCartView([source("a", { available: 12 }), source("b", { available: 3 })], 10)
  assert.deepEqual(view.lines.map((l) => l.maxQuantity), [10, 3])
})

await test("quantity above stock → limited, counts only the available units", async () => {
  const view = buildCartView([source("a", { quantity: 5, available: 3, price: 10 })], 10)
  assert.deepEqual(view.lines[0].issue, { kind: "limited", limit: 3 })
  assert.equal(view.lines[0].quantity, 5) // stored quantity is not changed
  assert.equal(view.itemCount, 3)
  assert.equal(view.subtotal, 30)
  assert.equal(view.hasIssues, true)
})

await test("missing InventoryBalance, inactive size, or archived product → unavailable, 0 units, no link if archived", async () => {
  const view = buildCartView(
    [source("a", { available: null }), source("b", { variantActive: false }), source("c", { productActive: false })],
    10
  )
  assert.deepEqual(view.lines.map((l) => l.issue), [{ kind: "unavailable" }, { kind: "unavailable" }, { kind: "unavailable" }])
  assert.deepEqual(view.lines.map((l) => [l.countedUnits, l.maxQuantity, l.lineAmount]), [[0, 0, 0], [0, 0, 0], [0, 0, 0]])
  assert.deepEqual(view.lines.map((l) => l.href), ["/shop/pillar-candle", "/shop/pillar-candle", null])
  assert.equal(view.itemCount, 0)
})

await test("available 0 (onHand − reserved) → out of stock, 0 units", async () => {
  const view = buildCartView([source("a", { available: 0, quantity: 2 }), source("b", { available: -1 })], 10)
  assert.deepEqual(view.lines.map((l) => l.issue), [{ kind: "out_of_stock" }, { kind: "out_of_stock" }])
  assert.equal(view.itemCount, 0)
  assert.equal(view.subtotal, 0)
})

await test("mixed cart: header count = total available units, unavailable lines excluded", async () => {
  const view = buildCartView(
    [source("a", { quantity: 2 }), source("b", { quantity: 6, available: 4 }), source("c", { available: null, quantity: 3 })],
    10
  )
  assert.equal(view.itemCount, 2 + 4)
})

await test("empty cart → no lines, count 0, subtotal 0", async () => {
  assert.deepEqual(buildCartView([], 10), { lines: [], itemCount: 0, subtotal: 0, hasIssues: false })
})

await test("titles: product name + selected size; candles in inches, never doubled; others as stored", async () => {
  assert.equal(buildCartView([source("a")], 10).lines[0].title, "Pillar Candle · 2 × 3 in")
  assert.equal(sizeLabel("2 × 6 in", true), "2 × 6 in")
  assert.equal(sizeLabel("Pillar 2.5 × 3", false), "Pillar 2.5 × 3")
})

summary()
