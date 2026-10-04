import { AxiosError } from "axios";
import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from "axios";
import { mockControls, mockNow } from "./controls";
import { fail } from "./respond";
import { createRng } from "./rng";
import { matchRoute } from "./routes";
import type { MockRequest, MockResponse } from "./types";

/**
 * An axios adapter that answers from the in-memory mock instead of the network (SMK-01).
 * It reproduces what the app can observe of a real server: latency, a network failure with no
 * response at all, a 500, status codes, and `serverTime` on every body.
 */

const rng = createRng(20261024);

function latency(): number {
  if (mockControls.latencyMs !== null) return mockControls.latencyMs;
  return Math.round(150 + rng() * 250); // 150–400 ms
}

function wait(ms: number): Promise<void> {
  return ms <= 0 ? Promise.resolve() : new Promise((resolve) => setTimeout(resolve, ms));
}

function toRequest(config: InternalAxiosRequestConfig): MockRequest {
  const base = (config.baseURL ?? "").replace(/\/+$/, "");
  let path = config.url ?? "";
  if (base && path.startsWith(base)) path = path.slice(base.length);
  path = path.split("?")[0].replace(/\/+$/, "") || "/";
  if (!path.startsWith("/")) path = `/${path}`;

  let body: unknown = config.data;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      /* leave as-is */
    }
  }

  const headers: Record<string, string> = {};
  const raw = config.headers?.toJSON?.() ?? {};
  for (const [k, v] of Object.entries(raw)) headers[k.toLowerCase()] = String(v);
  const auth = headers["authorization"];

  return {
    method: (config.method ?? "get").toLowerCase(),
    path,
    params: (config.params as Record<string, unknown>) ?? {},
    body,
    bearer: auth?.startsWith("Bearer ") ? auth.slice(7) : null,
    headers,
  };
}

async function respond(config: InternalAxiosRequestConfig): Promise<MockResponse> {
  if (mockControls.forceServerError) {
    return fail(500, "INTERNAL", "Something went wrong on the server.");
  }
  const req = toRequest(config);
  const found = matchRoute(req.method, req.path);
  if (!found) return fail(404, "NOT_FOUND", "No such endpoint.");
  return found.route.handler(req, found.pathParams);
}

export const mockAdapter: AxiosAdapter = async (config) => {
  await wait(latency());

  if (mockControls.forceOffline) {
    // No response object — exactly what axios reports with no connectivity.
    throw new AxiosError("Network Error", AxiosError.ERR_NETWORK, config);
  }

  const result = await respond(config);
  const response: AxiosResponse = {
    data: { ...result.body, serverTime: new Date(mockNow()).toISOString() },
    status: result.status,
    statusText: String(result.status),
    headers: {},
    config,
    request: {},
  };

  const valid = config.validateStatus ? config.validateStatus(result.status) : result.status < 300;
  if (!valid) {
    throw new AxiosError(
      `Request failed with status code ${result.status}`,
      result.status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST,
      config,
      response.request,
      response,
    );
  }
  return response;
};
