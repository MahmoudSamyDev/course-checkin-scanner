/**
 * Egyptian mobile numbers. The assistant types `01XXXXXXXXX`; the API takes E.164
 * `+201XXXXXXXXX` (SCN-AUTH-01). Pure, tested, shared by the forms and the mock.
 */

const ARABIC_INDIC = "٠١٢٣٤٥٦٧٨٩";
const EASTERN_ARABIC_INDIC = "۰۱۲۳۴۵۶۷۸۹"; // Persian/Urdu digits some keyboards emit

/** Latin digits for any digit script; everything that is not a digit or `+` is dropped. */
function toLatinDigits(input: string): string {
  let out = "";
  for (const ch of input) {
    const a = ARABIC_INDIC.indexOf(ch);
    const e = EASTERN_ARABIC_INDIC.indexOf(ch);
    if (a >= 0) out += String(a);
    else if (e >= 0) out += String(e);
    else if ((ch >= "0" && ch <= "9") || ch === "+") out += ch;
  }
  return out;
}

const NATIONAL = /^01[0125]\d{8}$/;

/**
 * Whatever the assistant typed or pasted → the national form `01XXXXXXXXX`, or `null` when it
 * is not an Egyptian mobile number. Accepts spaces, dashes, `+20`, `0020`, `20`, and
 * Arabic-Indic digits.
 */
export function normalizePhone(input: string): string | null {
  let digits = toLatinDigits(input);

  if (digits.startsWith("+")) digits = digits.slice(1);
  else if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.includes("+")) return null;

  if (digits.startsWith("20") && digits.length === 12) digits = `0${digits.slice(2)}`;
  else if (digits.length === 10 && digits.startsWith("1")) digits = `0${digits}`; // typed after "+20"

  return NATIONAL.test(digits) ? digits : null;
}

export function isValidEgyptianMobile(input: string): boolean {
  return normalizePhone(input) !== null;
}

/** `01012345678` → `+201012345678` (the API's wire format). */
export function toE164(national: string): string {
  return `+20${national.slice(1)}`;
}

/** `+201012345678` → `01012345678`; `null` if it is not an Egyptian mobile. */
export function fromE164(e164: string): string | null {
  return normalizePhone(e164);
}

/** `01012345678` → `010 1234 5678`, for display (always rendered LTR). */
export function formatPhone(national: string): string {
  return `${national.slice(0, 3)} ${national.slice(3, 7)} ${national.slice(7)}`;
}
