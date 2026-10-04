import * as SecureStore from "expo-secure-store";

/**
 * The only place a token is read or written (SNFR-SEC-02, B-02/B-04).
 *
 * Two short keys, never one JSON blob — SecureStore values are unreliable above ~2048 bytes
 * (SC-08). `WHEN_UNLOCKED_THIS_DEVICE_ONLY` keeps them out of backups and off other devices.
 * Tokens are never put in Redux, AsyncStorage, a log or a crash report.
 */

export const ACCESS_KEY = "scanner.access";
export const REFRESH_KEY = "scanner.refresh";

const options: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

export type TokenPair = { accessToken: string; refreshToken: string };

// The access token is read on every request; keep it in memory after the first read.
let accessCache: string | null | undefined;

export async function getAccessToken(): Promise<string | null> {
  if (accessCache === undefined) {
    accessCache = await SecureStore.getItemAsync(ACCESS_KEY, options);
  }
  return accessCache;
}

export function getRefreshToken(): Promise<string | null> {
  return SecureStore.getItemAsync(REFRESH_KEY, options);
}

export async function setTokens({ accessToken, refreshToken }: TokenPair): Promise<void> {
  await SecureStore.setItemAsync(ACCESS_KEY, accessToken, options);
  await SecureStore.setItemAsync(REFRESH_KEY, refreshToken, options);
  accessCache = accessToken;
}

export async function clearTokens(): Promise<void> {
  accessCache = null;
  await SecureStore.deleteItemAsync(ACCESS_KEY, options);
  await SecureStore.deleteItemAsync(REFRESH_KEY, options);
}

/** True when a refresh token exists — i.e. there is a session worth restoring. */
export async function hasSession(): Promise<boolean> {
  return (await getRefreshToken()) !== null;
}
