/**
 * The only module allowed to read the device clock (ESLint forbids `Date.now()` and
 * `new Date()` elsewhere). The device clock is user-settable, so it never decides anything
 * (SCN-GEN-08, SBR-02/03): every countdown and "arrived at" uses `now()` here, which is the
 * device clock corrected by the offset the server last told us about.
 */

let offsetMs = 0;
let synced = false;

/** Server time, as best we know it, in epoch milliseconds. */
export function now(): number {
  return Date.now() + offsetMs;
}

/** Record `serverTime` (ISO-8601) from a response. Garbage is ignored, never thrown on. */
export function syncServerTime(serverTime: unknown, receivedAt: number = Date.now()): void {
  if (typeof serverTime !== "string") return;
  const parsed = Date.parse(serverTime);
  if (Number.isNaN(parsed)) return;
  offsetMs = parsed - receivedAt;
  synced = true;
}

/** `serverTime − deviceTime`, in ms. Exposed for diagnostics (Help → diagnostics). */
export function getOffsetMs(): number {
  return offsetMs;
}

/** False until the first successful response — countdowns should not claim certainty before. */
export function hasSynced(): boolean {
  return synced;
}

/** Test helper. */
export function resetServerClock(): void {
  offsetMs = 0;
  synced = false;
}
