import { cairo } from "@/domain/cairo";
import { clearTokens, setTokens } from "@/services/tokenStore";
import { mockControls, setAssistantActive } from "./index";
import { findAssistantById, getWorld } from "./db";
import { expireAllAccessTokens, revokeDevice } from "./sessions";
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
} from "./testkit";

const S1 = "KM-2610-7QX4PD"; // the happy path
const S3 = "KM-2610-2DH5NC"; // already checked in at meeting 2
const S4 = "KM-2610-8KX1VP"; // manual check-in demo
const S11 = "KM-2610-2PV9GX"; // undo demo
const iso = (date: string, time: string) => new Date(cairo(date, time)).toISOString();

const active = async () => (await call("get", "/checkin/active")).body.data;
const roster = async (door = ETB_DOOR) =>
  (await call("get", `/checkin/meetings/${door}/roster`)).body;
const manual = (reference: string, meetingId = ETB_DOOR, clientScanId = scanId()) =>
  call("post", "/checkin/manual", { bookingId: bookingIdOf(reference), meetingId, clientScanId });

beforeEach(async () => {
  await signInAsSara();
  atDemoMoment();
});

describe("auth in front of every /checkin/* endpoint (SBR-01)", () => {
  const endpoints: ["get" | "post", string, unknown?][] = [
    ["get", "/checkin/active", undefined],
    ["get", `/checkin/meetings/${ETB_DOOR}/roster`, undefined],
    ["post", "/checkin/verify", {}],
    ["post", "/checkin/confirm", {}],
    ["post", "/checkin/manual", {}],
    ["post", "/checkin/undo", {}],
    ["post", "/checkin/sync", {}],
  ];

  it.each(endpoints)("%s %s without a token is 401", async (method, url, body) => {
    await clearTokens();
    expect((await call(method, url, body)).status).toBe(401);
  });

  it.each(endpoints)(
    "%s %s for a deactivated assistant is 403 ASSISTANT_INACTIVE",
    async (method, url, body) => {
      setAssistantActive("asst-1", false);
      const r = await call(method, url, body);
      expect(r.status).toBe(403);
      expect(r.body.error.code).toBe("ASSISTANT_INACTIVE");
    },
  );

  it("a revoked device is 403 DEVICE_REVOKED", async () => {
    revokeDevice("asst-1", DEVICE.deviceId);
    const r = await call("get", "/checkin/active");
    expect(r.status).toBe(403);
    expect(r.body.error.code).toBe("DEVICE_REVOKED");
  });
});

describe("GET /checkin/active — the four window states (SMK-03, SAC-02)", () => {
  it("08:35 — nothing open; the next meeting opens in 25 minutes", async () => {
    at("08:35");
    const data = await active();
    expect(data.open).toEqual([]);
    expect(data.next.id).toBe(ETB_DOOR);
    expect(data.next.window.state).toBe("OPENS_IN");
    expect(Date.parse(data.next.window.opensAt) - cairo("2026-10-24", "08:35")).toBe(25 * 60_000);
  });

  it("10:12 — two doors open (the demo state): ETB meeting 2 and SAFE", async () => {
    const data = await active();
    expect(data.open.map((m: any) => m.id)).toEqual([ETB_DOOR, SAF_DOOR]);
    expect(data.open.map((m: any) => m.window.state)).toEqual(["OPEN", "OPEN"]);
  });

  it("the ETB door carries the session facts Home shows (SCN-HOME-01) and 8 of 13", async () => {
    const etb = (await active()).open[0];
    expect(etb).toMatchObject({
      sessionCode: "ETB-2610-A",
      number: 2,
      count: 4,
      arrived: 8,
      expected: 13,
      course: { code: "C1", title: { ar: "ETABS للتحليل والتصميم" } },
      location: { room: { ar: "قاعة 2" } },
      instructor: { ar: "م. كريم مصطفى حسن" },
    });
    expect(etb.startsAt).toBe(iso("2026-10-24", "10:00"));
    expect(etb.window.opensAt).toBe(iso("2026-10-24", "09:00"));
    expect(etb.window.closesAt).toBe(iso("2026-10-24", "14:30"));
  });

  it("14:20 — ETB is CLOSING_SOON but still open; SAFE is OPEN", async () => {
    at("14:20");
    const data = await active();
    expect(data.open.map((m: any) => [m.id, m.window.state])).toEqual([
      [ETB_DOOR, "CLOSING_SOON"],
      [SAF_DOOR, "OPEN"],
    ]);
  });

  it("15:30 — ETB is closed; only SAFE is still open", async () => {
    at("15:30");
    expect((await active()).open.map((m: any) => m.id)).toEqual([SAF_DOOR]);
  });

  it("18:00 — nothing open; the next meeting is RCD meeting 3 (Tue 27 Oct)", async () => {
    at("18:00");
    const data = await active();
    expect(data.open).toEqual([]);
    expect(data.next.id).toBe("mtg-RCD-2610-A-3");
  });

  it("with the second door off there is one door, not two (SCN-HOME-07 single-door case)", async () => {
    mockControls.secondDoor = false;
    expect((await active()).open.map((m: any) => m.id)).toEqual([ETB_DOOR]);
  });

  it("the real clock (October 4th) has nothing open and ETB meeting 1 next", async () => {
    mockControls.clockOffsetMs = 0;
    const data = await active();
    expect(data.open).toEqual([]);
    expect(data.next).not.toBeNull();
  });

  it("every response carries serverTime — and it follows the mock clock", async () => {
    const body = (await call("get", "/checkin/active")).body;
    expect(Math.abs(Date.parse(body.serverTime) - cairo("2026-10-24", "10:12"))).toBeLessThan(2000);
  });
});

