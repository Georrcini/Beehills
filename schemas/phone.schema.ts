import { z } from "zod";

/*
 * Optional Indian mobile number (Stage 8, approved). Stored in the existing
 * nullable `users.phone` TEXT column — no schema change.
 *
 * Accepted input: a 10-digit mobile number starting 6–9, optionally prefixed
 * with +91, 0091, 91 or 0, with spaces, hyphens, dots or brackets anywhere.
 * Normalised form (what is stored): "+91" followed by the 10 digits, e.g.
 * "+919876543210".
 */
export const INDIAN_MOBILE_MESSAGE =
  "Enter a valid 10-digit Indian mobile number, or leave this blank.";

export function normalizeIndianMobile(input: string): string | null {
  const compact = input.replace(/[\s\-().]/g, "");
  const match = /^(?:\+91|0091|91|0)?([6-9]\d{9})$/.exec(compact);
  return match ? `+91${match[1]}` : null;
}

/** Empty or missing → undefined; otherwise a valid number, normalised. */
export const optionalIndianMobileSchema = z
  .string()
  .trim()
  .max(20, INDIAN_MOBILE_MESSAGE)
  .refine((value) => value === "" || normalizeIndianMobile(value) !== null, {
    message: INDIAN_MOBILE_MESSAGE,
  })
  .transform((value) =>
    value === "" ? undefined : (normalizeIndianMobile(value) ?? undefined),
  )
  .optional();
