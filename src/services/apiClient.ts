import { create } from "axios";
import Constants from "expo-constants";
import queryString from "query-string";
import { env } from "@/config/env";
import { devLog } from "./devLog";
import { syncServerTime } from "./serverClock";
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from "./tokenStore";

/**
 * The one axios instance. Bearer auth (not cookies — SRS §7.2), `X-Client` identity on every
 * request, single-flight token refresh. Logging is `__DEV__` only and never includes a body,
 * a header, a query string or a token (SNFR-PRIV-02).
 */

const CLIENT_HEADERS = {
  "X-Client": "scanner",
  "X-Client-Version": Constants.expoConfig?.version ?? "0.0.0",
};

export const apiClient = create({
  baseURL: env.API_URL,
  timeout: env.API_TIMEOUT,
  headers: CLIENT_HEADERS,
  paramsSerializer: (params) => queryString.stringify(params),
});

// A separate instance for the refresh call — no 401 interceptor, so it can never recurse.
const refreshClient = create({
  baseURL: env.API_URL,
  timeout: env.API_TIMEOUT,
  headers: CLIENT_HEADERS,
});

// Mock transport (development only). Both conditions are compile-time constants, so a release
// build drops this branch and the whole mock module with it (SMK-06, verified in S10).
if (__DEV__ && process.env.EXPO_PUBLIC_API_MOCKING === "true") {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { installMockAdapter } = require("./mock") as typeof import("./mock");
  installMockAdapter(apiClient);
  installMockAdapter(refreshClient);
}

type UnauthorizedCallback = () => void;
let onUnauthorized: UnauthorizedCallback | undefined;

/** Register once at startup: reset client state when the session can no longer be refreshed. */
export function setOnUnauthorized(callback: UnauthorizedCallback): void {
  onUnauthorized = callback;
}

// Concurrent 401s share one refresh attempt (the refresh token rotates on every use — SBR-15).
let refreshPromise: Promise<string | null> | null = null;

async function attemptTokenRefresh(): Promise<string | null> {
  try {
    const refreshToken = await getRefreshToken();
    if (!refreshToken) return null;

    const res = await refreshClient.post<{
      data?: { accessToken?: string; refreshToken?: string };
    }>("/assistant/auth/refresh", { refreshToken });

    const pair = res.data?.data;
    if (!pair?.accessToken || !pair.refreshToken) return null;

    await setTokens({ accessToken: pair.accessToken, refreshToken: pair.refreshToken });
    return pair.accessToken;
  } catch {
    return null;
  }
}

apiClient.interceptors.request.use(async (config) => {
  const token = await getAccessToken();
  if (token) config.headers.set("Authorization", `Bearer ${token}`);

  devLog(`[api] ${String(config.method ?? "get").toUpperCase()} ${config.url ?? ""}`);
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    // Every response carries `serverTime`; it keeps the countdowns honest (SCN-GEN-08).
    syncServerTime((response.data as { serverTime?: unknown } | null)?.serverTime);
    return response.data;
  },
  async (error) => {
    const original = error?.config;

    devLog(`[api] ${error?.response?.status ?? error?.code ?? "error"} ${original?.url ?? ""}`);

    // Public endpoints (login) answer 401 for bad credentials and must propagate normally,
    // so only requests that carried a bearer token are refreshed and retried.
    const hadToken = !!original?.headers?.get?.("Authorization");
    if (error?.response?.status === 401 && hadToken && !original._retry) {
      original._retry = true;

      refreshPromise ??= attemptTokenRefresh().finally(() => {
        refreshPromise = null;
      });
      const newToken = await refreshPromise;

      if (newToken) {
        original.headers.set("Authorization", `Bearer ${newToken}`);
        return apiClient(original);
      }

      await clearTokens();
      onUnauthorized?.();
    }

    return Promise.reject(error);
  },
);

export default apiClient;