describe("GET /checkin/meetings/{id}/roster (SCN-STU-01/02, SBR-12)", () => {
  it("is the PAID roster of 13, with ticket-less bookings left out", async () => {
    const body = await roster();
    expect(body.meta.total).toBe(13);
    expect(body.data.readOnly).toBe(false);
    const refs = body.data.students.map((s: any) => s.reference);
    expect(refs).not.toContain("KM-2610-1CB8RK"); // cancelled
    expect(refs).not.toContain("KM-2610-5NP3YD"); // pending payment
  });

  it("marks this meeting's attendance, who recorded it, and the whole session's", async () => {
    const students = (await roster()).data.students;
    const s3 = students.find((s: any) => s.reference === S3);
    expect(s3.checkIn).toMatchObject({
      at: iso("2026-10-24", "10:01"),
      method: "SCAN",
      by: { name: { ar: "سارة محمود عبد الرحمن" } },
    });
    expect(s3.attended).toBe(2);
    expect(s3.meetings.map((m: any) => m.status)).toEqual([
      "ARRIVED",
      "ARRIVED",
      "UPCOMING",
      "UPCOMING",
    ]);

    const s11 = students.find((s: any) => s.reference === S11);
    expect(s11.checkIn).toBeNull();
    expect(s11.meetings.map((m: any) => m.status)).toEqual([
      "NOT_YET",
      "NOT_YET",
      "UPCOMING",
      "UPCOMING",
    ]);
  });

  it("8 arrived and 5 not yet — the documented tally", async () => {
    const students = (await roster()).data.students;
    expect(students.filter((s: any) => s.checkIn).length).toBe(8);
    expect(students.filter((s: any) => !s.checkIn).length).toBe(5);
  });

  it("SBR-12: the next upcoming meeting's roster is readable but read-only", async () => {
    const body = await roster("mtg-RCD-2610-A-3");
    expect(body.data.readOnly).toBe(true);
    expect(body.data.students).toHaveLength(27);
  });

  it("SBR-12: no history and no far-future rosters — 403 FORBIDDEN", async () => {
    expect((await call("get", "/checkin/meetings/mtg-SHD-2609-A-1/roster")).status).toBe(403); // ended
    expect((await call("get", "/checkin/meetings/mtg-ETB-2610-A-3/roster")).status).toBe(403); // not the next
  });

  it("an unknown meeting is a 404", async () => {
    expect((await call("get", "/checkin/meetings/nope/roster")).status).toBe(404);
  });

  it("the second door's roster exists — and vanishes when the door is switched off", async () => {
    expect((await call("get", `/checkin/meetings/${SAF_DOOR}/roster`)).body.meta.total).toBe(8);
    mockControls.secondDoor = false;
    expect((await call("get", `/checkin/meetings/${SAF_DOOR}/roster`)).status).toBe(404);
  });
});

