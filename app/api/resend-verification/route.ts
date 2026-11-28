
import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";

import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/schemas/register.schema";
import { sendEmail } from "@/lib/email";

const VERIFICATION_TOKEN_EXPIRY_HOURS = 24;

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "Referrer-Policy": "no-referrer",
};

const GENERIC_RESPONSE = {
  success: true,
  message:
    "If an eligible account exists, a verification email will be sent.",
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

export async function POST(request: Request) {
  try {
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return jsonResponse(
        { message: "Invalid request body." },
        400,
      );
    }

    if (
      typeof body !== "object" ||
      body === null ||
      Array.isArray(body) ||
      !("email" in body)
    ) {
      return jsonResponse(
        { message: "Invalid email address." },
        400,
      );
    }

    const parsedEmail = registerSchema.shape.email.safeParse(
      body.email,
    );

    if (!parsedEmail.success) {
      return jsonResponse(
        { message: "Invalid email address." },
        400,
      );
    }

    const emailNormalized = parsedEmail.data.toLowerCase();

    const appUrl = process.env.AUTH_URL ?? process.env.NEXTAUTH_URL;

    if (!appUrl) {
      console.error("Resend verification: application URL is missing.");

      return jsonResponse(GENERIC_RESPONSE, 200);
    }

    const user = await prisma.user.findUnique({
      where: { emailNormalized },
      select: {
        email: true,
        emailVerified: true,
      },
    });

    // Do not disclose whether an account exists or is already verified.
    if (!user || user.emailVerified !== null) {
      return jsonResponse(GENERIC_RESPONSE, 200);
    }

    const rawToken = randomBytes(32).toString("hex");

    const tokenHash = createHash("sha256")
      .update(rawToken)
      .digest("hex");

    const expiresAt = new Date(
      Date.now() +
        VERIFICATION_TOKEN_EXPIRY_HOURS * 60 * 60 * 1000,
    );

    // Replace previous unconsumed tokens and create the new token.
    await prisma.$transaction(async (tx) => {
      await tx.emailVerificationToken.deleteMany({
        where: {
          identifier: user.email,
          consumedAt: null,
        },
      });

      await tx.emailVerificationToken.create({
        data: {
          identifier: user.email,
          tokenHash,
          expiresAt,
        },
      });
    });

    const verificationUrl = new URL("/verify-email", appUrl);

    verificationUrl.searchParams.set("token", rawToken);
    verificationUrl.searchParams.set("email", user.email);

    try {
      await sendEmail({
        to: user.email,
        subject: "Verify your BeeHills account",
        html: `
          <h2>Verify your BeeHills account</h2>
          <p>Please verify your email address to activate your account.</p>
          <p>
            <a href="${verificationUrl.toString()}">
              Verify my email
            </a>
          </p>
          <p>This link expires in 24 hours.</p>
        `,
        text: `Verify your BeeHills account using this link: ${verificationUrl.toString()}`,
      });
    } catch (emailError) {
      // Keep the account and token so the user can request another email.
      // Do not expose provider errors or account details in the response.
      console.error(
        "Resend verification email failed:",
        emailError instanceof Error ? emailError.name : typeof emailError,
      );
    }

    return jsonResponse(GENERIC_RESPONSE, 200);
  } catch (error) {
    console.error(
      "Resend verification endpoint error:",
      error instanceof Error ? error.name : typeof error,
      typeof error === "object" && error !== null && "code" in error
        ? String((error as { code: unknown }).code)
        : "",
    );

    return jsonResponse(
      { message: "Unable to process your request." },
      500,
    );
  }
}
