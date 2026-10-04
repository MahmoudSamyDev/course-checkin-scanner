/**
 * The scan window (SBR-02/03, SCN-HOME-02, SRS §13.2). Pure functions: they take the time they
 * are asked about, never read a clock, so the app, the mock and the tests agree — and the
 * *server* stays the authority on whether a scan is accepted. The UI only explains.
 */

export type WindowState = "OPENS_IN" | "OPEN" | "CLOSING_SOON" | "CLOSED";

/** Below this the gauge says "closes in …" without the reassuring "open" (DUMMY_DATA §6.3). */
export const CLOSING_SOON_MS = 15 * 60 * 1000;

export const DEFAULT_OPENS_BEFORE_MINUTES = 60; // SDR-03
export const DEFAULT_CLOSES_AFTER_MINUTES = 30;

export interface ScanWindow {
  opensAt: number; // epoch ms
  closesAt: number;
}

/** `startsAt − opensBefore` … `endsAt + closesAfter` (SBR-02). */
export function computeWindow(
  startsAt: number,
  endsAt: number,
  opensBeforeMinutes: number = DEFAULT_OPENS_BEFORE_MINUTES,
  closesAfterMinutes: number = DEFAULT_CLOSES_AFTER_MINUTES,
): ScanWindow {
  return {
    opensAt: startsAt - opensBeforeMinutes * 60_000,
    closesAt: endsAt + closesAfterMinutes * 60_000,
  };
}

/** Opens at `opensAt` exactly; closed from `closesAt` exactly (09:00 opens, 14:30 closes). */
export function getWindowState(now: number, { opensAt, closesAt }: ScanWindow): WindowState {
  if (now < opensAt) return "OPENS_IN";
  if (now >= closesAt) return "CLOSED";
  return closesAt - now <= CLOSING_SOON_MS ? "CLOSING_SOON" : "OPEN";
}

/** Where "now" sits on the opens → closes line, 0…1 (the gauge's marker). */
export function windowProgress(now: number, { opensAt, closesAt }: ScanWindow): number {
  if (closesAt <= opensAt) return now >= closesAt ? 1 : 0;
  return Math.min(1, Math.max(0, (now - opensAt) / (closesAt - opensAt)));
}

/** Scanning is possible in these two states. Never a substitute for the server's answer. */
export function isScanOpen(state: WindowState): boolean {
  return state === "OPEN" || state === "CLOSING_SOON";
}