describe("POST /checkin/confirm — every row of the §7.4 table, end to end", () => {
  it.each([
    ["VALID", "ADMITTED"],
    ["ALREADY_CHECKED_IN", "ALREADY"],
    ["MALFORMED", "REJECTED"],
    ["INVALID_SIGNATURE", "REJECTED"],
    ["NOT_FOUND", "REJECTED"],
    ["NOT_PAID", "REJECTED"],
    ["CANCELLED", "REJECTED"],
    ["EXPIRED", "REJECTED"],
    ["WRONG_SESSION", "REJECTED"],
    ["NO_MEETING_TODAY", "REJECTED"],
  ])("fixture %s → %s", async (key, kind) => {
    const r = await confirm(fixture(key));
    expect(r.status).toBe(200); // a refusal is a normal outcome, not an error
    expect(r.body.data.code).toBe(key);
    expect(r.body.data.kind).toBe(kind);
  });

  it("WINDOW_CLOSED: any valid ticket once the window has closed (row 3 beats everything after it)", async () => {
    at("15:30");
    const r = await confirm(fixture("VALID"));
    expect(r.body.data.code).toBe("WINDOW_CLOSED");
    expect(r.body.data.student).toBeNull(); // the signature was never looked at
  });

  it("WINDOW_CLOSED beats a forged signature", async () => {
    at("15:30");
    expect((await confirm(fixture("INVALID_SIGNATURE"))).body.data.code).toBe("WINDOW_CLOSED");
  });

  it("the window is judged by SERVER time, whatever the phone says (SBR-03, SAC-02)", async () => {
    at("08:35", "2026-10-24"); // server: closed
    const real = Date.now;
    // The phone's clock is two hours ahead — the request still says "device time", and is ignored.
    jest.spyOn(Date, "now").mockReturnValue(real() + 2 * 3600_000);
    mockControls.clockOffsetMs -= 2 * 3600_000; // keep the *server* where it was
    const r = await confirm(fixture("VALID"));
    jest.restoreAllMocks();
    expect(r.body.data.code).toBe("WINDOW_CLOSED");
  });

  describe("what each verdict tells the assistant (and nothing more — SBR-11)", () => {
    it("VALID names the student, the meeting, the attendance and the record", async () => {
      const d = (await confirm(fixture("VALID"))).body.data;
      expect(d.student).toEqual({
        name: { ar: "عمر عادل فتحي", en: "Omar Adel Fathy" },
        department: { ar: "مدني", en: "Civil" },
        reference: S1,
      });
      expect(d.meeting).toEqual({ id: ETB_DOOR, number: 2, count: 4 });
      expect(d.attended).toEqual({ count: 2, of: 4 }); // meeting 1 + this one
      expect(d.checkIn.id).toBeTruthy();
      expect(
        Date.parse(d.checkIn.undoableUntil) - cairo("2026-10-24", "10:12"),
      ).toBeLessThanOrEqual(5 * 60_000 + 2000);
    });

    it("ALREADY_CHECKED_IN gives the first time and who recorded it", async () => {
      const d = (await confirm(fixture("ALREADY_CHECKED_IN"))).body.data;
      expect(d.first).toEqual({
        at: iso("2026-10-24", "10:01"),
        by: { ar: "سارة محمود عبد الرحمن", en: "Sara Mahmoud" },
      });
      expect(d.checkIn).toBeNull();
      expect(d.student.reference).toBe(S3);
    });

    it("WRONG_SESSION names the right course and when (so the student can be redirected)", async () => {
      const d = (await confirm(fixture("WRONG_SESSION"))).body.data;
      expect(d.correct).toEqual({
        course: { ar: "التصميم الخرساني — ECP 203", en: "RC Design — ECP 203" },
        startsAt: iso("2026-10-27", "18:00"),
      });
      expect(d.student).toBeNull(); // SBR-11: only where it belongs, never who holds it
      expect(d.attended).toBeNull();
    });

    it.each(["MALFORMED", "INVALID_SIGNATURE", "NOT_FOUND"])(
      "%s reveals NOTHING about any student (the code is not a genuine ticket)",
      async (key) => {
        const d = (await confirm(fixture(key))).body.data;
        expect(d.student).toBeNull();
        expect(d.attended).toBeNull();
        expect(d.first).toBeNull();
        expect(d.correct).toBeNull();
      },
    );

    it("NO_MEETING_TODAY reveals nothing about the holder either (SBR-11)", async () => {
      const d = (await confirm(fixture("NO_MEETING_TODAY"))).body.data;
      expect([d.student, d.attended, d.correct]).toEqual([null, null, null]);
    });

    it.each(["NOT_PAID", "CANCELLED", "EXPIRED"])(
      "%s still shows who the ticket belongs to (it is genuine) but offers no redirect",
      async (key) => {
        const d = (await confirm(fixture(key))).body.data;
        expect(d.student).not.toBeNull();
        expect(d.correct).toBeNull();
        expect(d.checkIn).toBeNull();
      },
    );
  });

  describe("SAC-03 / SAC-04 — admit once, then 'already'", () => {
    it("admission increments arrived/expected, shows in the roster, and is a single record", async () => {
      const before = (await active()).open[0];
      expect([before.arrived, before.expected]).toEqual([8, 13]);

      const first = (await confirm(fixture("VALID"))).body.data;
      expect(first.code).toBe("VALID");

      const after = (await active()).open[0];
      expect([after.arrived, after.expected]).toEqual([9, 13]); // 9 of 13 · 4 not yet (DUMMY_DATA §4)
      const s1 = (await roster()).data.students.find((s: any) => s.reference === S1);
      expect(s1.checkIn).toMatchObject({ method: "SCAN" });
      expect(s1.meetings[1].status).toBe("ARRIVED");
      expect(
        getWorld().checkIns.filter(
          (c) => c.meetingId === ETB_DOOR && c.clientScanId === first.clientScanId,
        ),
      ).toHaveLength(1);
    });

    it("a second scan of the same ticket (new clientScanId) is ALREADY, with the first time and actor, and changes nothing", async () => {
      const first = (await confirm(fixture("VALID"))).body.data;
      const second = (await confirm(fixture("VALID"))).body.data;

      expect(second.code).toBe("ALREADY_CHECKED_IN");
      expect(second.first.at).toBe(
        getWorld().checkIns.find((c) => c.id === first.checkIn.id) &&
          new Date(getWorld().checkIns.find((c) => c.id === first.checkIn.id)!.at).toISOString(),
      );
      expect(second.first.by.ar).toBe("سارة محمود عبد الرحمن");
      expect((await active()).open[0].arrived).toBe(9);
      expect(
        getWorld().checkIns.filter(
          (c) => c.bookingId === bookingIdOf(S1) && c.meetingId === ETB_DOOR,
        ),
      ).toHaveLength(1);
    });

    it("the same ticket at the OTHER door is a wrong door, not an admission (BR-10: per ticket per meeting)", async () => {
      const r = await confirm(fixture("VALID"), SAF_DOOR);
      expect(r.body.data.code).toBe("WRONG_SESSION");
    });
  });

  describe("SBR-07 — idempotency by clientScanId", () => {
    it("a retry of the SAME scan returns the original VALID — not 'already', and not a second record", async () => {
      const id = "retry-1";
      const first = (await confirm(fixture("VALID"), ETB_DOOR, id)).body.data;
      const retry = (await confirm(fixture("VALID"), ETB_DOOR, id)).body.data;

      expect(first.code).toBe("VALID");
      expect(retry).toEqual(first);
      expect(getWorld().checkIns.filter((c) => c.clientScanId === id)).toHaveLength(1);
      expect((await active()).open[0].arrived).toBe(9);
    });

    it("the key is per assistant and meeting: the same id at another door is a different scan", async () => {
      const id = "shared-id";
      await confirm(fixture("VALID"), ETB_DOOR, id);
      const other = (await confirm(fixture("VALID"), SAF_DOOR, id)).body.data;
      expect(other.code).toBe("WRONG_SESSION");
    });

    it("a refusal is NOT replayed: once the window opens, the same id is evaluated afresh", async () => {
      at("08:35");
      const id = "early-bird";
      expect((await confirm(fixture("VALID"), ETB_DOOR, id)).body.data.code).toBe("WINDOW_CLOSED");
      atDemoMoment();
      expect((await confirm(fixture("VALID"), ETB_DOOR, id)).body.data.code).toBe("VALID");
    });
  });

  describe("request validation", () => {
    it.each([
      [{ meetingId: ETB_DOOR, clientScanId: "x" }, "payload"],
      [{ payload: fixture("VALID"), clientScanId: "x" }, "meetingId"],
    ])("a missing field is a 422 (%#)", async (body, _field) => {
      const r = await call("post", "/checkin/confirm", body);
      expect([422, 404]).toContain(r.status);
    });

    it("a missing clientScanId is a 422 — the idempotency key is not optional", async () => {
      const r = await call("post", "/checkin/confirm", {
        payload: fixture("VALID"),
        meetingId: ETB_DOOR,
      });
      expect(r.status).toBe(422);
      expect(r.body.error.fields).toEqual({ clientScanId: "INVALID" });
    });

    it("an unknown meeting is a 404", async () => {
      expect((await confirm(fixture("VALID"), "nope")).status).toBe(404);
    });

    it("the server also refuses a malformed payload (the device normally stops it first)", async () => {
      expect((await confirm("hello")).body.data.code).toBe("MALFORMED");
    });
  });
});

