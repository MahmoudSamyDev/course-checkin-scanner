import type { ApiErrorBody } from "@/domain/api";
import type { BaseQueryError } from "./baseQuery";

/**
 * What a screen needs to know about a failed request, in one shape. Components never read raw
 * status codes or `error.code` strings; they ask this (and map the code to copy — SRS §7.4).
 */
export interface ApiError {
  /** Server `error.code`, or `NETWORK` / `TIMEOUT` / `UNKNOWN` when there was no usable body. */
  code: string;
  status?: number;
  /** Server message — for logs and diagnostics, never shown raw to the assistant. */
  message: string;
  /** Field → message, to map back onto form fields. */
  fields: Record<string, string>;
  retryAfterSeconds?: number;
  attemptsRemaining?: number;
  isNetworkError: boolean;
  isTimeout: boolean;
}

function isErrorBody(data: unknown): data is ApiErrorBody {
  const error = (data as ApiErrorBody | undefined)?.error;
  return typeof error === "object" && error !== null && typeof error.code === "string";
}

/** Normalise an RTK Query error (our `BaseQueryError`) — or anything else thrown. */
export function getApiError(error: unknown): ApiError {
  const e = (error ?? {}) as Partial<BaseQueryError>;
  const body = isErrorBody(e.data) ? e.data.error : undefined;

  const isTimeout = e.isTimeout === true;
  const isNetworkError = e.isNetworkError === true && !isTimeout;

  return {
    code: body?.code ?? (isTimeout ? "TIMEOUT" : isNetworkError ? "NETWORK" : "UNKNOWN"),
    status: e.status,
    message: body?.message ?? e.message ?? "",
    fields: body?.fields ?? {},
    retryAfterSeconds: body?.retryAfterSeconds,
    attemptsRemaining: body?.attemptsRemaining,
    isNetworkError,
    isTimeout,
  };
}
