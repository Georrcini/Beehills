// Shared harness for the cart tests: project-module loader, a tiny test
// runner, and an in-memory database that mirrors the approved schema's cart
// rules. No real database is ever touched.
import { register } from "node:module"
import { pathToFileURL, fileURLToPath } from "node:url"
import path from "node:path"

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
register(new URL("./alias-hooks.mjs", import.meta.url).href)

/** Imports a project module by its path relative to the project root. */
export const importProject = (relative) => import(pathToFileURL(path.join(ROOT, relative)).href)

// ------------------------------------------------------------ test runner ---
let passed = 0
let failed = 0
export async function test(name, fn) {
  try {
    await fn()
    passed++
    console.log(`  PASS  ${name}`)
  } catch (error) {
    failed++
    process.exitCode = 1
    console.log(`  FAIL  ${name}\n        ${error.message}`)
  }
}
export function summary() {
  console.log(`\n${passed} passed, ${failed} failed`)
  return { passed, failed }
}

// ---------------------------------------------------------------- fake db ---
export const uniqueError = () => Object.assign(new Error("Unique constraint failed"), { code: "P2002" })

/**
 * State shape:
 *   products: { [id]: { status } }
 *   variants: { [id]: { id, productId, status } }
 *   balances: { [variantId]: { onHandQuantity, reservedQuantity } }
 *   carts:    [{ id, userId, guestTokenHash, status, expiresAt, updatedAt }]
 *   items:    [{ id, cartId, variantId, quantity }]
 *   users:    { [id]: { status } }
 *
 * Row locks (Stage 6): `SELECT … FOR UPDATE` on a guest cart is emulated with
 * a per-cart lock held until the transaction commits or rolls back. A
 * transaction that had to wait re-reads the committed state, like PostgreSQL
 * read committed. (Real PostgreSQL behaviour is covered by tests/cart-pg.)
 * `inject(name)` is called before each fake statement so a test can make one
 * fail (rollback tests).
 */
export class FakeDb {
  seq = 0
  /** @type {null | (() => void)} */
  beforeCartCreate = null
  transactions = { committed: 0, rolledBack: 0 }
  /** @type {Map<string, Promise<void>>} */
  locks = new Map()
  /** @type {null | ((statement: string) => void)} */
  inject = null

  /** @param {any} state */
  constructor(state) {
    /** @type {any} */
    this.state = state
  }

  checkCartRules(carts) {
    for (const c of carts) {
      // carts_exactly_one_owner
      if ((c.userId === null) === (c.guestTokenHash === null)) throw new Error("CHECK carts_exactly_one_owner")
    }
    const active = carts.filter((c) => c.status === "ACTIVE")
    const users = active.filter((c) => c.userId).map((c) => c.userId)
    const guests = active.filter((c) => c.guestTokenHash).map((c) => c.guestTokenHash)
    if (new Set(users).size !== users.length || new Set(guests).size !== guests.length) throw uniqueError()
  }