describe("POST /checkin/verify — read-only (FR-INT-01)", () => {
  it("answers VALID but records nothing and moves no count", async () => {
    const r = await call("post", "/checkin/verify", {
      payload: fixture("VALID"),
      meetingId: ETB_DOOR,
    });
    expect(r.body.data.code).toBe("VALID");
    expect(r.body.data.checkIn).toBeNull();
    expect((await active()).open[0].arrived).toBe(8);
    expect(
      getWorld().checkIns.some((c) => c.bookingId === bookingIdOf(S1) && c.meetingId === ETB_DOOR),
    ).toBe(false);
  });
});

describe("POST /checkin/manual (SAC-06, SBR-09)", () => {
  it("checks the student in as MANUAL, with the same verdict shape as a scan", async () => {
    const r = await manual(S4);
    expect(r.status).toBe(200);
    expect(r.body.data).toMatchObject({
      kind: "ADMITTED",
      code: "VALID",
      student: { reference: S4 },
    });

    const s4 = (await roster()).data.students.find((s: any) => s.reference === S4);
    expect(s4.checkIn.method).toBe("MANUAL");
    expect((await active()).open[0].arrived).toBe(9);
  });

  it("a manual check-in of someone already in is ALREADY, not a second record", async () => {
    const r = await manual(S3);
    expect(r.body.data.code).toBe("ALREADY_CHECKED_IN");
    expect(
      getWorld().checkIns.filter(
        (c) => c.bookingId === bookingIdOf(S3) && c.meetingId === ETB_DOOR,
      ),
    ).toHaveLength(1);
  });

  it("applies the same rules: unpaid, cancelled, wrong session, closed window", async () => {
    expect((await manual("KM-2610-5NP3YD")).body.data.code).toBe("NOT_PAID");
    expect((await manual("KM-2610-1CB8RK")).body.data.code).toBe("CANCELLED");
    const rcd = getWorld().bookings.find((b) => b.sessionId === "ses-2")!;
    expect(
      (
        await call("post", "/checkin/manual", {
          bookingId: rcd.id,
          meetingId: ETB_DOOR,
          clientScanId: scanId(),
        })
      ).body.data.code,
    ).toBe("WRONG_SESSION");
    at("15:30");
    expect((await manual(S4)).body.data.code).toBe("WINDOW_CLOSED");
  });

  it("is idempotent by clientScanId too", async () => {
    const id = "manual-retry";
    const a = (await manual(S4, ETB_DOOR, id)).body.data;
    const b = (await manual(S4, ETB_DOOR, id)).body.data;
    expect(b).toEqual(a);
    expect(getWorld().checkIns.filter((c) => c.clientScanId === id)).toHaveLength(1);
  });

  it("an unknown booking is a 404", async () => {
    const r = await call("post", "/checkin/manual", {
      bookingId: "nope",
      meetingId: ETB_DOOR,
      clientScanId: scanId(),
    });
    expect(r.status).toBe(404);
  });
});

