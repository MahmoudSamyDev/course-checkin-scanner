import { fail } from "../respond";
import { resolveAccessToken } from "../sessions";
import type { MockAssistant } from "../db";
import type { MockRequest, MockResponse } from "../types";

export interface Authenticated {
  assistant: MockAssistant;
  deviceId: string;
}

/**
 * What the real API does before any `/assistant/me*` or `/checkin/*` handler (SBR-01):
 * 401 for a missing/expired token, 403 `DEVICE_REVOKED`, 403 `ASSISTANT_INACTIVE`.
 * Returns the caller, or the error response to send.
 */
export function authenticate(req: MockRequest): Authenticated | MockResponse {
  const found = resolveAccessToken(req.bearer);

  if (found === null || found === "expired") {
    return fail(401, "UNAUTHENTICATED", "Sign in again.");
  }
  if (found === "revoked") {
    return fail(403, "DEVICE_REVOKED", "This device was signed out.");
  }
  if (!found.assistant.isActive || found.assistant.appAccess !== "ACTIVE") {
    return fail(403, "ASSISTANT_INACTIVE", "This account has no access.");
  }
  return found;
}

export function isErrorResponse(x: Authenticated | MockResponse): x is MockResponse {
  return "status" in x;
}
