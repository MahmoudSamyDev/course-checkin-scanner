import { create } from "axios";
import queryString from "query-string";
import { env } from "@/configs/env";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";

const AUTH_STORAGE_KEY = "@khuta/auth";

export const axiosClient = create({
  baseURL: env.API_URL,
  timeout: env.API_TIMEOUT,
  withCredentials: true,
  paramsSerializer: (params) => queryString.stringify(params),
});

// Separate instance used only for the refresh call — no 401 interceptor so it never recurses
const refreshAxios = create({
  baseURL: env.API_URL,
  timeout: env.API_TIMEOUT,
  withCredentials: true,
});
refreshAxios.interceptors.response.use((r) => r.data);

type UnauthorizedCallback = () => void;
let _onUnauthorized: UnauthorizedCallback | undefined;

/** Call once at startup with a callback that clears Redux auth + profile state. */
export function setOnUnauthorized(callback: UnauthorizedCallback): void {
  _onUnauthorized = callback;
}

// Shared promise so concurrent 401s trigger only one refresh call
let _refreshPromise: Promise<string | null> | null = null;

type StoredAuthShape = { accessToken?: string; refreshToken?: string; user?: object };

async function attemptTokenRefresh(): Promise<string | null> {
  try {
    const raw = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
    const stored: StoredAuthShape | null = raw ? (JSON.parse(raw) as StoredAuthShape) : null;

    if (!stored?.refreshToken) return null;

    const response = await (refreshAxios.post("/v1/auth/refresh", {
      refreshToken: stored.refreshToken,
    }) as Promise<{ success?: boolean; data?: { accessToken?: string; refreshToken?: string } }>);

    const newAccessToken = response?.data?.accessToken;

    if (response?.success && newAccessToken) {
      const newRefreshToken = response?.data?.refreshToken;
      await AsyncStorage.setItem(
        AUTH_STORAGE_KEY,
        JSON.stringify({
          ...stored,
          accessToken: newAccessToken,
          ...(newRefreshToken ? { refreshToken: newRefreshToken } : {}),
        }),
      );
      return newAccessToken;
    }

    return null;
  } catch {
    return null;
  }
}

function resolveRequestUrl(baseURL?: string, url?: string) {
  const normalizedBaseUrl = (baseURL || env.API_URL).replace(/\/+$/, "");
  const normalizedUrl = (url || "").replace(/^\/+/, "");
  return `${normalizedBaseUrl}/${normalizedUrl}`;
}

// Request interceptor
axiosClient.interceptors.request.use((config) => {
  const isFormData =
    typeof FormData !== "undefined" &&
    typeof config.data === "object" &&
    config.data !== null &&
    typeof (config.data as FormData).append === "function";

  // Set Content-Type only for non-FormData requests
  if (!isFormData && config.method !== "get") {
    config.headers["Content-Type"] = "application/json";
  }

  const requestUrl = resolveRequestUrl(config.baseURL, config.url);
  const dataLog = isFormData ? "FormData" : config.data ? JSON.stringify(config.data) : "No body";
  const authHeader = config.headers["Authorization"] ? "Bearer [***]" : "None";

  console.log(`[axiosClient]:
    Method: ${String(config.method || "GET").toUpperCase()}
    Url: ${requestUrl}
    Authorization: ${authHeader}
    Data: ${dataLog}
    Params: ${config.params ? JSON.stringify(config.params) : "No params"}
  `);

  return config;
});

// Response interceptor — handles 401 with automatic token refresh + retry
axiosClient.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    console.error("[axiosClient] Response Error:", {
      status: error?.response?.status,
      statusText: error?.response?.statusText,
      data: error?.response?.data,
      message: error?.message,
      code: error?.code,
    });

    const originalRequest = error.config;

    // Only attempt refresh for authenticated requests (those with a Bearer token).
    // Public endpoints like /auth/login that return 401 for bad credentials must propagate the error normally.
    const hasAuthHeader = !!originalRequest?.headers?.["Authorization"];
    if (error?.response?.status === 401 && hasAuthHeader && !originalRequest?._retry) {
      originalRequest._retry = true;

      // Deduplicate: all concurrent 401s share the same refresh attempt
      if (!_refreshPromise) {
        _refreshPromise = attemptTokenRefresh().finally(() => {
          _refreshPromise = null;
        });
      }

      const newToken = await _refreshPromise;

      if (newToken) {
        originalRequest.headers["Authorization"] = `Bearer ${newToken}`;
        return axiosClient(originalRequest);
      }

      // Refresh also failed — clear stored credentials and send user to login
      await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
      _onUnauthorized?.();
      router.replace("/(auth)/sign-in");
    }

    return Promise.reject(error);
  },
);

export default axiosClient;
