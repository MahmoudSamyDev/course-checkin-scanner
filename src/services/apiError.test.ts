import { getApiError } from "./apiError";

describe("getApiError", () => {
  it("reads the platform error body", () => {
    const err = getApiError({
      status: 422,
      data: {
        error: { code: "VALIDATION_FAILED", message: "bad", fields: { phone: "Invalid phone" } },
      },
      isNetworkError: false,
      isTimeout: false,
    });
    expect(err.code).toBe("VALIDATION_FAILED");
    expect(err.status).toBe(422);
    expect(err.fields).toEqual({ phone: "Invalid phone" });
  });

  it("carries the rate-limit wait and the remaining attempts", () => {
    const err = getApiError({
      status: 429,
      data: {
        error: { code: "RATE_LIMITED", message: "x", retryAfterSeconds: 90, attemptsRemaining: 2 },
      },
    });
    expect(err.retryAfterSeconds).toBe(90);
    expect(err.attemptsRemaining).toBe(2);
  });

  it("classifies a missing response as NETWORK", () => {
    const err = getApiError({ message: "Network Error", isNetworkError: true, isTimeout: false });
    expect(err.code).toBe("NETWORK");
    expect(err.isNetworkError).toBe(true);
  });

  it("classifies a timeout as TIMEOUT, not NETWORK", () => {
    const err = getApiError({ isNetworkError: true, isTimeout: true });
    expect(err.code).toBe("TIMEOUT");
    expect(err.isTimeout).toBe(true);
    expect(err.isNetworkError).toBe(false);
  });

  it("falls back to UNKNOWN for a body that is not the platform shape", () => {
    expect(getApiError({ status: 500, data: "<html>oops</html>" }).code).toBe("UNKNOWN");
    expect(getApiError({ status: 500, data: { error: "nope" } }).code).toBe("UNKNOWN");
  });

  it("never throws on garbage", () => {
    expect(() => getApiError(undefined)).not.toThrow();
    expect(() => getApiError(null)).not.toThrow();
    expect(() => getApiError("string")).not.toThrow();
  });
});