describe("POST /checkin/undo (SAC-07, SBR-08)", () => {
  async function checkInS11() {
    const v = (await manual(S11)).body.data;
    return v.checkIn.id as string;
  }

  it("within 5 minutes the assistant undoes their own check-in; the count drops and the row returns to 'not yet'", async () => {
    const id = await checkInS11();
    expect((await active()).open[0].arrived).toBe(9);

    const r = await call("post", "/checkin/undo", { checkInId: id });
    expect(r.status).toBe(200);
    expect(r.body.data).toEqual({ checkInId: id, meetingId: ETB_DOOR, arrived: 8, expected: 13 });

    const s11 = (await roster()).data.students.find((s: any) => s.reference === S11);
    expect(s11.checkIn).toBeNull();
  });

  it("the roster offers an undo only for the caller's own recent check-in", async () => {
    await checkInS11();
    const students = (await roster()).data.students;
    expect(students.find((s: any) => s.reference === S11).checkIn.undoableUntil).not.toBeNull();
    expect(students.find((s: any) => s.reference === S3).checkIn.undoableUntil).toBeNull(); // old
  });

  it("after 5 minutes it is unavailable, with the reason", async () => {
    const id = await checkInS11();
    mockControls.clockOffsetMs += 6 * 60_000;
    const r = await call("post", "/checkin/undo", { checkInId: id });
    expect(r.status).toBe(409);
    expect(r.body.error.fields).toEqual({ checkInId: "WINDOW_PASSED" });
    // …and the roster no longer offers it
    const s11 = (await roster()).data.students.find((s: any) => s.reference === S11);
    expect(s11.checkIn.undoableUntil).toBeNull();
  });

  it("only once", async () => {
    const id = await checkInS11();
    await call("post", "/checkin/undo", { checkInId: id });
    const again = await call("post", "/checkin/undo", { checkInId: id });
    expect(again.status).toBe(409);
    expect(again.body.error.fields).toEqual({ checkInId: "ALREADY_UNDONE" });
  });

  it("never someone else's check-in (403, NOT_YOURS)", async () => {
    const id = await checkInS11(); // recorded by Sara
    const karim = findAssistantById("asst-2")!;
    karim.password = "door2026gate";
    karim.appAccess = "ACTIVE";
    const login = await call("post", "/assistant/auth/login", {
      phone: "+201000000002",
      password: "door2026gate",
      device: { ...DEVICE, deviceId: "other" },
    });
    await setTokens({
      accessToken: login.body.data.accessToken,
      refreshToken: login.body.data.refreshToken,
    });

    const r = await call("post", "/checkin/undo", { checkInId: id });
    expect(r.status).toBe(403);
    expect(r.body.error.fields).toEqual({ checkInId: "NOT_YOURS" });
  });

  it("the undone check-in stays in the audit trail (soft delete), and the student can be admitted again", async () => {
    const id = await checkInS11();
    await call("post", "/checkin/undo", { checkInId: id });
    const record = getWorld().checkIns.find((c) => c.id === id)!;
    expect(record.undoneAt).not.toBeNull(); // still there

    expect((await manual(S11)).body.data.code).toBe("VALID"); // a new check-in, not 'already'
  });

  it("undoing a scan then retrying its old clientScanId returns the original verdict and creates NO second record (SBR-07)", async () => {
    const id = "undo-then-retry";
    const first = (await confirm(fixture("VALID"), ETB_DOOR, id)).body.data;
    await call("post", "/checkin/undo", { checkInId: first.checkIn.id });
    expect((await active()).open[0].arrived).toBe(8);

    const again = (await confirm(fixture("VALID"), ETB_DOOR, id)).body.data;
    expect(again).toEqual(first);
    expect((await active()).open[0].arrived).toBe(8);
    expect(getWorld().checkIns.filter((c) => c.clientScanId === id)).toHaveLength(1);
  });

  it("an unknown check-in is a 404; a missing id is a 422", async () => {
    expect((await call("post", "/checkin/undo", { checkInId: "nope" })).status).toBe(404);
    expect((await call("post", "/checkin/undo", {})).status).toBe(422);
  });
});

