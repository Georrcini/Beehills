// Test-only Resend stand-in (Stage 8). Preloaded into the TEST `next dev` /
// `next start` server next to tests/cart-pg/dev-server-preload.mjs:
//
//   RESEND_API_KEY=re_test_stand_in
//   RESEND_BASE_URL=http://127.0.0.1:<port>      (the Resend SDK honours this)
//   BEEHILLS_TEST_OUTBOX=<file on G:>             (one JSON email per line)
//   NODE_OPTIONS="--import <dev-server-preload> --import <this file>"
//
// No email ever leaves the machine:
//   1. The key is a fake one — the real Resend API would reject it anyway.
//   2. The SDK is pointed at this local HTTP server, which records each email
//      (to, subject, html, text) in the outbox file and answers like Resend.
//   3. A fetch guard throws if anything in the process still tries to reach
//      api.resend.com.
// It refuses to start unless all three variables are set as above.
//
// A recipient whose local part contains "+fail" gets a Resend-style error, to
// exercise the API's "email failed → user rolled back" path.
import { appendFileSync } from "node:fs"
import { createServer } from "node:http"

const key = process.env.RESEND_API_KEY
const base = process.env.RESEND_BASE_URL
const outbox = process.env.BEEHILLS_TEST_OUTBOX
if (key !== "re_test_stand_in") throw new Error("resend-stand-in: RESEND_API_KEY must be re_test_stand_in.")
if (!base || !/^http:\/\/127\.0\.0\.1:\d+$/.test(base)) {
  throw new Error("resend-stand-in: RESEND_BASE_URL must be http://127.0.0.1:<port>.")
}
if (!outbox) throw new Error("resend-stand-in: BEEHILLS_TEST_OUTBOX must be set.")

const nativeFetch = globalThis.fetch
globalThis.fetch = function guardedFetch(input, init) {
  const url = new URL(typeof input === "string" || input instanceof URL ? String(input) : input.url)
  if (url.hostname.endsWith("resend.com")) {
    throw new Error("resend-stand-in: blocked a request to the real Resend API.")
  }
  return nativeFetch(input, init)
}

const server = createServer((request, response) => {
  let body = ""
  request.on("data", (chunk) => (body += chunk))
  request.on("end", () => {
    const reply = (status, json) => {
      response.writeHead(status, { "Content-Type": "application/json" })
      response.end(JSON.stringify(json))
    }
    if (request.method !== "POST" || request.url !== "/emails") return reply(404, { name: "not_found", message: "Not found" })
    let email
    try {
      email = JSON.parse(body)
    } catch {
      return reply(422, { name: "validation_error", message: "Invalid JSON" })
    }
    const to = [].concat(email.to ?? [])
    if (to.some((address) => String(address).split("@")[0].includes("+fail"))) {
      return reply(500, { statusCode: 500, name: "application_error", message: "Stand-in: simulated send failure" })
    }
    const id = `stand_in_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    appendFileSync(outbox, JSON.stringify({ id, at: new Date().toISOString(), to, subject: email.subject, html: email.html, text: email.text }) + "\n")
    reply(200, { id })
  })
})

// `next dev` runs the app in a child process that inherits NODE_OPTIONS, so
// this file loads twice; whichever process binds the port serves the outbox.
const port = Number(new URL(base).port)
server.on("error", (error) => {
  if (error.code !== "EADDRINUSE") throw error
})
server.listen(port, "127.0.0.1")
server.unref()
