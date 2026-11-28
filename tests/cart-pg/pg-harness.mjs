// Real-PostgreSQL integration harness for the cart (Stage 6).
//
// SAFETY: the database URL comes ONLY from BEEHILLS_TEST_DATABASE_URL (never
// from .env), must point at localhost / 127.0.0.1 and its database name must
// contain "test". Anything else aborts before connecting. The tests TRUNCATE
// tables, so only ever point this at a disposable database — see
// tests/cart-pg/disposable-postgres.mjs, which creates one.
//
// It uses the project's own stack: the generated Prisma client and the Neon
// adapter (WebSocket transport) through a local relay (ws-relay.mjs).
import path from "node:path"
import { pathToFileURL } from "node:url"

import { ROOT, importProject } from "../cart/harness.mjs"
import { startRelay } from "./ws-relay.mjs"

export function testDatabaseUrl() {
  const raw = process.env.BEEHILLS_TEST_DATABASE_URL
  if (!raw) throw new Error("BEEHILLS_TEST_DATABASE_URL is not set (see tests/cart-pg/disposable-postgres.mjs).")
  const url = new URL(raw)
  if (!["127.0.0.1", "localhost"].includes(url.hostname)) throw new Error(`Refusing non-local database host: ${url.hostname}`)
  const name = url.pathname.slice(1)
  if (!/test/i.test(name)) throw new Error(`Refusing database "${name}": the name must contain "test".`)
  return raw
}

export async function connectTestDb() {
  const connectionString = testDatabaseUrl()
  const nodeModules = (p) => pathToFileURL(path.join(ROOT, "node_modules", p)).href
  const { neonConfig } = await import(nodeModules("@neondatabase/serverless/index.mjs"))
  const { PrismaNeon } = await import(nodeModules("@prisma/adapter-neon/dist/index.mjs"))
  const { PrismaClient } = await importProject("app/generated/prisma/client.ts")

  const relay = await startRelay()
  neonConfig.wsProxy = (host, port) => `127.0.0.1:${relay.port}/v2?address=${host}:${port}`
  neonConfig.useSecureWebSocket = false
  neonConfig.pipelineTLS = false
  neonConfig.pipelineConnect = false

  /** @type {any} */
  const db = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) })
  return {
    db,
    async close() {
      await db.$disconnect()
      relay.close()
    },
  }
}

/** Empties the tables the cart tests use and seeds a small catalogue. */
export async function resetCatalogue(db) {
  await db.$executeRawUnsafe(`TRUNCATE "users", "products", "carts" CASCADE`)
  await db.product.create({
    data: {
      id: "p1", name: "Pillar Candle", slug: "pillar-candle", status: "ACTIVE",
      variants: {
        create: [
          { id: "v_ok", name: "2 × 3", sku: "T-OK", price: 100 },
          { id: "v_low", name: "2 × 6", sku: "T-LOW", price: 100 },
          { id: "v_zero", name: "2.5 × 3", sku: "T-ZERO", price: 100 },
          { id: "v_nobal", name: "2.5 × 6", sku: "T-NOBAL", price: 100 },
          { id: "v_inactive", name: "3 × 3", sku: "T-INACTIVE", price: 100, status: "INACTIVE" },
        ],
      },
    },
  })
  await db.product.create({
    data: { id: "p2", name: "Old Candle", slug: "old-candle", status: "ARCHIVED", variants: { create: [{ id: "v_archived", name: "2 × 3", sku: "T-ARCH", price: 100 }] } },
  })
  await db.inventoryBalance.createMany({
    data: [
      { variantId: "v_ok", onHandQuantity: 20, reservedQuantity: 8 }, // available 12
      { variantId: "v_low", onHandQuantity: 5, reservedQuantity: 2 }, // available 3
      { variantId: "v_zero", onHandQuantity: 4, reservedQuantity: 4 }, // available 0
      { variantId: "v_inactive", onHandQuantity: 9, reservedQuantity: 0 },
      { variantId: "v_archived", onHandQuantity: 9, reservedQuantity: 0 },
    ],
  })
  await db.user.createMany({
    data: [
      { id: "user_1", email: "one@example.test", emailNormalized: "one@example.test" },
      { id: "user_2", email: "two@example.test", emailNormalized: "two@example.test" },
      { id: "user_suspended", email: "s@example.test", emailNormalized: "s@example.test", status: "SUSPENDED" },
    ],
  })
}
