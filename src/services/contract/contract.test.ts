import type { z } from "zod";
import { clearTokens } from "@/services/tokenStore";
import { mockControls, setAssistantActive } from "@/services/mock";
import { findAssistantById } from "@/services/mock/db";
import {
  DEVICE,
  ETB_DOOR,
  SAF_DOOR,
  at,
  atDemoMoment,
  bookingIdOf,
  call,
  confirm,
  fixture,
  scanId,
  signInAsSara,
} from "@/services/mock/testkit";
import {
  activateSchema,
  activeSchema,
  authResultSchema,
  avatarSchema,
  emptySchema,
  errorSchema,
  meSchema,
  refreshSchema,
  rosterSchema,
  syncSchema,
  undoSchema,
  verdictSchema,
} from "./schemas";

/**
 * One test per endpoint of SRS §7.3: the response must match its strict schema — right shape,
 * right types, and **no field the contract does not name** (which is how "no email, no amount"
 * is enforced). In S11 this file runs against the staging backend by changing one environment
 * variable; until then it runs against the mock, which therefore cannot drift from the contract.
 */

function expectShape<T extends z.ZodTypeAny>(schema: T, value: unknown) {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new Error(
      `Response does not match the contract:\n${JSON.stringify(result.error.issues, null, 2)}`,
    );
  }
}

beforeEach(async () => {
  await signInAsSara();
  atDemoMoment();
});

describe("assistant auth", () => {
  it("POST /assistant/auth/login", async () => {
    const r = await call("post", "/assistant/auth/login", {
      phone: "+201000000001",
      password: "scanner-demo",
      device: DEVICE,
    });
    expect(r.status).toBe(200);
    expectShape(authResultSchema, r.body);
  });

  it("POST /assistant/auth/activate", async () => {
    mockControls.clockOffsetMs = 0; // the demo moment is after A2's code expired (11 Oct)
    const r = await call("post", "/assistant/auth/activate", {
      phone: "+201000000002",
      code: "K7P2QX9M",
      device: DEVICE,
    });
    expectShape(activateSchema, r.body);
  });

  it("POST /assistant/auth/set-password", async () => {
    mockControls.clockOffsetMs = 0;
    const act = await call("post", "/assistant/auth/activate", {
      phone: "+201000000002",
      code: "K7P2QX9M",
      device: DEVICE,
    });
    const r = await call("post", "/assistant/auth/set-password", {
      activationTicket: act.body.data.activationTicket,
      password: "door2026gate",
    });
    expectShape(authResultSchema, r.body);
  });

  it("POST /assistant/auth/refresh", async () => {
    const login = await call("post", "/assistant/auth/login", {
      phone: "+201000000001",
      password: "scanner-demo",
      device: DEVICE,
    });
    const r = await call("post", "/assistant/auth/refresh", {
      refreshToken: login.body.data.refreshToken,
    });
    expectShape(refreshSchema, r.body);
  });

  it("POST /assistant/auth/logout and /logout-all", async () => {
    expectShape(emptySchema, (await call("post", "/assistant/auth/logout")).body);
    await signInAsSara();
    expectShape(emptySchema, (await call("post", "/assistant/auth/logout-all")).body);
  });
});

describe("assistant profile", () => {
  it("GET /assistant/me", async () => {
    expectShape(meSchema, (await call("get", "/assistant/me")).body);
  });

  it("PATCH /assistant/me", async () => {
    const r = await call("patch", "/assistant/me", { email: "sara.new@example.com" });
    expectShape(meSchema, r.body);
  });

  it("POST /assistant/me/password", async () => {
    expectShape(
      emptySchema,
      (
        await call("post", "/assistant/me/password", {
          currentPassword: "scanner-demo",
          newPassword: "door2026gate",
        })
      ).body,
    );
  });

  it("POST /assistant/me/avatar", async () => {
    expectShape(avatarSchema, (await call("post", "/assistant/me/avatar", new FormData())).body);
  });
});

describe("check-in", () => {
  it("GET /checkin/active — with two doors open and a next meeting", async () => {
    const r = await call("get", "/checkin/active");
    expectShape(activeSchema, r.body);
    expect(r.body.data.open).toHaveLength(2);
    expect(r.body.data.next).not.toBeNull();
  });

  it("GET /checkin/active — nothing open, nothing scheduled soon", async () => {
    at("18:00");
    expectShape(activeSchema, (await call("get", "/checkin/active")).body);
  });

  it("GET /checkin/meetings/{id}/roster — open, and read-only", async () => {
    expectShape(rosterSchema, (await call("get", `/checkin/meetings/${ETB_DOOR}/roster`)).body);
    expectShape(rosterSchema, (await call("get", `/checkin/meetings/${SAF_DOOR}/roster`)).body);
    expectShape(
      rosterSchema,
      (await call("get", "/checkin/meetings/mtg-RCD-2610-A-3/roster")).body,
    );
  });

  it.each([
    "VALID",
    "ALREADY_CHECKED_IN",
    "MALFORMED",
    "INVALID_SIGNATURE",
    "NOT_FOUND",
    "NOT_PAID",
    "CANCELLED",
    "EXPIRED",
    "WRONG_SESSION",
    "NO_MEETING_TODAY",
  ])("POST /checkin/confirm — %s", async (key) => {
    expectShape(verdictSchema, (await confirm(fixture(key))).body);
  });

  it("POST /checkin/confirm — WINDOW_CLOSED", async () => {
    at("15:30");
    const r = await confirm(fixture("VALID"));
    expectShape(verdictSchema, r.body);
    expect(r.body.data.code).toBe("WINDOW_CLOSED");
  });

  it("POST /checkin/verify", async () => {
    expectShape(
      verdictSchema,
      (await call("post", "/checkin/verify", { payload: fixture("VALID"), meetingId: ETB_DOOR }))
        .body,
    );
  });

  it("POST /checkin/manual", async () => {
    const r = await call("post", "/checkin/manual", {
      bookingId: bookingIdOf("KM-2610-8KX1VP"),
      meetingId: ETB_DOOR,
      clientScanId: scanId(),
    });
    expectShape(verdictSchema, r.body);
  });

  it("POST /checkin/undo", async () => {
    const v = await call("post", "/checkin/manual", {
      bookingId: bookingIdOf("KM-2610-2PV9GX"),
      meetingId: ETB_DOOR,
      clientScanId: scanId(),
    });
    expectShape(
      undoSchema,
      (await call("post", "/checkin/undo", { checkInId: v.body.data.checkIn.id })).body,
    );
  });

  it("POST /checkin/sync — verdicts and per-entry errors", async () => {
    const door = { meetingId: ETB_DOOR, scannedAt: new Date().toISOString() };
    const r = await call("post", "/checkin/sync", {
      scans: [
        { ...door, clientScanId: "s1", payload: fixture("VALID") },
        { ...door, clientScanId: "s2", payload: "https://example.com" },
        { ...door, meetingId: "nope", clientScanId: "s3", payload: fixture("VALID") },
      ],
    });
    expectShape(syncSchema, r.body);
    expect(r.body.data.results).toHaveLength(3);
  });
});

