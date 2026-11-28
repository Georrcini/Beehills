import { z } from "zod";

import { optionalIndianMobileSchema } from "@/schemas/phone.schema";

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(100, "Name is too long"),

  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .max(254, "Email address is too long"),

  password: z
    .string()
    .min(8, "Password must contain at least 8 characters")
    .max(128, "Password is too long"),

  // Optional Indian mobile (Stage 8) — normalised to "+91XXXXXXXXXX".
  phone: optionalIndianMobileSchema,
});

export type RegisterInput = z.infer<typeof registerSchema>;
