/**
 * API conventions (SRS §7.2). Success: `{ data, serverTime }`; failure:
 * `{ error: { code, message, fields? }, serverTime }`.
 */

export interface Bilingual {
  ar: string;
  en: string;
}

/** Generic codes, plus the two session-level ones the API can return on any request (SRS §7.4). */
export type ErrorCode =
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION_FAILED"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "ASSISTANT_INACTIVE"
  | "DEVICE_REVOKED";

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    fields?: Record<string, string>;
    /** RATE_LIMITED / activation lock: seconds until the client may try again. */
    retryAfterSeconds?: number;
    /** Wrong activation code: attempts left before the lock (SBR-13). */
    attemptsRemaining?: number;
  };
  serverTime?: string;
}

export interface ApiSuccess<T> {
  data: T;
  serverTime: string;
}
