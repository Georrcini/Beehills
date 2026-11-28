// Stage 8 — unit tests for the registration validation (no database, no server).
//   node --no-warnings tests/auth/registration-schema.test.mts
import assert from "node:assert/strict"

import { importProject, summary, test } from "../cart/harness.mjs"

const phone = (await importProject("schemas/phone.schema.ts")) as typeof import("../../schemas/phone.schema")
const server = (await importProject("schemas/register.schema.ts")) as typeof import("../../schemas/register.schema")
const form = (await importProject("schemas/register-form.schema.ts")) as typeof import("../../schemas/register-form.schema")

const valid = {
  firstName: "Asha",
  lastName: "Rao",
  email: "asha@example.test",
  phone: "",
  password: "longenough",
  confirmPassword: "longenough",
}

await test("normalizeIndianMobile accepts 10-digit 6–9 numbers with +91 / 0091 / 91 / 0 prefixes", () => {
  for (const input of ["9876543210", "+919876543210", "+91 98765 43210", "0091 98765 43210", "919876543210", "09876543210", "98765-43210", "(+91) 98765.43210"]) {
    assert.equal(phone.normalizeIndianMobile(input), "+919876543210", input)
  }
  assert.equal(phone.normalizeIndianMobile("6000000000"), "+916000000000")
})

await test("normalizeIndianMobile rejects landlines, short/long numbers, other countries and letters", () => {
  for (const input of ["5876543210", "1234567890", "987654321", "98765432101", "+1 2025550123", "+44 7700 900123", "98765abcde", "", "+91", "91987654"]) {
    assert.equal(phone.normalizeIndianMobile(input), null, input)
  }
})

await test("server schema: phone optional, blank → undefined, valid → normalised, invalid → error", () => {
  const base = { name: "Asha Rao", email: "asha@example.test", password: "longenough" }
  assert.equal(server.registerSchema.parse(base).phone, undefined)
  assert.equal(server.registerSchema.parse({ ...base, phone: "   " }).phone, undefined)
  assert.equal(server.registerSchema.parse({ ...base, phone: "+91 98765 43210" }).phone, "+919876543210")
  const bad = server.registerSchema.safeParse({ ...base, phone: "12345" })
  assert.equal(bad.success, false)
  assert.equal(bad.error?.issues[0].path[0], "phone")
})

await test("server schema keeps the existing rules (name 2–100, email, password 8–128) and drops unknown fields", () => {
  const base = { name: "Asha Rao", email: "asha@example.test", password: "longenough" }
  assert.equal(server.registerSchema.safeParse({ ...base, name: "A" }).success, false)
  assert.equal(server.registerSchema.safeParse({ ...base, email: "nope" }).success, false)
  assert.equal(server.registerSchema.safeParse({ ...base, password: "short" }).success, false)
  assert.equal(server.registerSchema.safeParse({ ...base, password: "x".repeat(129) }).success, false)
  const parsed = server.registerSchema.parse({ ...base, emailVerified: "2020-01-01", status: "SUSPENDED" })
  assert.deepEqual(Object.keys(parsed).sort(), ["email", "name", "password"])
})

await test("form: valid input → payload with joined name, no confirmation, phone only when given", () => {
  const result = form.validateRegisterForm(valid)
  assert.equal(result.ok, true)
  if (result.ok) {
    assert.deepEqual(result.payload, { name: "Asha Rao", email: "asha@example.test", password: "longenough" })
    assert.equal("confirmPassword" in result.payload, false)
  }
  const withPhone = form.validateRegisterForm({ ...valid, phone: "098765 43210", firstName: "  Asha ", lastName: " Rao " })
  assert.equal(withPhone.ok && withPhone.payload.phone, "+919876543210")
  assert.equal(withPhone.ok && withPhone.payload.name, "Asha Rao")
})

await test("form: empty submit → one message for every required field", () => {
  const result = form.validateRegisterForm({ firstName: "", lastName: "", email: "", phone: "", password: "", confirmPassword: "" })
  assert.equal(result.ok, false)
  if (!result.ok) assert.deepEqual(Object.keys(result.errors).sort(), ["confirmPassword", "email", "firstName", "lastName", "password"])
})

await test("form: mismatched passwords flagged even while other fields are invalid", () => {
  const result = form.validateRegisterForm({ ...valid, email: "bad", confirmPassword: "different1" })
  assert.equal(result.ok, false)
  if (!result.ok) {
    assert.equal(result.errors.confirmPassword, form.PASSWORDS_DIFFER_MESSAGE)
    assert.ok(result.errors.email)
  }
})

await test("form: short password, invalid phone and over-long names are rejected", () => {
  const short = form.validateRegisterForm({ ...valid, password: "short", confirmPassword: "short" })
  assert.equal(!short.ok && Boolean(short.errors.password), true)
  const badPhone = form.validateRegisterForm({ ...valid, phone: "12345" })
  assert.equal(!badPhone.ok && badPhone.errors.phone, phone.INDIAN_MOBILE_MESSAGE)
  const long = form.validateRegisterForm({ ...valid, firstName: "x".repeat(50) })
  assert.equal(!long.ok && Boolean(long.errors.firstName), true)
  // Longest allowed names still fit the server's 100-character name.
  const longest = form.validateRegisterForm({ ...valid, firstName: "x".repeat(49), lastName: "y".repeat(49) })
  assert.equal(longest.ok && server.registerSchema.safeParse(longest.payload).success, true)
})

summary()
