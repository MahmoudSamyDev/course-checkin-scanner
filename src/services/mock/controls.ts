import { cairo } from "@/domain/cairo";

/**
 * Switches the dev panel flips (SMK-03/04). Plain mutable state — the mock is development-only
 * and single-threaded, and the panel and the adapter live in the same JS runtime.
 */
export interface MockControls {
  /** Fixed latency in ms, or `null` for the seeded 150–400 ms spread (SMK-04). */
  latencyMs: number | null;
  /** Every request fails as if the phone had no signal. */
  forceOffline: boolean;
  /** Every request answers 500 `INTERNAL`. */
  forceServerError: boolean;
  /** Added to the real clock to produce the mock server's "now" (SMK-03). */
  clockOffsetMs: number;
  /** The scanner-only second session (SAF-2610-X) is visible, so two doors can be open together. */
  secondDoor: boolean;
  /** DEV ONLY: any QR code is treated as a ticket — it is mapped to a seeded student by its content. */
  acceptAnyQr: boolean;
}

/**
 * The seed is a fixed world in October 2026 (DUMMY_DATA). With the real clock as the default, the
 * mock went stale the day those dates passed: no meeting open or upcoming, and A2's activation
 * code expired. So the mock starts at the documented demo moment — Sat 24 Oct 2026, 10:12 Cairo,
 * two doors open — and runs on from there. The dev panel's "Real clock" is still one tap away.
 */
const DEMO_MOMENT_OFFSET_MS = cairo("2026-10-24", "10:12") - Date.now();

export const defaultControls: MockControls = {
  latencyMs: null,
  forceOffline: false,
  forceServerError: false,
  clockOffsetMs: DEMO_MOMENT_OFFSET_MS,
  secondDoor: true,
  // DEV ONLY: on for a person trying the app (SD-037).
  acceptAnyQr: true,
};

export const mockControls: MockControls = { ...defaultControls };

export function resetMockControls(): void {
  Object.assign(mockControls, defaultControls);
}

/** Put the mock server's clock at a Cairo wall-clock moment (the dev panel's presets). */
export function setMockClockToCairo(date: string, time: string): void {
  mockControls.clockOffsetMs = cairo(date, time) - Date.now();
}

/** The mock server's current time. The only place the mock reads the real clock. */
export function mockNow(): number {
  return Date.now() + mockControls.clockOffsetMs;
}
