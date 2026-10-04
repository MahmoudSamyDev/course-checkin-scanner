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
}

export const defaultControls: MockControls = {
  latencyMs: null,
  forceOffline: false,
  forceServerError: false,
  clockOffsetMs: 0,
};

export const mockControls: MockControls = { ...defaultControls };

export function resetMockControls(): void {
  Object.assign(mockControls, defaultControls);
}

/** The mock server's current time. The only place the mock reads the real clock. */
export function mockNow(): number {
  return Date.now() + mockControls.clockOffsetMs;
}
