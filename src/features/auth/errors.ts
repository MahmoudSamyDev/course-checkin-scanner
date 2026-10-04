import type { ApiError } from "@/services/apiError";

/**
 * Failed auth requests → the one thing the screen should say. Pure and tested; screens map the
 * `kind` to copy, so no raw server code or message ever reaches the assistant.
 */

export type SignInFailure =
  | { kind: "credentials" } // generic — never reveals whether the account exists (SCN-AUTH-07)
  | { kind: "rateLimited"; retryAfterSeconds: number }
  | { kind: "inactive" } // right password, but the centre removed access
  | { kind: "network" }
  | { kind: "unknown" };

const DEFAULT_WAIT_SECONDS = 60 * 60;

export function mapSignInError(error: ApiError): SignInFailure {
  if (error.code === "RATE_LIMITED" || error.status === 429) {
    return {
      kind: "rateLimited",
      retryAfterSeconds: error.retryAfterSeconds ?? DEFAULT_WAIT_SECONDS,
    };
  }
  if (error.code === "ASSISTANT_INACTIVE") return { kind: "inactive" };
  if (error.isNetworkError || error.isTimeout) return { kind: "network" };
  if (error.code === "UNAUTHENTICATED" || error.status === 401) return { kind: "credentials" };
  // A 422 on a field the form already validated means the server disagrees with the client's
  // rules; to the person it is still "that did not work", not a field they can fix.
  if (error.code === "VALIDATION_FAILED" && error.fields.phone) return { kind: "credentials" };
  return { kind: "unknown" };
}

export type ActivationFailure =
  | { kind: "invalidCode"; attemptsRemaining: number | null }
  | { kind: "expired" }
  | { kind: "alreadyActive" }
  | { kind: "locked"; retryAfterSeconds: number }
  | { kind: "phone" } // the phone field itself was rejected
  | { kind: "network" }
  | { kind: "unknown" };

export function mapActivationError(error: ApiError): ActivationFailure {
  if (error.code === "RATE_LIMITED" || error.status === 429) {
    return { kind: "locked", retryAfterSeconds: error.retryAfterSeconds ?? DEFAULT_WAIT_SECONDS };
  }
  if (error.code === "CONFLICT" || error.status === 409) return { kind: "alreadyActive" };
  if (error.code === "VALIDATION_FAILED") {
    if (error.fields.code === "EXPIRED") return { kind: "expired" };
    if (error.fields.phone) return { kind: "phone" };
    if (error.fields.code) {
      return { kind: "invalidCode", attemptsRemaining: error.attemptsRemaining ?? null };
    }
  }
  if (error.isNetworkError || error.isTimeout) return { kind: "network" };
  return { kind: "unknown" };
}

export type SetPasswordFailure =
  | { kind: "ticketExpired" }
  | { kind: "rejected" } // the server refused the password: show the rules again
  | { kind: "network" }
  | { kind: "unknown" };

export function mapSetPasswordError(error: ApiError): SetPasswordFailure {
  if (error.code === "VALIDATION_FAILED") {
    if (error.fields.activationTicket) return { kind: "ticketExpired" };
    if (error.fields.password) return { kind: "rejected" };
  }
  if (error.isNetworkError || error.isTimeout) return { kind: "network" };
  return { kind: "unknown" };
}
