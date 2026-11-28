// Creates / removes a THROWAWAY local PostgreSQL cluster for the cart
// integration tests. It never touches an existing server or database: it runs
// a separate `postgres` process on its own port with its own new data folder.
//
//   node tests/cart-pg/disposable-postgres.mjs up   <dataDir> [port]
//   node tests/cart-pg/disposable-postgres.mjs down <dataDir>
//
// `up` refuses an existing data folder, runs initdb (localhost only; TCP uses
// cleartext `password` auth — what the Neon driver's pipelined connect expects
// — with a throwaway password), starts the server, creates database "beehills_test" and applies the
// project's migration SQL files in order (with psql — the Prisma CLI is not
// used, so no .env is read). It prints the BEEHILLS_TEST_DATABASE_URL to use.
// `down` stops the server and deletes the data folder.
// PG_BIN overrides the PostgreSQL bin folder.
import { execFileSync } from "node:child_process"
import { existsSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"

import { ROOT } from "../cart/harness.mjs"

const [command, dataDir, portArg = "55432"] = process.argv.slice(2)
const PG_BIN = process.env.PG_BIN ?? "C:/Program Files/PostgreSQL/18/bin"
const bin = (name) => path.join(PG_BIN, process.platform === "win32" ? `${name}.exe` : name)
const run = (name, args) =>
  execFileSync(bin(name), args, { stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, PGPASSWORD: "bh_test_only" } }).toString()

if (!dataDir || !["up", "down"].includes(command)) {
  console.error("usage: disposable-postgres.mjs up|down <dataDir> [port]")
  process.exit(2)
}
const port = String(Number(portArg))
const user = "bh_test"
const password = "bh_test_only" // throwaway cluster, localhost only
const url = `postgresql://${user}:${password}@127.0.0.1:${port}/beehills_test`

if (command === "up") {
  if (existsSync(dataDir)) throw new Error(`Refusing to reuse an existing folder: ${dataDir}`)
  const pwfile = path.join(tmpdir(), `bh-test-pw-${process.pid}`)
  writeFileSync(pwfile, password)
  try {
    run("initdb", ["-D", dataDir, "-U", user, `--pwfile=${pwfile}`, "--auth-local=trust", "--auth-host=password", "-E", "UTF8", "--no-locale"])
  } finally {
    rmSync(pwfile, { force: true })
  }
  // No pipes for `pg_ctl start`: the server process would inherit them and
  // keep this script waiting (Windows). Its output goes to server.log.
  execFileSync(bin("pg_ctl"), ["-D", dataDir, "-o", `-p ${port} -c listen_addresses=127.0.0.1`, "-l", path.join(dataDir, "server.log"), "-w", "start"], { stdio: "ignore" })
  run("psql", ["-h", "127.0.0.1", "-p", port, "-U", user, "-d", "postgres", "-qc", "CREATE DATABASE beehills_test"])
  const migrations = path.join(ROOT, "prisma", "migrations")
  for (const name of readdirSync(migrations).filter((n) => !n.endsWith(".toml")).sort()) {
    run("psql", ["-h", "127.0.0.1", "-p", port, "-U", user, "-d", "beehills_test", "-q", "-v", "ON_ERROR_STOP=1", "-f", path.join(migrations, name, "migration.sql")])
    console.log(`applied ${name}`)
  }
  console.log(`\nBEEHILLS_TEST_DATABASE_URL=${url}`)
} else {
  if (existsSync(dataDir)) {
    try {
      run("pg_ctl", ["-D", dataDir, "-m", "fast", "-w", "stop"])
    } catch {
      // already stopped
    }
    rmSync(dataDir, { recursive: true, force: true })
  }
  console.log(`removed ${dataDir}`)
}
