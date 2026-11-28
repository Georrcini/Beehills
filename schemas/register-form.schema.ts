import { z } from "zod";

import { optionalIndianMobileSchema } from "@/schemas/phone.schema";

/*
 * Create account form (Stage 8) — checked in the browser before anything is
 * sent. The server re-validates with registerSchema (the authority). First and
 * last name are joined into `name` (max 100 on the server, so 49 + space + 49
 * at most). "Confirm password" never leaves the browser.
 */
export const registerFormSchema = z.object({
  firstName: z.string().trim().min(1, "Enter your first name.").max(49, "First name is too long."),
  lastName: z.string().trim().min(1, "Enter your last name.").max(49, "Last name is too long."),
  email: z
    .string()
    .trim()
    .min(1, "Enter your email address.")
    .max(254, "Email address is too long.")
    .email("Enter a valid email address."),
  phone: optionalIndianMobileSchema,
  password: z
    .string()
    .min(8, "Password must contain at least 8 characters.")
    .max(128, "Password is too long."),
  confirmPassword: z.string().min(1, "Re-enter your password."),
});

export type RegisterFormField = keyof z.input<typeof registerFormSchema>;
export type RegisterFormErrors = Partial<Record<RegisterFormField, string>>;

export const PASSWORDS_DIFFER_MESSAGE = "Passwords don't match.";

/** Validates the form. Returns the API payload, or one message per field. */
export function validateRegisterForm(values: Record<RegisterFormField, string>):
  | { ok: true; payload: { name: string; email: string; password: string; phone?: string } }
  | { ok: false; errors: RegisterFormErrors } {
  const result = registerFormSchema.safeParse(values);
  const errors: RegisterFormErrors = {};
  if (!result.success) {
    for (const [field, messages] of Object.entries(z.flattenError(result.error).fieldErrors)) {
      if (messages?.[0]) errors[field as RegisterFormField] = messages[0];
    }
  }
  // Checked alongside the other fields (an object refine would be skipped
  // while any other field is invalid).
  if (!errors.password && !errors.confirmPassword && values.password !== values.confirmPassword) {
    errors.confirmPassword = PASSWORDS_DIFFER_MESSAGE;
  }
  if (!result.success || Object.keys(errors).length > 0) return { ok: false, errors };

  const { firstName, lastName, email, phone, password } = result.data;
  return {
    ok: true,
    payload: { name: `${firstName} ${lastName}`, email, password, ...(phone ? { phone } : {}) },
  };
}