describe("errors share one envelope (SRS §7.2)", () => {
  const errors: [string, () => Promise<{ status: number; body: unknown }>, number][] = [
    [
      "401 UNAUTHENTICATED",
      async () => {
        await clearTokens();
        return call("get", "/assistant/me");
      },
      401,
    ],
    [
      "403 ASSISTANT_INACTIVE",
      async () => {
        setAssistantActive("asst-1", false);
        return call("get", "/checkin/active");
      },
      403,
    ],
    ["403 FORBIDDEN", async () => call("get", "/checkin/meetings/mtg-ETB-2610-A-3/roster"), 403],
    ["404 NOT_FOUND", async () => call("get", "/checkin/meetings/nope/roster"), 404],
    [
      "409 CONFLICT",
      async () => {
        const a = findAssistantById("asst-1")!;
        a.consumedActivationCode = "K7P2QX9M";
        return call("post", "/assistant/auth/activate", {
          phone: "01000000001",
          code: "K7P2QX9M",
          device: DEVICE,
        });
      },
      409,
    ],
    [
      "422 VALIDATION_FAILED",
      async () => call("post", "/checkin/confirm", { meetingId: ETB_DOOR }),
      422,
    ],
    [
      "429 RATE_LIMITED",
      async () => {
        for (let i = 0; i < 10; i++)
          await call("post", "/assistant/auth/login", {
            phone: "01000000001",
            password: `wrong-pass-${i}`,
            device: DEVICE,
          });
        return call("post", "/assistant/auth/login", {
          phone: "01000000001",
          password: "scanner-demo",
          device: DEVICE,
        });
      },
      429,
    ],
    [
      "500",
      async () => {
        mockControls.forceServerError = true;
        return call("get", "/assistant/me");
      },
      500,
    ],
  ];

  it.each(errors)("%s", async (_label, run, status) => {
    const r = await run();
    expect(r.status).toBe(status);
    expectShape(errorSchema, r.body);
  });
});

describe("the contract itself rejects what must never be sent", () => {
  const verdict = () => ({
    data: {
      clientScanId: "x",
      kind: "ADMITTED",
      code: "VALID",
      student: null,
      meeting: null,
      attended: null,
      first: null,
      correct: null,
      checkIn: null,
    },
    serverTime: new Date().toISOString(),
  });

  it("accepts a clean verdict", () => {
    expect(verdictSchema.safeParse(verdict()).success).toBe(true);
  });

  it("a student with an email is not a valid verdict (SNFR-PRIV-01)", () => {
    const v: any = verdict();
    v.data.student = {
      name: { ar: "س", en: null },
      department: { ar: "مدني", en: "Civil" },
      reference: "KM-2610-7QX4PD",
      email: "x@y.com",
    };
    expect(verdictSchema.safeParse(v).success).toBe(false);
  });

  it("a roster row with an amount or a payment status is not valid", () => {
    const row: any = {
      bookingId: "b",
      reference: "KM-2610-7QX4PD",
      name: { ar: "س", en: null },
      department: { ar: "م", en: "C" },
      phone: "01000000101",
      checkIn: null,
      attended: 0,
      meetings: [],
    };
    expect(
      rosterSchema.safeParse({
        data: { meetingId: "m", readOnly: false, students: [row] },
        meta: { total: 1 },
        serverTime: new Date().toISOString(),
      }).success,
    ).toBe(true);
    for (const extra of [{ amount: 1500 }, { paymentStatus: "PAID" }, { email: "a@b.co" }]) {
      const bad = {
        data: { meetingId: "m", readOnly: false, students: [{ ...row, ...extra }] },
        meta: { total: 1 },
        serverTime: new Date().toISOString(),
      };
      expect(rosterSchema.safeParse(bad).success).toBe(false);
    }
  });

  it("an unknown verdict code is not valid", () => {
    const v: any = verdict();
    v.data.code = "SOMETHING_NEW";
    expect(verdictSchema.safeParse(v).success).toBe(false);
  });
});
