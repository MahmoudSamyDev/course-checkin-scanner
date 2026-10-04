import { create } from "axios";
import Constants from "expo-constants";
import queryString from "query-string";
import { env } from "@/config/env";
import type { SessionEndReason } from "@/domain/auth";
import { devLog } from "./devLog";
import { syncServerTime } from "./serverClock";
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from "./tokenStore";

/**
 * The one axios instance. Bearer auth (not cookies — SRS §7.2), `X-Client` identity on every
 * request, single-flight token refresh, and the rules for ending a session. Logging is
 * `__DEV__` only and never includes a body, a header, a query string or a token (SNFR-PRIV-02).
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

type SessionEndedCallback = (reason: SessionEndReason) => void;
let onSessionEnded: SessionEndedCallback | undefined;

/**
 * Register once at startup. Called after the tokens are already cleared, whenever the server
 * ends the session: the refresh token was rejected (`sessionExpired`), the assistant was
 * deactivated (`inactive`) or this device was revoked (`revoked`) — SCN-AUTH-05/06, SAC-10.
 */
export function setOnSessionEnded(callback: SessionEndedCallback): void {
  onSessionEnded = callback;
}

async function endSession(reason: SessionEndReason): Promise<void> {
  await clearTokens();
  onSessionEnded?.(reason);
}

function errorCodeOf(error: unknown): string | undefined {
  return (error as { response?: { data?: { error?: { code?: string } } } })?.response?.data?.error
    ?.code;
}

/** Codes that mean "this session is over", from any authenticated request or the refresh. */
function endReasonFor(code: string | undefined): SessionEndReason | null {
  if (code === "ASSISTANT_INACTIVE") return "inactive";
  if (code === "DEVICE_REVOKED") return "revoked";
  return null;
}

type RefreshOutcome = { token: string } | { ended: SessionEndReason };

// Concurrent 401s share one refresh attempt (the refresh token rotates on every use — SBR-15).
let refreshPromise: Promise<RefreshOutcome> | null = null;

async function attemptTokenRefresh(): Promise<RefreshOutcome> {
  try {
    const refreshToken = await getRefreshToken();
    if (!refreshToken) return { ended: "sessionExpired" };

    const res = await refreshClient.post<{
      data?: { accessToken?: string; refreshToken?: string };
    }>("/assistant/auth/refresh", { refreshToken });

    const pair = res.data?.data;
    if (!pair?.accessToken || !pair.refreshToken) return { ended: "sessionExpired" };

    await setTokens({ accessToken: pair.accessToken, refreshToken: pair.refreshToken });
    return { token: pair.accessToken };
  } catch (error) {
    const status = (error as { response?: { status?: number } })?.response?.status;
    // No response at all (offline, timeout) or a server fault: the session is not provably
    // over, so do not end it — a door app has to keep working through a bad moment.
    if (status === undefined || status >= 500) throw error;
    return { ended: endReasonFor(errorCodeOf(error)) ?? "sessionExpired" };
  }
}

apiClient.interceptors.request.use(async (config) => {
  const token = await getAccessToken();
  if (token) config.headers.set("Authorization", `Bearer ${token}`);

  if (__DEV__) devLog(`[api] ${String(config.method ?? "get").toUpperCase()} ${config.url ?? ""}`);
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
    const status: number | undefined = error?.response?.status;

    if (__DEV__) devLog(`[api] ${status ?? error?.code ?? "error"} ${original?.url ?? ""}`);

    // Public endpoints (login, activate) answer 401/403 for their own reasons and must propagate
    // normally, so only requests that carried a bearer token are treated as session events.
    const hadToken = !!original?.headers?.get?.("Authorization");
    if (!hadToken) return Promise.reject(error);

    const ended = status === 403 ? endReasonFor(errorCodeOf(error)) : null;
    if (ended) {
      await endSession(ended);
      return Promise.reject(error);
    }

    if (status === 401 && !original._retry) {
      original._retry = true;

      refreshPromise ??= attemptTokenRefresh().finally(() => {
        refreshPromise = null;
      });

      let outcome: RefreshOutcome;
      try {
        outcome = await refreshPromise;
      } catch {
        // Refresh could not be attempted (offline): surface the original 401 and keep the session.
        return Promise.reject(error);
      }

      if ("token" in outcome) {
        original.headers.set("Authorization", `Bearer ${outcome.token}`);
        return apiClient(original);
      }
      await endSession(outcome.ended);
    }

    return Promise.reject(error);
  },
);

export default apiClient;
