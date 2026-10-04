import { z } from "zod";
import { isCompleteActivationCode } from "@/domain/activation";
import { validatePassword } from "@/domain/password";
import { isValidEgyptianMobile } from "@/domain/phone";
import type { MessageKey } from "@/i18n";

/**
 * Form schemas. A schema message is an **i18n key**, never a sentence — the form translates it
 * (`t(error.message as MessageKey)`), so validation is language-blind and the copy stays in
 * the message files (SCN-GEN-02).
 */
const key = (k: MessageKey) => k;

export const phoneField = z
  .string()
  .trim()
  .min(1, key("auth.phone.required"))
  .refine(isValidEgyptianMobile, key("auth.phone.invalid"));

export const signInSchema = z.object({
  phone: phoneField,
  // Sign-in only needs *something*: password rules are for choosing one, not for entering one.
  password: z.string().min(1, key("auth.password.required")),
});
export type SignInValues = z.infer<typeof signInSchema>;

export const activateSchema = z.object({
  phone: phoneField,
  code: z.string().refine(isCompleteActivationCode, key("activate.code.incomplete")),
});
export type ActivateValues = z.infer<typeof activateSchema>;

/** The first password. The phone is needed for the "not your phone number" rule. */
export function setPasswordSchema(phone: string) {
  return z.object({
    password: z
      .string()
      .min(1, key("auth.password.required"))
      .refine((p) => validatePassword(p, phone).length === 0, key("setPassword.error.rejected")),
  });
}
export type SetPasswordValues = { password: string };
