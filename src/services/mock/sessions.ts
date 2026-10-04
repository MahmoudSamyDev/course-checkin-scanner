import { findAssistantById } from "./db";
import type { MockAssistant } from "./db";

/**
 * The mock server's token bookkeeping: which assistant and device a bearer token belongs to,
 * whether it has expired, which devices are revoked, and which refresh tokens are still valid
 * (they rotate on every use — SBR-15).
 */
interface AccessRecord {
  assistantId: string;
  deviceId: string;
  expired: boolean;
}
interface RefreshRecord {
  assistantId: string;
  deviceId: string;
}

const access = new Map<string, AccessRecord>();
const refresh = new Map<string, RefreshRecord>();
const spent = new Map<string, RefreshRecord>(); // already-rotated refresh tokens (replay detection)
const revokedDevices = new Set<string>(); // `${assistantId}:${deviceId}`
let counter = 0;

export function issueTokens(
  assistantId: string,
  deviceId = "unknown-device",
): { accessToken: string; refreshToken: string } {
  counter += 1;
  const accessToken = `mock-access-${assistantId}-${counter}`;
  const refreshToken = `mock-refresh-${assistantId}-${counter}`;
  access.set(accessToken, { assistantId, deviceId, expired: false });
  refresh.set(refreshToken, { assistantId, deviceId });
  return { accessToken, refreshToken };
}

export type AccessLookup =
  | { assistant: MockAssistant; deviceId: string }
  | "expired"
  | "revoked"
  | null;

/** Resolve a bearer token. `expired` → 401 (refreshable); `revoked` → 403 DEVICE_REVOKED. */
export function resolveAccessToken(token: string | null): AccessLookup {
  if (!token) return null;
  const record = access.get(token);
  if (!record) return null;
  if (revokedDevices.has(`${record.assistantId}:${record.deviceId}`)) return "revoked";
  if (record.expired) return "expired";
  const assistant = findAssistantById(record.assistantId);
  return assistant ? { assistant, deviceId: record.deviceId } : null;
}

/** Rotate: the old refresh token is spent whether or not it was valid. */
export function rotateRefreshToken(
  token: string,
):
  | { accessToken: string; refreshToken: string; assistantId: string; deviceId: string }
  | "revoked"
  | null {
  const replayed = spent.get(token);
  if (replayed) {
    // A token that was already rotated is being used again: someone copied it. Revoke the whole
    // family for that device so both the thief and the owner must sign in again (SBR-15).
    dropRefreshWhere(
      (r) => r.assistantId === replayed.assistantId && r.deviceId === replayed.deviceId,
    );
    return null;
  }

  const record = refresh.get(token);
  refresh.delete(token);
  if (!record) return null;
  spent.set(token, record);
  if (revokedDevices.has(`${record.assistantId}:${record.deviceId}`)) return "revoked";
  return { ...issueTokens(record.assistantId, record.deviceId), ...record };
}

function dropRefreshWhere(match: (r: RefreshRecord) => boolean): void {
  for (const [token, record] of refresh) if (match(record)) refresh.delete(token);
}

/** The devices an assistant has signed in from (by their issued tokens). */
export function devicesOf(assistantId: string): string[] {
  const ids = new Set<string>();
  for (const r of access.values()) if (r.assistantId === assistantId) ids.add(r.deviceId);
  for (const r of refresh.values()) if (r.assistantId === assistantId) ids.add(r.deviceId);
  return [...ids];
}

/** Changing the password or phone signs out every *other* device (SBR-14). */
export function revokeOtherDevices(assistantId: string, keepDeviceId: string): void {
  for (const deviceId of devicesOf(assistantId)) {
    if (deviceId !== keepDeviceId) {
      revokeDevice(assistantId, deviceId);
      revokeRefreshTokensForDevice(assistantId, deviceId);
    }
  }
}

/** `POST /assistant/auth/logout`: this device's refresh tokens stop working. */
export function revokeRefreshTokensForDevice(assistantId: string, deviceId: string): void {
  dropRefreshWhere((r) => r.assistantId === assistantId && r.deviceId === deviceId);
}

/** `POST /assistant/auth/logout-all`: every device. */
export function revokeRefreshTokensFor(assistantId: string): void {
  dropRefreshWhere((r) => r.assistantId === assistantId);
}

/** The owner revokes one device from the Dashboard (DSH-ASS-05): it answers DEVICE_REVOKED. */
export function revokeDevice(assistantId: string, deviceId: string): void {
  revokedDevices.add(`${assistantId}:${deviceId}`);
}

/** Dev/test switch: every issued access token now answers 401, forcing the refresh path. */
export function expireAllAccessTokens(): void {
  for (const record of access.values()) record.expired = true;
}

export function resetMockSessions(): void {
  access.clear();
  refresh.clear();
  spent.clear();
  revokedDevices.clear();
  counter = 0;
}
