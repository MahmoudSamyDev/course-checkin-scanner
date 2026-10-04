/* eslint-disable @typescript-eslint/no-require-imports */
import type { AxiosAdapter, InternalAxiosRequestConfig } from "axios";

/**
 * The API client against the mock transport — the same path the app takes in development.
 * Each test gets a fresh module graph so refresh state and mock sessions never leak between tests.
 */
function load() {
  let loaded!: {
    apiClient: typeof import("./apiClient").apiClient;
    setOnUnauthorized: typeof import("./apiClient").setOnUnauthorized;
    tokens: typeof import("./tokenStore");
    mock: typeof import("./mock");
    clock: typeof import("./serverClock");
    sessions: typeof import("./mock/sessions");
  };
  jest.isolateModules(() => {
    process.env.EXPO_PUBLIC_API_URL = "https://api.test/api/v1";
    process.env.EXPO_PUBLIC_API_MOCKING = "true";
    const client = require("./apiClient");
    loaded = {
      apiClient: client.apiClient,
      setOnUnauthorized: client.setOnUnauthorized,
      tokens: require("./tokenStore"),
      mock: require("./mock"),
      clock: require("./serverClock"),
      sessions: require("./mock/sessions"),
    };
  });
  loaded.mock.mockControls.latencyMs = 0;
  return loaded;
}

describe("apiClient + mock transport", () => {
  it("answers GET /assistant/me for a signed-in assistant, unwrapped from the axios envelope", async () => {
    const { apiClient, tokens, sessions } = load();
    await tokens.setTokens(sessions.issueTokens("asst-1"));

    const body = (await apiClient.get("/assistant/me")) as unknown as {
      data: { id: string; phone: string; centre: { phone: string } };
      serverTime: string;
    };

    expect(body.data.id).toBe("asst-1");
    expect(body.data.phone).toBe("01000000001");
    expect(body.data.centre.phone).toBeTruthy();
    expect(typeof body.serverTime).toBe("string");
  });

  it("never returns the password or activation code", async () => {
    const { apiClient, tokens, sessions } = load();
    await tokens.setTokens(sessions.issueTokens("asst-1"));
    const body = JSON.stringify(await apiClient.get("/assistant/me"));
    expect(body).not.toContain("scanner-demo");
    expect(body).not.toContain("password");
    expect(body).not.toContain("activationCode");
  });

  it("sends X-Client identity and the bearer token on every request", async () => {
    const { apiClient, tokens, sessions } = load();
    await tokens.setTokens(sessions.issueTokens("asst-1"));

    let seen: InternalAxiosRequestConfig | undefined;
    const real = apiClient.defaults.adapter as AxiosAdapter;
    apiClient.defaults.adapter = (cfg) => {
      seen = cfg;
      return real(cfg);
    };
    await apiClient.get("/assistant/me");

    expect(seen?.headers.get("X-Client")).toBe("scanner");
    expect(seen?.headers.get("X-Client-Version")).toBeTruthy();
    expect(seen?.headers.get("Authorization")).toMatch(/^Bearer mock-access-asst-1-/);
  });

  it("syncs the server clock from every response (SCN-GEN-08)", async () => {
    const { apiClient, tokens, sessions, mock, clock } = load();
    await tokens.setTokens(sessions.issueTokens("asst-1"));
    mock.mockControls.clockOffsetMs = 2 * 60 * 60 * 1000; // the server is two hours ahead

    await apiClient.get("/assistant/me");

    expect(Math.abs(clock.getOffsetMs() - 2 * 60 * 60 * 1000)).toBeLessThan(1000);
  });

  it("rejects an unauthenticated call with a 401 and does NOT try to refresh", async () => {
    const { apiClient, setOnUnauthorized } = load();
    const onUnauthorized = jest.fn();
    setOnUnauthorized(onUnauthorized);

    await expect(apiClient.get("/assistant/me")).rejects.toMatchObject({
      response: { status: 401, data: { error: { code: "UNAUTHENTICATED" } } },
    });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it("an unknown path is a 404 NOT_FOUND", async () => {
    const { apiClient } = load();
    await expect(apiClient.get("/admin/anything")).rejects.toMatchObject({
      response: { status: 404, data: { error: { code: "NOT_FOUND" } } },
    });
  });

  describe("token refresh", () => {
    it("on 401 refreshes once, stores the rotated pair and retries the request", async () => {
      const { apiClient, tokens, sessions } = load();
      await tokens.setTokens(sessions.issueTokens("asst-1"));
      const oldRefresh = await tokens.getRefreshToken();
      sessions.expireAllAccessTokens();

      const body = (await apiClient.get("/assistant/me")) as unknown as { data: { id: string } };

      expect(body.data.id).toBe("asst-1");
      expect(await tokens.getRefreshToken()).not.toBe(oldRefresh); // rotated
    });

    it("concurrent 401s share ONE refresh (the refresh token rotates on every use)", async () => {
      const { apiClient, tokens, sessions } = load();
      await tokens.setTokens(sessions.issueTokens("asst-1"));
      sessions.expireAllAccessTokens();
      const rotate = jest.spyOn(sessions, "rotateRefreshToken");

      const results = await Promise.all([
        apiClient.get("/assistant/me"),
        apiClient.get("/assistant/me"),
        apiClient.get("/assistant/me"),
      ]);

      expect(results).toHaveLength(3);
      expect(rotate).toHaveBeenCalledTimes(1);
    });

    it("when the refresh token is rejected: clears the tokens and signals sign-out", async () => {
      const { apiClient, tokens, setOnUnauthorized } = load();
      const onUnauthorized = jest.fn();
      setOnUnauthorized(onUnauthorized);
      await tokens.setTokens({ accessToken: "bogus", refreshToken: "also-bogus" });

      await expect(apiClient.get("/assistant/me")).rejects.toMatchObject({
        response: { status: 401 },
      });

      expect(onUnauthorized).toHaveBeenCalledTimes(1);
      expect(await tokens.hasSession()).toBe(false);
    });
  });

  describe("failure modes the door must survive", () => {
    it("a forced offline switch fails with no response, like a missing signal", async () => {
      const { apiClient, mock } = load();
      mock.mockControls.forceOffline = true;
      const error = await apiClient.get("/assistant/me").catch((e) => e);
      expect(error.code).toBe("ERR_NETWORK");
      expect(error.response).toBeUndefined();
    });

    it("a forced server error answers 500", async () => {
      const { apiClient, mock } = load();
      mock.mockControls.forceServerError = true;
      await expect(apiClient.get("/assistant/me")).rejects.toMatchObject({
        response: { status: 500 },
      });
    });
  });
});
