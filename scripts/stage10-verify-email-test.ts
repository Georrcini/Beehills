
import "dotenv/config";

import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";

import { prisma } from "../lib/prisma";

const BASE_URL = process.env.TEST_BASE_URL ?? "http://localhost:3000";

const testId = randomUUID().replaceAll("-", "");

const primaryEmail = `stage10-primary-${testId}@example.invalid`;
const concurrentEmail = `stage10-concurrent-${testId}@example.invalid`;

const createdUserIds: string[] = [];
const testEmails = [primaryEmail, concurrentEmail];

let passed = 0;
let failed = 0;

function logPass(name: string) {
  passed++;
  console.log(`PASS: ${name}`);
}

function logFail(name: string, error: unknown) {
  failed++;
  console.error(`FAIL: ${name}`, error);
}

function createToken() {
  const rawToken = randomBytes(32).toString("hex");

  const tokenHash = createHash("sha256")
    .update(rawToken)
    .digest("hex");

  return { rawToken, tokenHash };
}

async function createTestUser(email: string) {
  const user = await prisma.user.create({
    data: {
      email,
      emailNormalized: email,
      emailVerified: null,
      status: "ACTIVE",
    },
    select: {
      id: true,
      email: true,
    },
  });

  createdUserIds.push(user.id);

  return user;
}

async function createVerificationToken(
  email: string,
  expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000),
) {
  const { rawToken, tokenHash } = createToken();

  await prisma.emailVerificationToken.create({
    data: {
      identifier: email,
      tokenHash,
      expiresAt,
    },
  });

  return { rawToken, tokenHash };
}

async function getVerification(
  token: string,
  email: string,
) {
  const url = new URL("/api/verify-email", BASE_URL);

  url.searchParams.set("token", token);
  url.searchParams.set("email", email);

  return fetch(url);
}

async function postVerification(
  token: string,
  email: string,
) {
  return fetch(`${BASE_URL}/api/verify-email`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ token, email }),
  });
}

async function runTest(
  name: string,
  test: () => Promise<void>,
) {
  try {
    await test();
    logPass(name);
  } catch (error) {
    logFail(name, error);
  }
}

async function main() {
  console.log("\n========================================");
  console.log("BEEHILLS STAGE 10 VERIFICATION TESTS");
  console.log("========================================");
  console.log(`API: ${BASE_URL}`);
  console.log("Database: configured development DATABASE_URL");
  console.log("Test accounts are temporary.\n");

  // Confirm the local API is available before creating records.
  const healthCheck = await fetch(BASE_URL);

  if (!healthCheck.ok) {
    throw new Error(
      `Development server is not responding correctly: ${healthCheck.status}`,
    );
  }

  const primaryUser = await createTestUser(primaryEmail);
  const concurrentUser = await createTestUser(concurrentEmail);

  // 1. GET valid token must not consume it.
  const validToken = await createVerificationToken(primaryUser.email);

  await runTest("GET valid token returns 200 without consuming token", async () => {
    const response = await getVerification(
      validToken.rawToken,
      primaryUser.email,
    );

    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.valid, true);

    const storedToken =
      await prisma.emailVerificationToken.findUnique({
        where: { tokenHash: validToken.tokenHash },
      });

    assert.ok(storedToken);
    assert.equal(storedToken.consumedAt, null);
  });

  // 2. POST valid token must verify the account.
  await runTest("POST valid token verifies email successfully", async () => {
    const response = await postVerification(
      validToken.rawToken,
      primaryUser.email,
    );

    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.code, "EMAIL_VERIFIED");

    const user = await prisma.user.findUnique({
      where: { id: primaryUser.id },
    });

    const token = await prisma.emailVerificationToken.findUnique({
      where: { tokenHash: validToken.tokenHash },
    });

    assert.ok(user?.emailVerified);
    assert.ok(token?.consumedAt);
  });

  // 3. Reusing a consumed token must fail.
  await runTest("Reusing consumed token is rejected", async () => {
    const response = await postVerification(
      validToken.rawToken,
      primaryUser.email,
    );

    assert.equal(response.status, 404);
  });

  // 4. Expired token must fail.
  const expiredToken = await createVerificationToken(
    primaryUser.email,
    new Date(Date.now() - 60 * 1000),
  );

  await runTest("Expired token is rejected", async () => {
    const response = await postVerification(
      expiredToken.rawToken,
      primaryUser.email,
    );

    assert.equal(response.status, 404);

    const storedToken =
      await prisma.emailVerificationToken.findUnique({
        where: { tokenHash: expiredToken.tokenHash },
      });

    assert.equal(storedToken?.consumedAt, null);
  });

  // 5. Incorrect email must fail.
  const wrongEmailToken = await createVerificationToken(
    primaryUser.email,
  );

  await runTest("Incorrect email is rejected", async () => {
    const response = await postVerification(
      wrongEmailToken.rawToken,
      `wrong-${testId}@example.invalid`,
    );

    assert.equal(response.status, 404);

    const storedToken =
      await prisma.emailVerificationToken.findUnique({
        where: { tokenHash: wrongEmailToken.tokenHash },
      });

    assert.equal(storedToken?.consumedAt, null);
  });

  // 6. Malformed JSON must return 400.
  await runTest("Malformed JSON returns 400", async () => {
    const response = await fetch(
      `${BASE_URL}/api/verify-email`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: "{ invalid json",
      },
    );

    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.code, "INVALID_REQUEST");
  });

  // 7. Simultaneous requests must not both succeed.
  const concurrentToken = await createVerificationToken(
    concurrentUser.email,
  );

  await runTest(
    "Two simultaneous requests produce exactly one successful verification",
    async () => {
      const responses = await Promise.all([
        postVerification(
          concurrentToken.rawToken,
          concurrentUser.email,
        ),
        postVerification(
          concurrentToken.rawToken,
          concurrentUser.email,
        ),
      ]);

      const statuses = responses.map((response) => response.status);

      assert.equal(
        statuses.filter((status) => status === 200).length,
        1,
        `Expected one 200 response, received: ${statuses.join(", ")}`,
      );

      assert.equal(
        statuses.filter((status) => status === 404).length,
        1,
        `Expected one 404 response, received: ${statuses.join(", ")}`,
      );

      const user = await prisma.user.findUnique({
        where: { id: concurrentUser.id },
      });

      const token = await prisma.emailVerificationToken.findUnique({
        where: { tokenHash: concurrentToken.tokenHash },
      });

      assert.ok(user?.emailVerified);
      assert.ok(token?.consumedAt);
    },
  );
}

async function cleanup() {
  console.log("\nCleaning up temporary test records...");

  try {
    await prisma.emailVerificationToken.deleteMany({
      where: {
        identifier: {
          in: testEmails,
        },
      },
    });

    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({
        where: {
          id: {
            in: createdUserIds,
          },
        },
      });
    }

    console.log("Temporary test records cleaned up.");
  } catch (error) {
    console.error(
      "WARNING: Test cleanup failed. Inspect the development database.",
      error instanceof Error ? error.name : typeof error,
    );
  }
}


async function runTests() {
  try {
    await main();
  } catch (error) {
    console.error("\nTest execution error:", error);
    failed++;
  } finally {
    await cleanup();
    await prisma.$disconnect();

    console.log("\n========================================");
    console.log(`PASSED: ${passed}`);
    console.log(`FAILED: ${failed}`);
    console.log("========================================\n");

    if (failed > 0) {
      process.exitCode = 1;
    }
  }
}

void runTests();

