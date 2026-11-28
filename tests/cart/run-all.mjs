// Runs every cart test file. Usage (from the project root):
//   node tests/cart/run-all.mjs
// No test touches a real database; package.json is intentionally unchanged.
import { spawnSync } from "node:child_process"
import { readdirSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const dir = path.dirname(fileURLToPath(import.meta.url))
const files = readdirSync(dir).filter((file) => file.endsWith(".test.mts")).sort()

let failedFiles = 0
for (const file of files) {
  const run = spawnSync(process.execPath, ["--no-warnings", path.join(dir, file)], { stdio: "inherit" })
  if (run.status !== 0) failedFiles++
}
console.log(`\n${files.length} test files, ${failedFiles} with failures`)
process.exitCode = failedFiles ? 1 : 0
