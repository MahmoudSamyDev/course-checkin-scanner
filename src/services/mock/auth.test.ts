/* eslint-disable @typescript-eslint/no-require-imports */
import type { AxiosError } from "axios";

/**
 * The mock's `/assistant/auth/*` and the API client's session rules, exercised through the real
 * client — SCN-AUTH-01…08, SBR-13…15, SAC-01, SAC-10. Each test gets a fresh module graph.
 */
function load() {
  let m!: {
    apiClient: typeof import("../apiClient").apiClient;
    setOnSessionEnded: typeof import("../apiClient").setOnSessionEnded;
    tokens: typeof import("../tokenStore");
    mock: typeof import("./index");
  };
  jest.isolateModules(() => {
    const client = require("../apiClient");
    m = {
      apiClient: client.apiClient,
      setOnSessionEnded: client.setOnSessionEnded,
      tokens: require("../tokenStore"),
      mock: require("./index"),
    };
  });
  m.mock.resetMock();
  m.mock.mockControls.latencyMs = 0;
  return m;
}

const device = (deviceId = "dev-1") => ({
  deviceId,
  platform: "android",
  model: "Pixel",
  osVersion: "14",
  appVersion: "1.0.0",
});

type Body = {
  data?: any;
  error?: {
    code: string;
    fields?: Record<string, string>;
    attemptsRemaining?: number;
    retryAfterSeconds?: number;
  };
  serverTime?: string;
};

async function call(
  m: ReturnType<typeof load>,
  method: "get" | "post",
  url: string,
  data?: unknown,
): Promise<{ status: number; body: Body }> {
  try {
    const body = (await m.apiClient.request({ method, url, data })) as unknown as Body;
    return { status: 200, body };
  } catch (e) {
    const err = e as AxiosError<Body>;
    return { status: err.response?.status ?? 0, body: err.response?.data ?? {} };
  }
}

const login = (m: ReturnType<typeof load>, phone: string, password: string, dev = "dev-1") =>
  call(m, "post", "/assistant/auth/login", { phone, password, device: device(dev) });

const activate = (m: ReturnType<typeof load>, phone: string, code: string) =>
  call(m, "post", "/assistant/auth/activate", { phone, code, device: device() });

describe("POST /assistant/auth/login", () => {
  it("signs in the activated assistant with tokens and the profile (SCN-AUTH-04)", async () => {
    const m = load();
    const { status, body } = await login(m, "+201000000001", "scanner-demo");

    expect(status).toBe(200);
    expect(body.data.accessToken).toBeTruthy();
    expect(body.data.refreshToken).toBeTruthy();
    expect(body.data.assistant.id).toBe("asst-1");
    expect(body.data.assistant.centre.phone).toBeTruthy();
    expect(JSON.stringify(body)).not.toContain("scanner-demo");
  });

  it("accepts the national form too", async () => {
    const m = load();
    expect((await login(m, "01000000001", "scanner-demo")).status).toBe(200);
  });

  it("answers wrong password and unknown phone with the same 401 (no enumeration)", async () => {
    const m = load();
    const wrong = await login(m, "+201000000001", "nope-nope-1");
    const unknown = await login(m, "+201099999999", "nope-nope-1");

    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.error?.code).toBe("UNAUTHENTICATED");
    expect(unknown.body.error).toEqual(wrong.body.error);
  });

  it("an account that was never activated cannot sign in, and looks like any wrong password", async () => {
    const m = load();
    expect((await login(m, "+201000000002", "anything1")).status).toBe(401); // A2 invited
    expect((await login(m, "+201000000004", "anything1")).status).toBe(401); // A4 no access
  });

  it("a deactivated assistant with the right password is ASSISTANT_INACTIVE; with a wrong one it is a plain 401", async () => {
    const m = load();
    const right = await login(m, "+201000000003", "scanner-demo");
    expect(right.status).toBe(403);
    expect(right.body.error?.code).toBe("ASSISTANT_INACTIVE");

    const wrong = await login(m, "+201000000003", "wrong-pass-1");
    expect(wrong.status).toBe(401);
  });

  it("rejects a malformed phone with a field error", async () => {
    const m = load();
    const { status, body } = await login(m, "12345", "x");
    expect(status).toBe(422);
    expect(body.error?.fields).toEqual({ phone: "INVALID" });
  });

  it("is rate limited after 10 failures in an hour — even for the right password — and recovers", async () => {
    const m = load();
    for (let i = 0; i < 10; i++) {
      expect((await login(m, "+201000000001", `wrong-pass-${i}`)).status).toBe(401);
    }

    const blocked = await login(m, "+201000000001", "scanner-demo");
    expect(blocked.status).toBe(429);
    expect(blocked.body.error?.code).toBe("RATE_LIMITED");
    expect(blocked.body.error?.retryAfterSeconds).toBeGreaterThan(3500);
    expect(blocked.body.error?.retryAfterSeconds).toBeLessThanOrEqual(3600);

    m.mock.mockControls.clockOffsetMs = 61 * 60 * 1000; // an hour later
    expect((await login(m, "+201000000001", "scanner-demo")).status).toBe(200);
  });

  it("the limit is per phone", async () => {
    const m = load();
    for (let i = 0; i < 10; i++) await login(m, "+201000000001", `wrong-pass-${i}`);
    expect((await login(m, "+201000000003", "scanner-demo")).status).toBe(403); // reaches A3's logic
  });
});

