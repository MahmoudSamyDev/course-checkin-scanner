/**
 * How to reach the centre before anyone is signed in (sign-in, "forgot password", "your access
 * was removed"). After sign-in the number comes from `GET /assistant/me` (`centre`).
 *
 * **Placeholder.** This is the shared seed's phone (`docs/DUMMY_DATA.md` §1), not a real number.
 * It must be replaced with the centre's real number before S10 (tracked in
 * `docs/DEVICE_VERIFICATION.md`). A phone number is public by nature, so it is not a secret.
 */
export const CENTRE_PHONE = "+201000000001";
export const CENTRE_WHATSAPP = "+201000000001";

export function telUrl(phone: string): string {
  return `tel:${phone}`;
}

/** `wa.me` takes the number in international form with no `+`. */
export function whatsappUrl(phone: string): string {
  return `https://wa.me/${phone.replace(/^\+/, "")}`;
}
