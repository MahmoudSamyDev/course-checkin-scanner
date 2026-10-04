/**
 * The only sanctioned logger. Development builds only, and callers pass method + path at most:
 * never a body, a header, a token, a QR payload, a phone number or a name (SNFR-PRIV-02).
 * `console.*` anywhere else is a lint error.
 */
export function devLog(message: string): void {
  if (__DEV__) {
    console.log(message);
  }
}
