/**
 * Password rules (SCN-AUTH-03), mirrored from the server so the assistant gets immediate
 * feedback. The server is the authority; this is never the only check.
 */
export type PasswordIssue = "LENGTH" | "LETTER" | "DIGIT" | "EQUALS_PHONE" | "COMMON";

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 64;

/** A short list of obvious values (compared case-insensitively). */
const COMMON = new Set([
  "password",
  "password1",
  "password123",
  "12345678",
  "123456789",
  "1234567890",
  "11111111",
  "00000000",
  "qwerty123",
  "qwertyuiop",
  "abc12345",
  "iloveyou1",
  "admin123",
  "welcome1",
  "scanner123",
  "كلمةالمرور1",
]);

const LETTER = /[A-Za-z؀-ۿ]/;
const DIGIT = /[0-9٠-٩]/;

/** The rules the password breaks, in display order. Empty = acceptable. */
export function validatePassword(password: string, phone?: string): PasswordIssue[] {
  const issues: PasswordIssue[] = [];

  if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) issues.push("LENGTH");
  if (!LETTER.test(password)) issues.push("LETTER");
  if (!DIGIT.test(password)) issues.push("DIGIT");
  if (phone && password === phone) issues.push("EQUALS_PHONE");
  if (COMMON.has(password.toLowerCase())) issues.push("COMMON");

  return issues;
}

export const PASSWORD_RULES: readonly PasswordIssue[] = [
  "LENGTH",
  "LETTER",
  "DIGIT",
  "EQUALS_PHONE",
  "COMMON",
];
