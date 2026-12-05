import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .email()
  .max(254)
  .transform((value) => value.toLowerCase());

export const loginPasswordSchema = z.string().min(1).max(128);

export const newPasswordSchema = z
  .string()
  .min(12, "Password must be at least 12 characters.")
  .max(128, "Password must be 128 characters or fewer.");

export const turnstileTokenSchema = z.string().max(4096).optional();

export const loginSchema = z
  .object({
    email: emailSchema,
    password: loginPasswordSchema,
    turnstileToken: turnstileTokenSchema,
  })
  .strict();

export const signupSchema = z
  .object({
    email: emailSchema,
    password: newPasswordSchema,
    firstName: z.string().trim().max(80).optional().default(""),
    lastName: z.string().trim().max(80).optional().default(""),
    turnstileToken: turnstileTokenSchema,
  })
  .strict();

export const emailOnlySchema = z
  .object({
    email: emailSchema,
    turnstileToken: turnstileTokenSchema,
  })
  .strict();

export const resetPasswordSchema = z
  .object({ password: newPasswordSchema })
  .strict();
