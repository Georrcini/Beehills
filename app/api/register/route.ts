
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";

import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/schemas/register.schema";
import { sendEmail } from "@/lib/email";

const VERIFICATION_TOKEN_EXPIRY_HOURS = 24;

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();

    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          message: "Invalid registration details.",
          errors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const name = parsed.data.name;
    const email = parsed.data.email.toLowerCase();
    const emailNormalized = email;
    const password = parsed.data.password;
    const phone = parsed.data.phone ?? null;

    const existingUser = await prisma.user.findUnique({
      where: { emailNormalized },
      select: { id: true },
    });

    if (existingUser) {
      return NextResponse.json(
        { message: "Unable to register with these details." },
        { status: 409 },
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256")
      .update(rawToken)
      .digest("hex");

    const expiresAt = new Date(
      Date.now() + VERIFICATION_TOKEN_EXPIRY_HOURS * 60 * 60 * 1000,
    );

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          name,
          email,
          emailNormalized,
          phone,
          passwordHash,
          emailVerified: null,
          status: "ACTIVE",
        },
        select: {
          email: true,
        },
      });

      await tx.emailVerificationToken.create({
        data: {
          identifier: createdUser.email,
          tokenHash,
          expiresAt,
        },
      });

      return createdUser;
    });

    try {
      const appUrl = process.env.AUTH_URL ?? process.env.NEXTAUTH_URL;

      if (!appUrl) {
        throw new Error("Application URL is not configured.");
      }

      const verificationUrl = new URL("/verify-email", appUrl);

      verificationUrl.searchParams.set("token", rawToken);
      verificationUrl.searchParams.set("email", user.email);

      await sendEmail({
        to: user.email,
        subject: "Verify your BeeHills account",
        html: `
          <h2>Welcome to BeeHills!</h2>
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
      // Keep the account and verification token.
      // The user can request another verification email.
      // Never expose provider errors or account details.
      console.error(
        "Registration verification email failed:",
        emailError instanceof Error ? emailError.name : typeof emailError,
      );
    }

    return NextResponse.json(
      {
        message:
          "Registration successful. Please check your email for the verification link. If you do not receive it, you can request another verification email.",
      },
      { status: 201 },
    );
  } catch (error) {
    // Log only safe error metadata, never database arguments or credentials.
    console.error(
      "Registration error:",
      error instanceof Error ? error.name : typeof error,
      typeof error === "object" && error !== null && "code" in error
        ? String((error as { code: unknown }).code)
        : "",
    );

    return NextResponse.json(
      { message: "Registration could not be completed." },
      { status: 500 },
    );
  }
}