describe("activation (SCN-AUTH-02, SBR-13, SAC-01)", () => {
  it("the right code yields a ticket", async () => {
    const m = load();
    const { status, body } = await activate(m, "+201000000002", "K7P2QX9M");
    expect(status).toBe(200);
    expect(body.data.activationTicket).toBeTruthy();
  });

  it("the code is forgiving: case and O→0 are normalised by the server too", async () => {
    const m = load();
    expect((await activate(m, "+201000000002", "k7p2qx9m")).status).toBe(200);
  });

  it("each wrong code reports the attempts left; the 6th attempt is locked for an hour", async () => {
    const m = load();
    const remaining: (number | undefined)[] = [];
    for (let i = 0; i < 5; i++) {
      const r = await activate(m, "+201000000002", "AAAAAAAA");
      expect(r.status).toBe(422);
      expect(r.body.error?.fields).toEqual({ code: "INVALID" });
      remaining.push(r.body.error?.attemptsRemaining);
    }
    expect(remaining).toEqual([4, 3, 2, 1, 0]);

    const locked = await activate(m, "+201000000002", "K7P2QX9M"); // even the right code
    expect(locked.status).toBe(429);
    expect(locked.body.error?.retryAfterSeconds).toBeGreaterThan(3500);
  });

  it("an hour later the lock is gone and the count starts again", async () => {
    const m = load();
    for (let i = 0; i < 5; i++) await activate(m, "+201000000002", "AAAAAAAA");
    m.mock.mockControls.clockOffsetMs = 61 * 60 * 1000;

    const r = await activate(m, "+201000000002", "AAAAAAAA");
    expect(r.status).toBe(422);
    expect(r.body.error?.attemptsRemaining).toBe(4);
  });

  it("an unknown phone is answered exactly like a wrong code (no enumeration)", async () => {
    const m = load();
    const known = await activate(m, "+201000000002", "AAAAAAAA");
    const unknown = await activate(m, "+201099999999", "AAAAAAAA");
    expect(unknown.status).toBe(known.status);
    expect(unknown.body.error?.fields).toEqual(known.body.error?.fields);
  });

  it("an expired code says so and does not burn an attempt", async () => {
    const m = load();
    m.mock.mockControls.clockOffsetMs = 8 * 24 * 60 * 60 * 1000; // past 11 Oct
    const r = await activate(m, "+201000000002", "K7P2QX9M");
    expect(r.status).toBe(422);
    expect(r.body.error?.fields).toEqual({ code: "EXPIRED" });
    expect(r.body.error?.attemptsRemaining).toBeUndefined();
  });

  it("an incomplete code is a field error, not an attempt", async () => {
    const m = load();
    const r = await activate(m, "+201000000002", "K7P2");
    expect(r.body.error?.fields).toEqual({ code: "INCOMPLETE" });
  });

  it("full flow: activate → set password → signed in → the code cannot be reused", async () => {
    const m = load();
    const { body: act } = await activate(m, "+201000000002", "K7P2QX9M");

    const set = await call(m, "post", "/assistant/auth/set-password", {
      activationTicket: act.data.activationTicket,
      password: "door2026gate",
    });
    expect(set.status).toBe(200);
    expect(set.body.data.assistant.appAccess).toBe("ACTIVE");
    expect(set.body.data.accessToken).toBeTruthy();

    // They can now sign in with the new password…
    expect((await login(m, "+201000000002", "door2026gate")).status).toBe(200);
    // …and the code is spent (SAC-01: "Re-using the code afterwards fails").
    const reuse = await activate(m, "+201000000002", "K7P2QX9M");
    expect(reuse.status).toBe(409);
    expect(reuse.body.error?.code).toBe("CONFLICT");
  });

  it("set-password enforces the password rules with a machine token", async () => {
    const m = load();
    const { body: act } = await activate(m, "+201000000002", "K7P2QX9M");
    const t = act.data.activationTicket;

    const short = await call(m, "post", "/assistant/auth/set-password", {
      activationTicket: t,
      password: "a1",
    });
    expect(short.status).toBe(422);
    expect(short.body.error?.fields).toEqual({ password: "LENGTH" });

    const phone = await call(m, "post", "/assistant/auth/set-password", {
      activationTicket: t,
      password: "01000000002",
    });
    expect(phone.body.error?.fields?.password).toBe("LETTER"); // first broken rule; also equals phone
  });

  it("a rejected password leaves the ticket usable", async () => {
    const m = load();
    const { body: act } = await activate(m, "+201000000002", "K7P2QX9M");
    const t = act.data.activationTicket;
    await call(m, "post", "/assistant/auth/set-password", {
      activationTicket: t,
      password: "short",
    });
    const ok = await call(m, "post", "/assistant/auth/set-password", {
      activationTicket: t,
      password: "door2026gate",
    });
    expect(ok.status).toBe(200);
  });

  it("the ticket expires after 5 minutes", async () => {
    const m = load();
    const { body: act } = await activate(m, "+201000000002", "K7P2QX9M");
    m.mock.mockControls.clockOffsetMs = 6 * 60 * 1000;

    const r = await call(m, "post", "/assistant/auth/set-password", {
      activationTicket: act.data.activationTicket,
      password: "door2026gate",
    });
    expect(r.status).toBe(422);
    expect(r.body.error?.fields).toEqual({ activationTicket: "EXPIRED" });
  });

  it("a made-up ticket is refused", async () => {
    const m = load();
    const r = await call(m, "post", "/assistant/auth/set-password", {
      activationTicket: "ticket-999",
      password: "door2026gate",
    });
    expect(r.body.error?.fields).toEqual({ activationTicket: "EXPIRED" });
  });
});