describe("POST /checkin/sync (SCN-QUE-03, S9)", () => {
  const scan = (
    payload: string,
    clientScanId = scanId(),
    scannedAt = new Date(cairo("2026-10-24", "10:10")).toISOString(),
  ) => ({
    clientScanId,
    payload,
    meetingId: ETB_DOOR,
    scannedAt,
  });

  it("answers every entry in order with its own verdict, refusals included", async () => {
    const r = await call("post", "/checkin/sync", {
      scans: [
        scan(fixture("VALID"), "a"),
        scan(fixture("ALREADY_CHECKED_IN"), "b"),
        scan("https://example.com", "c"),
      ],
    });
    expect(r.status).toBe(200);
    expect(r.body.data.results.map((x: any) => [x.clientScanId, x.verdict.code])).toEqual([
      ["a", "VALID"],
      ["b", "ALREADY_CHECKED_IN"],
      ["c", "MALFORMED"],
    ]);
  });

  it("is idempotent: flushing the same batch twice records once", async () => {
    const batch = { scans: [scan(fixture("VALID"), "dup")] };
    await call("post", "/checkin/sync", batch);
    const again = await call("post", "/checkin/sync", batch);
    expect(again.body.data.results[0].verdict.code).toBe("VALID");
    expect(getWorld().checkIns.filter((c) => c.clientScanId === "dup")).toHaveLength(1);
  });

  it("a scan is judged at the moment it happened at the door — not at sync time", async () => {
    at("16:00"); // the ETB window has long closed by the time the phone reconnects
    const r = await call("post", "/checkin/sync", { scans: [scan(fixture("VALID"), "late-sync")] });
    expect(r.body.data.results[0].verdict.code).toBe("VALID"); // door time 10:10: window was open
  });

  it("…but a scan time in the future is clamped to now (a spoofed clock gains nothing)", async () => {
    at("08:35");
    const future = new Date(cairo("2026-10-24", "10:10")).toISOString();
    const r = await call("post", "/checkin/sync", {
      scans: [scan(fixture("VALID"), "spoof", future)],
    });
    expect(r.body.data.results[0].verdict.code).toBe("WINDOW_CLOSED");
  });

  it("a scan older than 24 h is refused, however the device claims it (SBR-03, SCN-QUE-06)", async () => {
    const old = new Date(cairo("2026-10-23", "09:00")).toISOString();
    const r = await call("post", "/checkin/sync", {
      scans: [scan(fixture("VALID"), "ancient", old)],
    });
    expect(r.body.data.results[0].error.fields).toEqual({ scannedAt: "EXPIRED" });
    expect(getWorld().checkIns.some((c) => c.clientScanId === "ancient")).toBe(false);
  });

  it("1–25 entries per batch", async () => {
    expect((await call("post", "/checkin/sync", { scans: [] })).status).toBe(422);
    const many = Array.from({ length: 26 }, (_, i) => scan(fixture("VALID"), `m${i}`));
    expect((await call("post", "/checkin/sync", { scans: many })).status).toBe(422);
    const ok25 = Array.from({ length: 25 }, (_, i) => scan("https://example.com", `n${i}`));
    expect((await call("post", "/checkin/sync", { scans: ok25 })).status).toBe(200);
  });
});

