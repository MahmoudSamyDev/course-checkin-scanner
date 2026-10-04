import type { AxiosError } from "axios";
import { apiClient } from "@/services/apiClient";
import { setTokens } from "@/services/tokenStore";
import { setMockClockToCairo } from "./controls";
import { getFixtures, getWorld } from "./db";
import { FIXTURE_DOOR } from "./seed/world";

/**
 * Helpers for tests that talk to the mock through the real API client — the same path the app
 * takes. Not imported by app code, and (being outside the `__DEV__` branch) not bundled at all.
 */

export const DEVICE = {
  deviceId: "test-device-1",
  platform: "android",
  model: "Pixel",
  osVersion: "14",
  appVersion: "1.0.0",
};

export interface Reply<T = any> {
  status: number;
  body: T;
}

export async function call<T = any>(
  method: "get" | "post" | "patch",
  url: string,
  data?: unknown,
): Promise<Reply<T>> {
  try {
    const body = (await apiClient.request({ method, url, data })) as unknown as T;
    return { status: 200, body };
  } catch (e) {
    const err = e as AxiosError<T>;
    return { status: err.response?.status ?? 0, body: (err.response?.data ?? {}) as T };
  }
}

/** Sign in as the activated assistant (A1, Sara) and store the tokens like the app does. */
export async function signInAsSara(deviceId = DEVICE.deviceId) {
  const { body } = await call("post", "/assistant/auth/login", {
    phone: "+201000000001",
    password: "scanner-demo",
    device: { ...DEVICE, deviceId },
  });
  await setTokens({ accessToken: body.data.accessToken, refreshToken: body.data.refreshToken });
  return body.data;
}

/** The documented demo moment: Sat 24 Oct 2026, 10:12 Cairo — two doors open, 8 of 13 arrived. */
export function atDemoMoment() {
  setMockClockToCairo("2026-10-24", "10:12");
}

export const at = (time: string, date = "2026-10-24") => setMockClockToCairo(date, time);

export const fixture = (key: string) => getFixtures()[key].payload;

export const ETB_DOOR = FIXTURE_DOOR;
export const SAF_DOOR = "mtg-SAF-2610-X-1";

export const bookingIdOf = (reference: string): string =>
  getWorld().bookings.find((b) => b.reference === reference)!.id;

let scanSeq = 0;
export const scanId = () => `scan-${(scanSeq += 1)}`;

export const confirm = (payload: string, meetingId = ETB_DOOR, clientScanId = scanId()) =>
  call("post", "/checkin/confirm", { payload, meetingId, clientScanId, deviceId: DEVICE.deviceId });
