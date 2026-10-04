/**
 * Activation codes (SCN-AUTH-02): 8 characters, Crockford base32 — digits and letters without
 * I, L, O, U. People read these off a screen or a paper, so decoding is forgiving: `O`→`0`,
 * `I`/`L`→`1`, case and separators ignored (Crockford's own rules).
 */
export const ACTIVATION_CODE_LENGTH = 8;

const VALID = /^[0-9A-HJKMNP-TV-Z]$/;

/** Clean up whatever was typed or pasted into the code field; never longer than 8. */
export function normalizeActivationCode(input: string): string {
  let out = "";
  for (const raw of input.toUpperCase()) {
    const ch = raw === "O" ? "0" : raw === "I" || raw === "L" ? "1" : raw;
    if (VALID.test(ch)) out += ch;
    if (out.length === ACTIVATION_CODE_LENGTH) break;
  }
  return out;
}

export function isCompleteActivationCode(code: string): boolean {
  return code.length === ACTIVATION_CODE_LENGTH && normalizeActivationCode(code) === code;
}
