import { cairo } from "@/domain/cairo";
import { isTicketPayloadShape, parseTicketPayload } from "@/domain/verdict";
import { normalizePhone } from "@/domain/phone";
import { ticketPayload, verifyTicketSignature } from "../crypto";
import { buildFixtures, buildWorld } from "./world";

const world = buildWorld();
const sessionByCode = (code: string) => world.sessions.find((s) => s.code === code)!;
const paid = (code: string) =>
  world.bookings.filter((b) => b.sessionId === sessionByCode(code).id && b.status === "PAID");

describe("the seeded world (docs/DUMMY_DATA.md §3–§5)", () => {
  it("is deterministic: the same seed builds the same world, byte for byte (SMK-02)", () => {
    expect(JSON.stringify(buildWorld())).toBe(JSON.stringify(world));
  });

  it("has the five sessions of DUMMY_DATA §3, one of them scanner-only", () => {
    expect(world.sessions.map((s) => s.code)).toEqual([
      "ETB-2610-A",
      "RCD-2610-A",
      "SHD-2609-A",
      "STL-2611-A",
      "SAF-2610-X",
    ]);
    expect(world.sessions.filter((s) => s.scannerOnly).map((s) => s.code)).toEqual(["SAF-2610-X"]);
  });

  it("meeting counts and times (Cairo wall-clock, across the October DST change)", () => {
    const etb = world.meetings.filter((m) => m.sessionId === sessionByCode("ETB-2610-A").id);
    expect(etb).toHaveLength(4);
    expect(etb[1].startsAt).toBe(cairo("2026-10-24", "10:00"));
    expect(etb[1].endsAt).toBe(cairo("2026-10-24", "14:00"));
    expect(etb[2].startsAt).toBe(Date.parse("2026-10-31T08:00:00Z")); // UTC+2 after the 29th
    expect(
      world.meetings.filter((m) => m.sessionId === sessionByCode("RCD-2610-A").id),
    ).toHaveLength(5);
    expect(
      world.meetings.filter((m) => m.sessionId === sessionByCode("SHD-2609-A").id),
    ).toHaveLength(4);
    expect(
      world.meetings.filter((m) => m.sessionId === sessionByCode("STL-2611-A").id),
    ).toHaveLength(1);
  });

  it("the second door overlaps ETB meeting 2, so two doors are open together (SCN-HOME-07)", () => {
    const etb2 = world.meetings.find((m) => m.id === "mtg-ETB-2610-A-2")!;
    const saf = world.meetings.find((m) => m.id === "mtg-SAF-2610-X-1")!;
    // windows: ETB 09:00–14:30, SAF 10:00–17:30 → open together 10:00–14:30
    const etbWin = [etb2.startsAt - 3_600_000, etb2.endsAt + 1_800_000];
    const safWin = [saf.startsAt - 3_600_000, saf.endsAt + 1_800_000];
    expect(Math.max(etbWin[0], safWin[0])).toBe(cairo("2026-10-24", "10:00"));
    expect(Math.min(etbWin[1], safWin[1])).toBe(cairo("2026-10-24", "14:30"));
  });

  it.each([
    ["ETB-2610-A", 13],
    ["RCD-2610-A", 27],
    ["SHD-2609-A", 25],
    ["STL-2611-A", 9],
    ["SAF-2610-X", 8],
  ])("%s has %i paid bookings", (code, n) => {
    expect(paid(code)).toHaveLength(n);
  });

  it("the cancelled and the unpaid bookings exist but are not paid (the roster is PAID only)", () => {
    const etb = sessionByCode("ETB-2610-A");
    const statuses = world.bookings.filter((b) => b.sessionId === etb.id).map((b) => b.status);
    expect(statuses.filter((s) => s === "CANCELLED")).toHaveLength(1);
    expect(statuses.filter((s) => s === "PENDING_PAYMENT")).toHaveLength(1);
    expect(paid("ETB-2610-A").map((b) => b.reference)).not.toContain("KM-2610-1CB8RK");
  });

  it("the documented demo state: 8 of 13 arrived at meeting 2 — S2, S3, S6, S8, S10, S12, S13, S14", () => {
    const arrived = world.checkIns.filter((c) => c.meetingId === "mtg-ETB-2610-A-2");
    const refs = arrived
      .map((c) => world.bookings.find((b) => b.id === c.bookingId)!.reference)
      .sort();
    expect(refs).toEqual(
      [
        "KM-2610-3MZ8RA", // S2
        "KM-2610-2DH5NC", // S3
        "KM-2610-4WK9NB", // S6
        "KM-2610-9ZN4HM", // S8
        "KM-2610-7TM3WD", // S10
        "KM-2610-6HR1LQ", // S12
        "KM-2610-3XK5NF", // S13
        "KM-2610-8BG4VT", // S14
      ].sort(),
    );
  });

  it("S1 (the happy-path student) has NOT arrived at meeting 2, or the demo turns amber", () => {
    const s1 = world.bookings.find((b) => b.reference === "KM-2610-7QX4PD")!;
    const t = world.tickets.find((x) => x.bookingId === s1.id)!;
    expect(
      world.checkIns.filter((c) => c.ticketId === t.id && c.meetingId === "mtg-ETB-2610-A-2"),
    ).toHaveLength(0);
  });

  it("S3's meeting-2 check-in is the 'already' fixture: 10:01 by Sara", () => {
    const s3 = world.bookings.find((b) => b.reference === "KM-2610-2DH5NC")!;
    const t = world.tickets.find((x) => x.bookingId === s3.id)!;
    const c = world.checkIns.find(
      (x) => x.ticketId === t.id && x.meetingId === "mtg-ETB-2610-A-2",
    )!;
    expect(c.at).toBe(cairo("2026-10-24", "10:01"));
    expect(c.byAssistantId).toBe("asst-1");
  });

  it("the longest name and the longest department are in the roster to stress every layout", () => {
    const names = paid("ETB-2610-A").map(
      (b) => world.students.find((s) => s.id === b.studentId)!.name.ar,
    );
    expect(names).toContain("عبد الرحمن محمد عبد العظيم الشربيني");
    const depts = paid("ETB-2610-A").map(
      (b) => world.students.find((s) => s.id === b.studentId)!.department.en,
    );
    expect(depts).toContain("Environmental Engineering");
  });

  it("Arabic-only students exist (en is null) — the app must cope", () => {
    expect(world.students.some((s) => s.name.en === null)).toBe(true);
  });

  it("no seeded student is called 'Test Student NNN' — real names find real layout bugs", () => {
    for (const s of world.students)
      expect(`${s.name.ar} ${s.name.en}`).not.toMatch(/test student/i);
  });

  describe("integrity", () => {
    it("references and ticket ids are unique", () => {
      const refs = world.bookings.map((b) => b.reference);
      const ids = world.tickets.map((t) => t.id);
      expect(new Set(refs).size).toBe(refs.length);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it("every booking has exactly one ticket, and every reference is KM-yymm-XXXXXX", () => {
      for (const b of world.bookings) {
        expect(world.tickets.filter((t) => t.bookingId === b.id)).toHaveLength(1);
        expect(b.reference).toMatch(/^KM-\d{4}-[0-9A-Z]{6}$/);
      }
    });

    it("every phone is a valid Egyptian mobile in national form", () => {
      for (const s of world.students) expect(normalizePhone(s.phone)).toBe(s.phone);
    });

    it("every ticket's payload has the shape the app checks, and its own signature verifies", () => {
      for (const t of world.tickets) {
        const payload = ticketPayload(t.id);
        expect(isTicketPayloadShape(payload)).toBe(true);
        const parsed = parseTicketPayload(payload)!;
        expect(verifyTicketSignature(parsed.ticketId, parsed.signature)).toBe(true);
      }
    });

    it("the ids look like v4 UUIDs", () => {
      for (const t of world.tickets) {
        expect(t.id).toMatch(
          /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
        );
      }
    });

    it("no check-in refers to something that does not exist", () => {
      for (const c of world.checkIns) {
        expect(world.tickets.some((t) => t.id === c.ticketId)).toBe(true);
        expect(world.meetings.some((m) => m.id === c.meetingId)).toBe(true);
      }
    });

    it("the database holds emails and amounts — so the 'never leaks' contract tests mean something", () => {
      expect(world.students.every((s) => s.email.includes("@"))).toBe(true);
      expect(world.bookings.every((b) => b.amountEgp > 0)).toBe(true);
    });
  });
});

describe("the verdict fixtures (DUMMY_DATA §5)", () => {
  const fixtures = buildFixtures(world);

  it("has one fixture per verdict that can be produced from a QR code", () => {
    expect(Object.keys(fixtures).sort()).toEqual(
      [
        "ALREADY_CHECKED_IN",
        "CANCELLED",
        "EXPIRED",
        "INVALID_SIGNATURE",
        "MALFORMED",
        "NOT_FOUND",
        "NOT_PAID",
        "NO_MEETING_TODAY",
        "VALID",
        "WRONG_SESSION",
      ].sort(),
    );
  });

  it("MALFORMED is not a ticket; every other fixture has the ticket shape", () => {
    expect(isTicketPayloadShape(fixtures.MALFORMED.payload)).toBe(false);
    for (const [key, f] of Object.entries(fixtures)) {
      if (key !== "MALFORMED") expect(isTicketPayloadShape(f.payload)).toBe(true);
    }
  });

  it("INVALID_SIGNATURE differs from the valid ticket in exactly the last character", () => {
    const good = fixtures.VALID.payload;
    const bad = fixtures.INVALID_SIGNATURE.payload;
    expect(bad).not.toBe(good);
    expect(bad.slice(0, -1)).toBe(good.slice(0, -1));
    const parsed = parseTicketPayload(bad)!;
    expect(verifyTicketSignature(parsed.ticketId, parsed.signature)).toBe(false);
  });

  it("NOT_FOUND carries a *valid* signature for an id that does not exist", () => {
    const parsed = parseTicketPayload(fixtures.NOT_FOUND.payload)!;
    expect(verifyTicketSignature(parsed.ticketId, parsed.signature)).toBe(true);
    expect(world.tickets.some((t) => t.id === parsed.ticketId)).toBe(false);
  });
});
