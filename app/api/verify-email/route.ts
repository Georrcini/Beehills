
import { NextResponse, connection } from "next/server";
import { createHash } from "node:crypto";

import { prisma } from "@/lib/prisma";

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "Referrer-Policy": "no-referrer",
};

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
) {
  return NextResponse.json(body, {
    status,
    headers: NO_CACHE_HEADERS,
  });
}

function normalizeVerificationInput(
  token: unknown,
  email: unknown,
) {
  if (
    typeof token !== "string" ||
    !/^[a-f0-9]{64}$/i.test(token) ||
    typeof email !== "string"
  ) {
    return null;
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (
    !normalizedEmail ||
    normalizedEmail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
  ) {
    return null;
  }

  return {
    tokenHash: createHash("sha256")
      .update(token)
      .digest("hex"),
    email: normalizedEmail,
  };
}

/*
 * GET:
 * Validate the verification link without changing the database.
 * Opening an email link must never consume the token.
 */
export async function GET(request: Request) {
  await connection();

  try {
    const { searchParams } = new URL(request.url);

    const input = normalizeVerificationInput(
      searchParams.get("token"),
      searchParams.get("email"),
    );

    if (!input) {
      return jsonResponse(
        {
          valid: false,
          code: "INVALID_OR_EXPIRED_TOKEN",
          message: "This verification link is invalid or has expired.",
        },
        400,
      );
    }

    const verificationToken =
      await prisma.emailVerificationToken.findUnique({
        where: {
          tokenHash: input.tokenHash,
        },
      });

    const now = new Date();

    if (
      !verificationToken ||
      verificationToken.identifier.trim().toLowerCase() !== input.email ||
      verificationToken.consumedAt !== null ||
      verificationToken.expiresAt <= now
    ) {
      return jsonResponse(
        {
          valid: false,
          code: "INVALID_OR_EXPIRED_TOKEN",
          message: "This verification link is invalid or has expired.",
        },
        404,
      );
    }

    const user = await prisma.user.findUnique({
      where: {
        emailNormalized: input.email,
      },
      select: {
        id: true,
        emailVerified: true,
      },
    });

    if (!user) {
      return jsonResponse(
        {
          valid: false,
          code: "INVALID_OR_EXPIRED_TOKEN",
          message: "This verification link is invalid or has expired.",
        },
        404,
      );
    }

    if (user.emailVerified) {
      return jsonResponse(
        {
          valid: false,
          code: "ALREADY_VERIFIED",
          message: "This email address has already been verified.",
        },
        409,
      );
    }

    return jsonResponse(
      {
        valid: true,
        message: "Your email is ready to be verified.",
      },
      200,
    );
  } catch (error) {
    console.error(
      "Email verification link validation error:",
      error instanceof Error ? error.name : typeof error,
    );

    return jsonResponse(
      {
        valid: false,
        code: "VERIFICATION_FAILED",
        message: "We could not validate this verification link.",
      },
      500,
    );
  }
}

/*
 * POST:
 * Consume the token and verify the user's email atomically.
 */
export async function POST(request: Request) {
  await connection();

  // Keep the validated email available to the outer catch block.
  let verificationEmail: string | null = null;

  try {
    let body: unknown;

    // Handle malformed JSON separately from unexpected server errors.
    try {
      body = await request.json();
    } catch {
      return jsonResponse(
        {
          success: false,
          code: "INVALID_REQUEST",
          message: "Invalid verification request.",
        },
        400,
      );
    }

    // Validate the parsed JSON body before accessing its properties.
    if (
      typeof body !== "object" ||
      body === null ||
      Array.isArray(body)
    ) {
      return jsonResponse(
        {
          success: false,
          code: "INVALID_REQUEST",
          message: "Invalid verification request.",
        },
        400,
      );
    }

    const requestBody = body as Record<string, unknown>;

    const input = normalizeVerificationInput(
      requestBody.token,
      requestBody.email,
    );

    if (!input) {
      return jsonResponse(
        {
          success: false,
          code: "INVALID_OR_EXPIRED_TOKEN",
          message: "This verification link is invalid or has expired.",
        },
        400,
      );
    }

    // Save the normalized email for concurrency recovery.
    verificationEmail = input.email;

    const now = new Date();

    const result = await prisma.$transaction(async (tx) => {
      const verificationToken =
        await tx.emailVerificationToken.findUnique({
          where: {
            tokenHash: input.tokenHash,
          },
        });

      if (
        !verificationToken ||
        verificationToken.identifier.trim().toLowerCase() !== input.email ||
        verificationToken.consumedAt !== null ||
        verificationToken.expiresAt <= now
      ) {
        return "INVALID" as const;
      }

      const user = await tx.user.findUnique({
        where: {
          emailNormalized: input.email,
        },
        select: {
          id: true,
          emailVerified: true,
        },
      });

      if (!user) {
        return "INVALID" as const;
      }

      if (user.emailVerified) {
        return "ALREADY_VERIFIED" as const;
      }

      // Consume the token only if it is still valid and unused.
      const consumed = await tx.emailVerificationToken.updateMany({
        where: {
          id: verificationToken.id,
          tokenHash: input.tokenHash,
          identifier: verificationToken.identifier,
          consumedAt: null,
          expiresAt: {
            gt: now,
          },
        },
        data: {
          consumedAt: now,
        },
      });

      if (consumed.count !== 1) {
        return "INVALID" as const;
      }

      /*
       * Use updateMany so concurrent requests cannot overwrite
       * an already-verified user.
       */
      const updatedUser = await tx.user.updateMany({
        where: {
          id: user.id,
          emailVerified: null,
        },
        data: {
          emailVerified: now,
        },
      });

      if (updatedUser.count !== 1) {
        /*
         * Throwing rolls back token consumption.
         * The outer catch checks the final user state.
         */
        throw new Error("EMAIL_VERIFICATION_CONCURRENT_UPDATE");
      }

      return "SUCCESS" as const;
    });

    if (result === "SUCCESS") {
      return jsonResponse(
        {
          success: true,
          code: "EMAIL_VERIFIED",
          message: "Your email address has been verified successfully.",
        },
        200,
      );
    }

    if (result === "ALREADY_VERIFIED") {
      return jsonResponse(
        {
          success: false,
          code: "ALREADY_VERIFIED",
          message: "This email address has already been verified.",
        },
        409,
      );
    }

    return jsonResponse(
      {
        success: false,
        code: "INVALID_OR_EXPIRED_TOKEN",
        message: "This verification link is invalid or has expired.",
      },
      404,
    );
  } catch (error) {
    /*
     * A concurrent request may have verified the user after
     * our initial lookup. The transaction rolls back first,
     * so token consumption is not committed in this case.
     */
    if (
      error instanceof Error &&
      error.message === "EMAIL_VERIFICATION_CONCURRENT_UPDATE"
    ) {
      try {
        if (verificationEmail) {
          const user = await prisma.user.findUnique({
            where: {
              emailNormalized: verificationEmail,
            },
            select: {
              emailVerified: true,
            },
          });

          if (user?.emailVerified) {
            return jsonResponse(
              {
                success: false,
                code: "ALREADY_VERIFIED",
                message: "This email address has already been verified.",
              },
              409,
            );
          }
        }
      } catch (verificationCheckError) {
        console.error(
          "Concurrent email verification check error:",
          verificationCheckError instanceof Error
            ? verificationCheckError.name
            : typeof verificationCheckError,
        );
      }

      return jsonResponse(
        {
          success: false,
          code: "VERIFICATION_FAILED",
          message: "We could not complete email verification. Please try again.",
        },
        500,
      );
    }

    console.error(
      "Email verification error:",
      error instanceof Error ? error.name : typeof error,
    );

    return jsonResponse(
      {
        success: false,
        code: "VERIFICATION_FAILED",
        message: "We could not complete email verification. Please try again.",
      },
      500,
    );
  }
}