describe("session rules in the API client", () => {
  async function signedIn(m: ReturnType<typeof load>, dev = "dev-1") {
    const { body } = await login(m, "+201000000001", "scanner-demo", dev);
    await m.tokens.setTokens({
      accessToken: body.data.accessToken,
      refreshToken: body.data.refreshToken,
    });
    return body.data as { accessToken: string; refreshToken: string };
  }

  it("SAC-10: deactivation ends the session on the next request, clears tokens, reports 'inactive'", async () => {
    const m = load();
    const ended = jest.fn();
    m.setOnSessionEnded(ended);
    await signedIn(m);

    m.mock.setAssistantActive("asst-1", false);
    const r = await call(m, "get", "/assistant/me");

    expect(r.status).toBe(403);
    expect(r.body.error?.code).toBe("ASSISTANT_INACTIVE");
    expect(ended).toHaveBeenCalledWith("inactive");
    expect(await m.tokens.hasSession()).toBe(false);
  });

  it("a revoked device ends the session with 'revoked'", async () => {
    const m = load();
    const ended = jest.fn();
    m.setOnSessionEnded(ended);
    await signedIn(m, "dev-1");

    m.mock.revokeDevice("asst-1", "dev-1");
    const r = await call(m, "get", "/assistant/me");

    expect(r.body.error?.code).toBe("DEVICE_REVOKED");
    expect(ended).toHaveBeenCalledWith("revoked");
    expect(await m.tokens.hasSession()).toBe(false);
  });

  it("revoking one device leaves the assistant's other device working", async () => {
    const m = load();
    await signedIn(m, "dev-2");
    m.mock.revokeDevice("asst-1", "dev-1");
    expect((await call(m, "get", "/assistant/me")).status).toBe(200);
  });

  it("a refresh answered ASSISTANT_INACTIVE ends the session as 'inactive'", async () => {
    const m = load();
    const ended = jest.fn();
    m.setOnSessionEnded(ended);
    await signedIn(m);
    m.mock.expireAllAccessTokens();
    m.mock.setAssistantActive("asst-1", false);

    await call(m, "get", "/assistant/me");

    expect(ended).toHaveBeenCalledWith("inactive");
  });

  it("an expired refresh token ends the session as 'sessionExpired'", async () => {
    const m = load();
    const ended = jest.fn();
    m.setOnSessionEnded(ended);
    await signedIn(m);
    m.mock.expireAllAccessTokens();
    m.mock.revokeRefreshTokensFor("asst-1");

    await call(m, "get", "/assistant/me");

    expect(ended).toHaveBeenCalledWith("sessionExpired");
    expect(await m.tokens.hasSession()).toBe(false);
  });

  it("SCN-AUTH-05: with no signal, an expired access token does NOT end the session", async () => {
    const m = load();
    const ended = jest.fn();
    m.setOnSessionEnded(ended);
    await signedIn(m);
    m.mock.expireAllAccessTokens();
    m.mock.mockControls.forceOffline = true;

    const r = await call(m, "get", "/assistant/me");

    expect(r.status).toBe(0); // no response at all
    expect(ended).not.toHaveBeenCalled();
    expect(await m.tokens.hasSession()).toBe(true);
  });

  it("a 500 during refresh does not end the session either", async () => {
    const m = load();
    const ended = jest.fn();
    m.setOnSessionEnded(ended);
    await signedIn(m);
    m.mock.expireAllAccessTokens();
    m.mock.mockControls.forceServerError = true;

    await call(m, "get", "/assistant/me");

    expect(ended).not.toHaveBeenCalled();
    expect(await m.tokens.hasSession()).toBe(true);
  });

  it("a replayed (already-rotated) refresh token cannot be used (SBR-15)", async () => {
    const m = load();
    const first = await signedIn(m);
    // Use the refresh token once…
    m.mock.expireAllAccessTokens();
    await call(m, "get", "/assistant/me");
    // …then try to replay the spent one directly.
    const replay = await call(m, "post", "/assistant/auth/refresh", {
      refreshToken: first.refreshToken,
    });
    expect(replay.status).toBe(401);
  });

  it("replaying a spent refresh token revokes the whole family for that device (SBR-15)", async () => {
    const m = load();
    const first = await signedIn(m);
    m.mock.expireAllAccessTokens();
    await call(m, "get", "/assistant/me"); // rotates: the client now holds a new refresh token
    const current = await m.tokens.getRefreshToken();

    const replay = await call(m, "post", "/assistant/auth/refresh", {
      refreshToken: first.refreshToken,
    });
    expect(replay.status).toBe(401);

    // The legitimate, newest token is dead too: sign in again.
    const after = await call(m, "post", "/assistant/auth/refresh", { refreshToken: current });
    expect(after.status).toBe(401);
  });

  it("logout revokes this device's refresh token; logout-all revokes every device's", async () => {
    const m = load();
    const a = await signedIn(m, "dev-1");
    const other = (await login(m, "+201000000001", "scanner-demo", "dev-2")).body.data;

    await call(m, "post", "/assistant/auth/logout");
    expect(
      (await call(m, "post", "/assistant/auth/refresh", { refreshToken: a.refreshToken })).status,
    ).toBe(401);
    // dev-2 is untouched…
    const still = await call(m, "post", "/assistant/auth/refresh", {
      refreshToken: other.refreshToken,
    });
    expect(still.status).toBe(200);

    // …until logout-all, called with dev-2's fresh token.
    await m.tokens.setTokens({
      accessToken: still.body.data.accessToken,
      refreshToken: still.body.data.refreshToken,
    });
    await call(m, "post", "/assistant/auth/logout-all");
    const dead = await call(m, "post", "/assistant/auth/refresh", {
      refreshToken: still.body.data.refreshToken,
    });
    expect(dead.status).toBe(401);
  });

  it("a public endpoint's own 401/403 never counts as a session event", async () => {
    const m = load();
    const ended = jest.fn();
    m.setOnSessionEnded(ended);

    await login(m, "+201000000001", "wrong-pass-1"); // 401
    await login(m, "+201000000003", "scanner-demo"); // 403 ASSISTANT_INACTIVE

    expect(ended).not.toHaveBeenCalled();
  });
});
