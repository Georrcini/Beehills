// Seeds the DISPOSABLE test database for the Stage 6 browser end-to-end tests
// (catalogue, stock and verified test users). Refuses any non-local database.
//   BEEHILLS_TEST_DATABASE_URL=... node --no-warnings tests/cart-pg/seed-e2e.mts
import bcrypt from "bcryptjs"

import { connectTestDb, resetCatalogue } from "./pg-harness.mjs"

export const E2E_PASSWORD = "Stage6-test-only-pw"

const { db, close } = await connectTestDb()
try {
  await resetCatalogue(db)
  // A marker product only this database has: the browser test checks for it
  // before doing anything, to prove the server is NOT on the real database.
  await db.product.update({ where: { id: "p1" }, data: { name: "E2E Test Pillar" } })
  await db.productImage.create({ data: { productId: "p1", imageUrl: "/images/products/pillar-2x3-green-tube-stone.jpg", altText: "Test pillar", isPrimary: true } })
  const passwordHash = await bcrypt.hash(E2E_PASSWORD, 10)
  const verified = new Date()
  for (const id of ["user_1", "user_2", "user_suspended"]) {
    await db.user.update({ where: { id }, data: { passwordHash, emailVerified: verified, name: id } })
  }
  await db.user.create({ data: { id: "user_unverified", email: "unverified@example.test", emailNormalized: "unverified@example.test", passwordHash } })
  console.log("seeded e2e data")
} finally {
  await close()
}
