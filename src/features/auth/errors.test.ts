import { getApiError } from "@/services/apiError";
import { mapActivationError, mapSetPasswordError, mapSignInError } from "./errors";

const apiError = (status: number | undefined, error?: object, extra: object = {}) =>
  getApiError({
    status,
    data: error ? { error } : undefined,
    isNetworkError: status === undefined,
    isTimeout: false,
    ...extra,
  });

describe("mapSignInError", () => {
  it("401 is the one generic 'wrong phone or password'", () => {
    expect(mapSignInError(apiError(401, { code: "UNAUTHENTICATED", message: "x" }))).toEqual({
      kind: "credentials",
    });
  });

  it("429 carries the wait; missing wait falls back to an hour", () => {
    expect(
      mapSignInError(apiError(429, { code: "RATE_LIMITED", message: "x", retryAfterSeconds: 540 })),
    ).toEqual({ kind: "rateLimited", retryAfterSeconds: 540 });
    expect(mapSignInError(apiError(429, { code: "RATE_LIMITED", message: "x" }))).toEqual({
      kind: "rateLimited",
      retryAfterSeconds: 3600,
    });
  });

  it("ASSISTANT_INACTIVE is its own outcome", () => {
    expect(mapSignInError(apiError(403, { code: "ASSISTANT_INACTIVE", message: "x" }))).toEqual({
      kind: "inactive",
    });
  });

  it("no response = network", () => {
    expect(mapSignInError(apiError(undefined))).toEqual({ kind: "network" });
  });

  it("a 500 is unknown, not 'wrong password'", () => {
    expect(mapSignInError(apiError(500, { code: "INTERNAL", message: "x" }))).toEqual({
      kind: "unknown",
    });
  });

  it("garbage is unknown", () => {
    expect(mapSignInError(getApiError(undefined))).toEqual({ kind: "unknown" });
  });
});

describe("mapActivationError", () => {
  const invalid = (extra = {}) =>
    apiError(422, {
      code: "VALIDATION_FAILED",
      message: "x",
      fields: { code: "INVALID" },
      ...extra,
    });

  it("a wrong code keeps the attempts left", () => {
    expect(mapActivationError(invalid({ attemptsRemaining: 3 }))).toEqual({
      kind: "invalidCode",
      attemptsRemaining: 3,
    });
    expect(mapActivationError(invalid())).toEqual({ kind: "invalidCode", attemptsRemaining: null });
  });

  it("an expired code", () => {
    expect(
      mapActivationError(
        apiError(422, { code: "VALIDATION_FAILED", message: "x", fields: { code: "EXPIRED" } }),
      ),
    ).toEqual({ kind: "expired" });
  });

  it("an already-activated account is a 409", () => {
    expect(mapActivationError(apiError(409, { code: "CONFLICT", message: "x" }))).toEqual({
      kind: "alreadyActive",
    });
  });

  it("429 is the one-hour lock", () => {
    expect(
      mapActivationError(
        apiError(429, { code: "RATE_LIMITED", message: "x", retryAfterSeconds: 3500 }),
      ),
    ).toEqual({ kind: "locked", retryAfterSeconds: 3500 });
  });

  it("a rejected phone field", () => {
    expect(
      mapActivationError(
        apiError(422, { code: "VALIDATION_FAILED", message: "x", fields: { phone: "INVALID" } }),
      ),
    ).toEqual({ kind: "phone" });
  });

  it("network and unknown", () => {
    expect(mapActivationError(apiError(undefined))).toEqual({ kind: "network" });
    expect(mapActivationError(apiError(500, { code: "INTERNAL", message: "x" }))).toEqual({
      kind: "unknown",
    });
  });
});

describe("mapSetPasswordError", () => {
  it("an expired ticket sends the person back to the start", () => {
    expect(
      mapSetPasswordError(
        apiError(422, {
          code: "VALIDATION_FAILED",
          message: "x",
          fields: { activationTicket: "EXPIRED" },
        }),
      ),
    ).toEqual({ kind: "ticketExpired" });
  });

  it("a rejected password shows the rules again", () => {
    expect(
      mapSetPasswordError(
        apiError(422, { code: "VALIDATION_FAILED", message: "x", fields: { password: "COMMON" } }),
      ),
    ).toEqual({ kind: "rejected" });
  });

  it("network and unknown", () => {
    expect(mapSetPasswordError(apiError(undefined))).toEqual({ kind: "network" });
    expect(mapSetPasswordError(apiError(500))).toEqual({ kind: "unknown" });
  });
});
