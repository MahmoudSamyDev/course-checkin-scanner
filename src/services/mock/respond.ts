import type { MockResponse } from "./types";

export function ok<T>(data: T, status = 200): MockResponse {
  return { status, body: { data } };
}

export function fail(
  status: number,
  code: string,
  message: string,
  extra: {
    fields?: Record<string, string>;
    retryAfterSeconds?: number;
    attemptsRemaining?: number;
  } = {},
): MockResponse {
  return { status, body: { error: { code, message, ...extra } } };
}