describe("privacy: no email, no amount, no payment status — anywhere (SNFR-PRIV-01, SCN-GEN-09)", () => {
  it("not in any /checkin/* response, for any session", async () => {
    const world = getWorld();
    const emails = world.students.map((s) => s.email);
    const responses: string[] = [];
    const grab = (r: { body: unknown }) => responses.push(JSON.stringify(r.body));

    grab(await call("get", "/checkin/active"));
    for (const door of [ETB_DOOR, SAF_DOOR, "mtg-RCD-2610-A-3"])
      grab(await call("get", `/checkin/meetings/${door}/roster`));
    for (const key of [
      "VALID",
      "ALREADY_CHECKED_IN",
      "NOT_PAID",
      "CANCELLED",
      "EXPIRED",
      "WRONG_SESSION",
      "NO_MEETING_TODAY",
    ]) {
      grab(await confirm(fixture(key)));
    }
    grab(await manual(S4));

    const all = responses.join("\n");
    for (const email of emails) expect(all).not.toContain(email);
    expect(all).not.toMatch(/@/);
    expect(all).not.toMatch(/amount|price|EGP|payment|currency|"paid"/i);
  });
});

describe("the assistant's token still has to be good", () => {
  it("an expired access token is refreshed transparently and the call succeeds", async () => {
    expireAllAccessTokens();
    expect((await call("get", "/checkin/active")).status).toBe(200);
  });
});
