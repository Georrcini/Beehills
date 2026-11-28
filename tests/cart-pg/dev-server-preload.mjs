// Test-only preload for running `next dev` / `next start` against the
// DISPOSABLE local PostgreSQL (browser end-to-end tests). No app code changes:
//
//   DATABASE_URL=<local test url> BEEHILLS_TEST_DATABASE_URL=<same url> \
//   NODE_OPTIONS="--import <this file as file:// URL>" npx next dev -p 3108
//
// Next.js never lets .env override a variable already set in the process, so
// DATABASE_URL stays the local test database. This file refuses to run unless
// both variables are identical and local with "test" in the database name, and
// it points the Neon serverless driver (used by lib/prisma.ts) at a local
// WebSocket relay that only connects to localhost.
import { createRequire } from "node:module"

import { startRelay } from "./ws-relay.mjs"

const url = process.env.BEEHILLS_TEST_DATABASE_URL
if (!url || process.env.DATABASE_URL !== url) {
  throw new Error("dev-server-preload: DATABASE_URL must equal BEEHILLS_TEST_DATABASE_URL.")
}
const parsed = new URL(url)
if (!["127.0.0.1", "localhost"].includes(parsed.hostname) || !/test/i.test(parsed.pathname)) {
  throw new Error("dev-server-preload: only a local database whose name contains 'test' is allowed.")
}

const relay = await startRelay()
const require = createRequire(import.meta.url)
const configure = (neonConfig) => {
  neonConfig.wsProxy = (host, port) => `127.0.0.1:${relay.port}/v2?address=${host}:${port}`
  neonConfig.useSecureWebSocket = false
  neonConfig.pipelineTLS = false
  neonConfig.pipelineConnect = false
}
// Configure both module formats so whichever the server loads is covered.
configure(require("@neondatabase/serverless").neonConfig)
configure((await import("@neondatabase/serverless")).neonConfig)

// Next.js bundles its own copy of the driver, which keeps the default config
// (wss://<host>/v2, pipelined cleartext-password connect). Redirect only
// connections aimed at the local test host to the relay; the disposable
// cluster uses `password` auth so the pipelined connect works. Anything else
// is left untouched (and DATABASE_URL is local, so nothing else is expected).
const target = `${parsed.hostname}:${parsed.port || 5432}`
const NativeWebSocket = globalThis.WebSocket
globalThis.WebSocket = class TestDatabaseWebSocket extends NativeWebSocket {
  constructor(address, protocols) {
    const url = new URL(String(address))
    const local = ["127.0.0.1", "localhost"].includes(url.hostname) && url.pathname.startsWith("/v2")
    super(local ? `ws://127.0.0.1:${relay.port}/v2?address=${target}` : address, protocols)
  }
}
