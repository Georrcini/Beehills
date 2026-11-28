// Node module hooks for the cart tests: resolve the project's "@/..." alias
// and extensionless relative imports to .ts files, so project modules can be
// imported directly (Node runs TypeScript by stripping types).
import { existsSync } from "node:fs"
import { pathToFileURL, fileURLToPath } from "node:url"
import path from "node:path"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")

function candidates(base) {
  return [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]
}

export async function resolve(specifier, context, nextResolve) {
  let base = null
  if (specifier.startsWith("@/")) base = path.join(ROOT, specifier.slice(2))
  else if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) {
    const parent = path.dirname(fileURLToPath(context.parentURL))
    if (!path.extname(specifier)) base = path.join(parent, specifier)
  }
  if (base) {
    const hit = candidates(base).find((file) => existsSync(file) && path.extname(file))
    if (hit) return nextResolve(pathToFileURL(hit).href, context)
  }
  return nextResolve(specifier, context)
}