  async $transaction(fn) {
    let work = structuredClone(this.state)
    /** @type {(() => void)[]} */
    const releases = []
    const step = (name) => this.inject?.(name)
    const lock = async (key) => {
      let waited = false
      while (this.locks.has(key)) {
        waited = true
        await this.locks.get(key)
      }
      /** @type {() => void} */
      let release = () => {}
      this.locks.set(key, new Promise((resolve) => (release = resolve)))
      releases.push(() => {
        this.locks.delete(key)
        release()
      })
      if (waited) work = structuredClone(this.state) // read committed: see the winner's commit
    }
    const variantView = (v) => {
      const b = work.balances[v.id]
      return {
        id: v.id,
        status: v.status,
        product: { status: work.products[v.productId].status },
        inventoryBalance: b ? { ...b } : null,
      }
    }
    const ownerMatches = (c, where) =>
      where.userId !== undefined ? c.userId === where.userId : c.guestTokenHash === where.guestTokenHash
    const checkQuantity = (item) => {
      if (item.quantity <= 0) throw new Error("CHECK cart_items_quantity_positive")
    }

    const tx = {
      $queryRaw: async (strings, ...values) => {
        const sql = strings.join("?")
        step("$queryRaw")
        if (sql.includes('FROM "carts"') && sql.includes("FOR UPDATE")) {
          await lock(`guest-cart:${values[0]}`)
          const c = work.carts.find((c) => c.guestTokenHash === values[0] && c.status === "ACTIVE")
          return c ? [{ id: c.id, expiresAt: c.expiresAt }] : []
        }
        if (sql.includes('FROM "cart_items"') && sql.includes("FOR UPDATE")) {
          return work.items.filter((i) => i.cartId === values[0]).map((i) => ({ id: i.id }))
        }
        throw new Error(`FakeDb: unsupported raw query: ${sql}`)
      },
      user: {
        findUnique: async ({ where }) => {
          step("user.findUnique")
          const u = work.users?.[where.id]
          return u ? { status: u.status } : null
        },
      },
      productVariant: {
        findUnique: async ({ where }) => {
          const v = work.variants[where.id]
          return v ? variantView(v) : null
        },
      },
      cart: {
        findFirst: async ({ where }) => {
          const c = work.carts.find((c) => c.status === where.status && ownerMatches(c, where))
          return c ? { id: c.id, expiresAt: c.expiresAt } : null
        },
        create: async ({ data }) => {
          step("cart.create")
          this.beforeCartCreate?.()
          this.beforeCartCreate = null
          const cart = {
            id: `cart_${++this.seq}`,
            userId: data.userId ?? null,
            guestTokenHash: data.guestTokenHash ?? null,
            status: data.status,
            expiresAt: data.expiresAt ?? null,
            updatedAt: new Date(),
          }
          // The partial unique index sees rows committed by other transactions too.
          this.checkCartRules([...work.carts, cart])
          this.checkCartRules([...this.state.carts.filter((c) => !work.carts.some((w) => w.id === c.id)), ...work.carts, cart])
          work.carts.push(cart)
          return { id: cart.id, expiresAt: cart.expiresAt }
        },
        update: async ({ where, data }) => {
          step("cart.update")
          const c = work.carts.find((c) => c.id === where.id)
          Object.assign(c, data, { updatedAt: data.updatedAt ?? new Date() })
          this.checkCartRules(work.carts)
          return { id: c.id }
        },
        delete: async ({ where }) => {
          step("cart.delete")
          if (!work.carts.some((c) => c.id === where.id)) throw Object.assign(new Error("Record to delete not found"), { code: "P2025" })
          work.carts = work.carts.filter((c) => c.id !== where.id)
          work.items = work.items.filter((i) => i.cartId !== where.id) // ON DELETE CASCADE
          return { id: where.id }
        },
      },
      cartItem: {
        upsert: async ({ where, create, update }) => {
          step("cartItem.upsert")
          const key = where.cartId_variantId
          let item = work.items.find((i) => i.cartId === key.cartId && i.variantId === key.variantId)
          if (item) item.quantity += update.quantity.increment
          else {
            item = { id: `item_${++this.seq}`, ...create }
            work.items.push(item)
          }
          checkQuantity(item)
          return { quantity: item.quantity }
        },
        findFirst: async ({ where }) => {
          const item = work.items.find((i) => i.id === where.id && i.cartId === where.cartId)
          return item ? { id: item.id, variant: variantView(work.variants[item.variantId]) } : null
        },
        findMany: async ({ where }) => {
          step("cartItem.findMany")
          return work.items
            .filter((i) => i.cartId === where.cartId)
            .sort((a, b) => (a.variantId < b.variantId ? -1 : a.variantId > b.variantId ? 1 : 0))
            .map((i) => ({ variantId: i.variantId, quantity: i.quantity, variant: variantView(work.variants[i.variantId]) }))
        },
        update: async ({ where, data }) => {
          step("cartItem.update")
          const key = where.cartId_variantId
          const item = key
            ? work.items.find((i) => i.cartId === key.cartId && i.variantId === key.variantId)
            : work.items.find((i) => i.id === where.id)
          if (!item) throw Object.assign(new Error("Record to update not found"), { code: "P2025" })
          item.quantity = data.quantity
          checkQuantity(item)
          return { quantity: item.quantity }
        },
        deleteMany: async ({ where }) => {
          const before = work.items.length
          work.items = work.items.filter((i) => !(i.id === where.id && i.cartId === where.cartId))
          return { count: before - work.items.length }
        },
      },
    }

    try {
      const result = await fn(tx)
      this.state = work
      this.transactions.committed++
      return result
    } catch (error) {
      this.transactions.rolledBack++
      throw error
    } finally {
      releases.forEach((release) => release())
    }
  }
}

/**
 * Catalogue used by every cart test.
 * @returns {any}
 */
export function seed() {
  return {
    products: { p1: { status: "ACTIVE" }, p2: { status: "ARCHIVED" } },
    variants: {
      v_ok: { id: "v_ok", productId: "p1", status: "ACTIVE" },
      v_low: { id: "v_low", productId: "p1", status: "ACTIVE" },
      v_zero: { id: "v_zero", productId: "p1", status: "ACTIVE" },
      v_nobal: { id: "v_nobal", productId: "p1", status: "ACTIVE" },
      v_inactive: { id: "v_inactive", productId: "p1", status: "INACTIVE" },
      v_archived: { id: "v_archived", productId: "p2", status: "ACTIVE" },
    },
    balances: {
      v_ok: { onHandQuantity: 20, reservedQuantity: 8 }, // available 12 → limit 10
      v_low: { onHandQuantity: 5, reservedQuantity: 2 }, // available 3
      v_zero: { onHandQuantity: 4, reservedQuantity: 4 }, // available 0
      v_inactive: { onHandQuantity: 9, reservedQuantity: 0 },
      v_archived: { onHandQuantity: 9, reservedQuantity: 0 },
    },
    carts: [],
    items: [],
    users: {
      user_1: { status: "ACTIVE" },
      user_2: { status: "ACTIVE" },
      user_suspended: { status: "SUSPENDED" },
    },
  }
}

export const guest = { kind: "guest", tokenHash: "hash-guest-A" }
export const otherGuest = { kind: "guest", tokenHash: "hash-guest-B" }
export const user = { kind: "user", userId: "user_1" }
export const now = new Date("2026-11-20T10:00:00Z")
export const DAY = 864e5
