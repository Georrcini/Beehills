
import "dotenv/config";

import assert from "node:assert/strict";
import { randomUUID, randomBytes, createHash } from "node:crypto";

import { prisma } from "../lib/prisma";

const BASE_URL =
  process.env.TEST_BASE_URL ?? "http://localhost:3000";

const testId = randomUUID();

const unverifiedEmail =
  `stage10-resend-${testId}@example.invalid`;

const verifiedEmail =
  `stage10-verified-${testId}@example.invalid`;

const nonexistentEmail =
  `stage10-missing-${testId}@example.invalid`;

const createdUserIds: string[] = [];
const testEmails = [
  unverifiedEmail,
  verifiedEmail,
  nonexistentEmail,
];

let passed = 0;
let failed = 0;

function report(name: string, success: boolean, detail?: string) {
  if (success) {
    passed++;
    console.log(`PASS: ${name}`);
  } else {
    failed++;
    console.error(`FAIL: ${name}`, detail ?? "");
  }
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

async function createTestUser(
  email: string,
  emailVerified: Date | null,
) {
  const user = await prisma.user.create({
    data: {
      name: "Stage 10 Resend Test",
      email,
      emailNormalized: email,
      emailVerified,
      passwordHash: null,
      status: "ACTIVE",
    },
    select: { id: true },
  });

  createdUserIds.push(user.id);
  return user;
}

async function postResend(email: string) {
  return fetch(`${BASE_URL}/api/resend-verification`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email }),
  });
}

async function main() {
  console.log("\n========================================");
  console.log("BEEHILLS STAGE 10 RESEND TESTS");
  console.log("========================================");
  console.log(`API: ${BASE_URL}`);
  console.log("Database: configured development DATABASE_URL");
  console.log("Resend: deliberately invalid API key");
  console.log("Test accounts are temporary.\n");

  const health = await fetch(BASE_URL);

  assert.equal(
    health.ok,
    true,
    "Development server is not responding successfully.",
  );

  // Create an unverified account.
  const unverifiedUser = await createTestUser(
    unverifiedEmail,
    null,
  );

  // Create an already-verified account.
  await createTestUser(
    verifiedEmail,
    new Date(),
  );

  // Seed two old tokens for the unverified account:
  // one unconsumed and one already consumed.
  const oldUnconsumedRawToken = randomBytes(32).toString("hex");
  const oldConsumedRawToken = randomBytes(32).toString("hex");

  const oldUnconsumedHash = hashToken(oldUnconsumedRawToken);
  const oldConsumedHash = hashToken(oldConsumedRawToken);

  await prisma.emailVerificationToken.createMany({
    data: [
      {
        identifier: unverifiedEmail,
        tokenHash: oldUnconsumedHash,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        consumedAt: null,
      },
      {
        identifier: unverifiedEmail,
        tokenHash: oldConsumedHash,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        consumedAt: new Date(),
      },
    ],
  });

  // 1. Resend for an eligible unverified account.
  const resendResponse = await postResend(unverifiedEmail);
  const resendBody = await resendResponse.json();

  report(
    "Eligible account receives generic HTTP 200 response",
    resendResponse.status === 200 &&
      resendBody.success === true &&
      typeof resendBody.message === "string",
    JSON.stringify({ status: resendResponse.status, body: resendBody }),
  );

  // 2. Confirm previous unconsumed token was invalidated.
  const oldUnconsumed = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash: oldUnconsumedHash },
  });

  report(
    "Previous unconsumed token is invalidated",
    oldUnconsumed === null,
  );

  // 3. Confirm previously consumed token remains unchanged.
  const oldConsumed = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash: oldConsumedHash },
  });

  report(
    "Previously consumed token is retained",
    oldConsumed !== null && oldConsumed.consumedAt !== null,
  );

  // 4. Confirm one new token exists.
  const tokens = await prisma.emailVerificationToken.findMany({
    where: {
      identifier: unverifiedEmail,
    },
  });

  const newTokens = tokens.filter(
    (token) =>
      token.tokenHash !== oldConsumedHash &&
      token.tokenHash !== oldUnconsumedHash,
  );

  const newToken = newTokens[0];

  report(
    "Exactly one new verification token is created",
    newTokens.length === 1,
  );

  // 5. Confirm stored token is a SHA-256 hash.
  report(
    "New token is stored as a 64-character hexadecimal hash",
    !!newToken && /^[a-f0-9]{64}$/.test(newToken.tokenHash),
  );

  // 6. Confirm expiry is approximately 24 hours.
  const expiryDifference = newToken
    ? newToken.expiresAt.getTime() - Date.now()
    : 0;

  report(
    "New token expires approximately 24 hours later",
    !!newToken &&
      expiryDifference >= 23 * 60 * 60 * 1000 &&
      expiryDifference <= 24 * 60 * 60 * 1000 + 60 * 1000,
  );

  // 7. Confirm failed email delivery did not delete the account.
  const retainedUser = await prisma.user.findUnique({
    where: { id: unverifiedUser.id },
    select: { id: true, emailVerified: true },
  });

  report(
    "Account is retained after Resend authentication failure",
    !!retainedUser && retainedUser.emailVerified === null,
  );

  // 8. Confirm the new token remains after email failure.
  const retainedToken = newToken
    ? await prisma.emailVerificationToken.findUnique({
        where: { tokenHash: newToken.tokenHash },
      })
    : null;

  report(
    "New verification token is retained after email failure",
    !!retainedToken && retainedToken.consumedAt === null,
  );

  // 9. Nonexistent email must receive the same generic response.
  const missingResponse = await postResend(nonexistentEmail);
  const missingBody = await missingResponse.json();

  report(
    "Nonexistent account receives generic HTTP 200 response",
    missingResponse.status === 200 &&
      JSON.stringify(missingBody) === JSON.stringify(resendBody),
  );

  // 10. Already-verified account must receive the same response.
  const verifiedResponse = await postResend(verifiedEmail);
  const verifiedBody = await verifiedResponse.json();

  report(
    "Already-verified account receives generic HTTP 200 response",
    verifiedResponse.status === 200 &&
      JSON.stringify(verifiedBody) === JSON.stringify(resendBody),
  );

  // Confirm no token was created for the verified account.
  const verifiedTokens = await prisma.emailVerificationToken.count({
    where: { identifier: verifiedEmail },
  });

  report(
    "No new token is created for an already-verified account",
    verifiedTokens === 0,
  );

  // 11. Invalid email must be rejected.
  const invalidResponse = await postResend("not-an-email");

  report(
    "Invalid email returns HTTP 400",
    invalidResponse.status === 400,
  );

  // 12. Malformed JSON must be rejected.
  const malformedResponse = await fetch(
    `${BASE_URL}/api/resend-verification`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: "{invalid-json",
    },
  );

  report(
    "Malformed JSON returns HTTP 400",
    malformedResponse.status === 400,
  );
}

async function cleanup() {
  console.log("\nCleaning up temporary test records...");

  try {
    await prisma.$transaction(async (tx) => {
      await tx.emailVerificationToken.deleteMany({
        where: {
          identifier: { in: testEmails },
        },
      });

      if (createdUserIds.length > 0) {
        await tx.user.deleteMany({
          where: {
            id: { in: createdUserIds },
          },
        });
      }
    });

    console.log("Temporary test records cleaned up.");
  } catch (error) {
    failed++;
    console.error(
      "CLEANUP FAILED. Check the development database manually:",
      error instanceof Error ? error.name : typeof error,
    );
  }
}

async function runTests() {
  try {
    await main();
  } catch (error) {
    failed++;
    console.error("\nTest execution error:", error);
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
