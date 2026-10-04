import { computeWindow, getWindowState, isScanOpen } from "@/domain/window";
import type { ScanWindow } from "@/domain/window";
import {
  decideVerdict,
  parseTicketPayload,
  verdictKind,
  WRONG_DOOR_HORIZON_DAYS,
} from "@/domain/verdict";
import type { Verdict, VerdictCode } from "@/domain/verdict";
import type {
  ActiveMeeting,
  ActiveResponse,
  CheckInInfo,
  RosterMeetingStatus,
  RosterResponse,
  RosterStudent,
} from "@/domain/session";
import { mockControls, mockNow } from "../controls";
import { ticketPayload, verifyTicketSignature } from "../crypto";
import { anyQrMap, findAssistantById, getWorld, idempotency, nextCheckInId, settings } from "../db";
import { fail, ok } from "../respond";
import type { BookingRec, CheckInRec, MeetingRec, SessionRec, TicketRec } from "../seed/world";
import type { MockResponse, Route } from "../types";
import { authenticate, isErrorResponse } from "./guard";
import type { Authenticated } from "./guard";

/**
 * `/checkin/*` — SRS §7.3, §7.4. The decision itself is `decideVerdict` (the same pure function
 * the backend team ports); this file gathers the facts and shapes the answer. Verdicts, refusals
 * included, are HTTP 200 — they are normal outcomes, not errors. Only a dead session (403
 * `ASSISTANT_INACTIVE` / `DEVICE_REVOKED`), a bad request or a missing record is an error.
 */

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
/** SCN-QUE-06: a queued scan older than this is refused — the device clock cannot be trusted further back. */
const QUEUE_MAX_AGE_MS = DAY;
const iso = (ms: number) => new Date(ms).toISOString();

// ── Reading the world ──────────────────────────────────────────────────────────────────────────

function visibleMeetings(): MeetingRec[] {
  const { meetings, sessions } = getWorld();
  if (mockControls.secondDoor) return meetings;
  const hidden = new Set(sessions.filter((s) => s.scannerOnly).map((s) => s.id));
  return meetings.filter((m) => !hidden.has(m.sessionId));
}

const sessionOf = (m: MeetingRec): SessionRec =>
  getWorld().sessions.find((s) => s.id === m.sessionId) as SessionRec;

const meetingsOfSession = (sessionId: string) =>
  getWorld().meetings.filter((m) => m.sessionId === sessionId);

const windowOf = (m: MeetingRec): ScanWindow =>
  computeWindow(
    m.startsAt,
    m.endsAt,
    settings.scanOpensBeforeMinutes,
    settings.scanClosesAfterMinutes,
  );

const liveCheckIns = () => getWorld().checkIns.filter((c) => c.undoneAt === null);

const arrivedFor = (meetingId: string) =>
  liveCheckIns().filter((c) => c.meetingId === meetingId).length;

const expectedFor = (sessionId: string) =>
  getWorld().bookings.filter((b) => b.sessionId === sessionId && b.status === "PAID").length;

function toActive(m: MeetingRec, now: number): ActiveMeeting {
  const session = sessionOf(m);
  const win = windowOf(m);
  return {
    id: m.id,
    sessionId: session.id,
    sessionCode: session.code,
    course: session.course,
    number: m.number,
    count: meetingsOfSession(session.id).length,
    startsAt: iso(m.startsAt),
    endsAt: iso(m.endsAt),
    window: {
      opensAt: iso(win.opensAt),
      closesAt: iso(win.closesAt),
      state: getWindowState(now, win),
    },
    location: session.location,
    instructor: session.instructor,
    arrived: arrivedFor(m.id),
    expected: expectedFor(session.id),
  };
}

/** The earliest meeting whose window has not opened yet. */
function nextUpcoming(now: number): MeetingRec | null {
  return (
    visibleMeetings()
      .filter((m) => now < windowOf(m).opensAt)
      .sort((a, b) => a.startsAt - b.startsAt)[0] ?? null
  );
}

// ── The verdict ────────────────────────────────────────────────────────────────────────────────

type Mode = "confirm" | "verify" | "manual";

interface Evaluation {
  payload?: string;
  booking?: BookingRec;
  meeting: MeetingRec;
  clientScanId: string;
  caller: Authenticated;
  now: number;
  mode: Mode;
}

function evaluate(input: Evaluation): Verdict {
  const { meeting, caller, now, mode } = input;
  const world = getWorld();

  // 1. Who is the ticket? A scan reads it from the payload; a manual check-in names the booking.
  const parsed = mode === "manual" ? null : parseTicketPayload(input.payload ?? "");
  let ticket: TicketRec | undefined;
  let booking: BookingRec | undefined;
  if (mode === "manual") {
    booking = input.booking;
    ticket = booking ? world.tickets.find((t) => t.bookingId === booking?.id) : undefined;
  } else if (parsed) {
    ticket = world.tickets.find((t) => t.id === parsed.ticketId);
    booking = ticket ? world.bookings.find((b) => b.id === ticket?.bookingId) : undefined;
  }

  const signatureValid =
    mode === "manual"
      ? true
      : parsed !== null && verifyTicketSignature(parsed.ticketId, parsed.signature);
  const windowOpen = isScanOpen(getWindowState(now, windowOf(meeting)));

  const otherSessionHasUpcomingMeeting =
    booking !== undefined &&
    meetingsOfSession(booking.sessionId).some(
      (m) => m.endsAt >= now && m.startsAt <= now + WRONG_DOOR_HORIZON_DAYS * DAY,
    );

  const existing = ticket
    ? liveCheckIns()
        .filter((c) => c.ticketId === ticket?.id && c.meetingId === meeting.id)
        .sort((a, b) => a.at - b.at)[0]
    : undefined;

  // 2. The decision — one pure function, the order of SRS §7.4.
  const code = decideVerdict({
    shapeValid: mode === "manual" ? true : parsed !== null,
    assistantActive: true, // rows 1–2 were answered by the auth guard (403) before this point
    deviceRevoked: false,
    windowOpen,
    signatureValid,
    ticketFound: ticket !== undefined && booking !== undefined,
    bookingStatus: booking?.status ?? null,
    ticketStatus: ticket?.status ?? null,
    sameSession: booking?.sessionId === meeting.sessionId,
    otherSessionHasUpcomingMeeting,
    alreadyCheckedIn: existing !== undefined,
  }) as VerdictCode;

  // 3. A VALID scan records the check-in (confirm / manual only — verify is read-only).
  let created: CheckInRec | null = null;
  if (code === "VALID" && mode !== "verify" && ticket && booking) {
    created = {
      id: nextCheckInId(),
      ticketId: ticket.id,
      bookingId: booking.id,
      meetingId: meeting.id,
      at: now,
      byAssistantId: caller.assistant.id,
      method: mode === "manual" ? "MANUAL" : "SCAN",
      clientScanId: input.clientScanId,
      undoneAt: null,
    };
    world.checkIns.push(created);
  }

  // 4. The answer. The student appears only for a ticket that is genuine and the centre's own
  //    (SBR-11): never for a code we could not verify, nor before the window check (row 3 comes
  //    first, so the signature was never looked at). A ticket for ANOTHER session reveals only
  //    where it belongs (`correct`), not who holds it or their attendance (SBR-11, SD-034).
  const knowsTicket =
    ticket !== undefined &&
    booking !== undefined &&
    signatureValid &&
    ![
      "MALFORMED",
      "WINDOW_CLOSED",
      "INVALID_SIGNATURE",
      "NOT_FOUND",
      "WRONG_SESSION",
      "NO_MEETING_TODAY",
    ].includes(code);

  const student = knowsTicket ? world.students.find((s) => s.id === booking?.studentId) : undefined;

  const ticketSession = booking
    ? world.sessions.find((s) => s.id === booking?.sessionId)
    : undefined;
  const attendedNow = knowsTicket
    ? liveCheckIns().filter((c) => c.ticketId === ticket?.id).length
    : 0;

  const firstBy = existing ? findAssistantById(existing.byAssistantId) : undefined;
  const correctMeeting =
    code === "WRONG_SESSION" && booking
      ? meetingsOfSession(booking.sessionId)
          .filter((m) => m.endsAt >= now)
          .sort((a, b) => a.startsAt - b.startsAt)[0]
      : undefined;

  return {
    clientScanId: input.clientScanId,
    kind: verdictKind(code),
    code,
    student:
      student && booking
        ? { name: student.name, department: student.department, reference: booking.reference }
        : null,
    meeting: {
      id: meeting.id,
      number: meeting.number,
      count: meetingsOfSession(meeting.sessionId).length,
    },
    attended:
      knowsTicket && ticketSession
        ? { count: attendedNow, of: meetingsOfSession(ticketSession.id).length }
        : null,
    first:
      code === "ALREADY_CHECKED_IN" && existing && firstBy
        ? { at: iso(existing.at), by: firstBy.fullName }
        : null,
    correct:
      correctMeeting && ticketSession
        ? { course: ticketSession.course.title, startsAt: iso(correctMeeting.startsAt) }
        : null,
    checkIn: created
      ? { id: created.id, undoableUntil: iso(created.at + settings.undoWindowMinutes * MINUTE) }
      : null,
  };
}

// ── DEV: accept any QR ─────────────────────────────────────────────────────────────────────────

function fnv(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Front-end testing aid (`mockControls.acceptAnyQr`): a payload that is not one of our real,
 * correctly signed tickets is mapped to a seeded student of the door's session, chosen by a hash
 * of the QR content — the same QR is always the same student (so scanning it twice is "already").
 * The real rules (window, already, idempotency) still apply. Never present in a release build.
 */
function remapAnyQr(payload: string, meeting: MeetingRec): string {
  const parsed = parseTicketPayload(payload);
  const real =
    parsed !== null &&
    verifyTicketSignature(parsed.ticketId, parsed.signature) &&
    getWorld().tickets.some((t) => t.id === parsed.ticketId);
  if (real) return payload;

  const remembered = anyQrMap.get(payload);
  if (remembered) return ticketPayload(remembered);

  const world = getWorld();
  const tickets = world.bookings
    .filter((b) => b.sessionId === meeting.sessionId && b.status === "PAID")
    .map((b) => world.tickets.find((t) => t.bookingId === b.id))
    .filter((t): t is TicketRec => t !== undefined);
  if (tickets.length === 0) return payload;

  // A first scan should admit someone, so prefer students who have not arrived yet; the choice is
  // remembered so the same QR is always the same student (a second scan then says "already").
  const waiting = tickets.filter(
    (t) => !liveCheckIns().some((c) => c.ticketId === t.id && c.meetingId === meeting.id),
  );
  const pool = waiting.length > 0 ? waiting : tickets;
  const chosen = pool[fnv(payload) % pool.length];
  anyQrMap.set(payload, chosen.id);
  return ticketPayload(chosen.id);
}

// ── Request validation ─────────────────────────────────────────────────────────────────────────

const str = (v: unknown): v is string => typeof v === "string" && v.length > 0;
const invalid = (field: string) =>
  fail(422, "VALIDATION_FAILED", `${field} is invalid.`, { fields: { [field]: "INVALID" } });

function findMeeting(id: unknown): MeetingRec | null {
  return str(id) ? (visibleMeetings().find((m) => m.id === id) ?? null) : null;
}

/** Row 12's twin for retries: only a *recorded* check-in is replayed verbatim (SBR-07). */
const idempotencyKey = (c: Authenticated, meetingId: string, clientScanId: string) =>
  `${c.assistant.id}:${meetingId}:${clientScanId}`;

function runScan(
  req: { body: unknown },
  caller: Authenticated,
  mode: Mode,
  now = mockNow(),
): MockResponse {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const meeting = findMeeting(body.meetingId);
  if (!meeting) return fail(404, "NOT_FOUND", "No such meeting.");

  let booking: BookingRec | undefined;
  if (mode === "manual") {
    if (!str(body.bookingId)) return invalid("bookingId");
    booking = getWorld().bookings.find((b) => b.id === body.bookingId);
    if (!booking) return fail(404, "NOT_FOUND", "No such booking.");
  } else if (typeof body.payload !== "string") {
    return invalid("payload");
  }

  const clientScanId = str(body.clientScanId)
    ? body.clientScanId
    : mode === "verify"
      ? "verify"
      : "";
  if (!clientScanId) return invalid("clientScanId");

  const key = idempotencyKey(caller, meeting.id, clientScanId);
  if (mode !== "verify" && idempotency.has(key)) return ok(idempotency.get(key));

  const payload =
    mode !== "manual" && mockControls.acceptAnyQr
      ? remapAnyQr(body.payload as string, meeting)
      : (body.payload as string | undefined);

  const verdict = evaluate({
    payload,
    booking,
    meeting,
    clientScanId,
    caller,
    now,
    mode,
  });
  if (verdict.checkIn && mode !== "verify") idempotency.set(key, verdict);
  return ok(verdict);
}

// ── Routes ─────────────────────────────────────────────────────────────────────────────────────

function rosterFor(meeting: MeetingRec, caller: Authenticated, now: number): RosterStudent[] {
  const world = getWorld();
  const session = sessionOf(meeting);
  const sessionMeetings = meetingsOfSession(session.id).sort((a, b) => a.number - b.number);
  const bookings = world.bookings.filter((b) => b.sessionId === session.id && b.status === "PAID");

  return bookings.map((booking) => {
    const student = world.students.find((s) => s.id === booking.studentId)!;
    const ticket = world.tickets.find((t) => t.bookingId === booking.id)!;
    const mine = liveCheckIns().filter((c) => c.ticketId === ticket.id);
    const here = mine.find((c) => c.meetingId === meeting.id);

    const checkIn: CheckInInfo | null = here
      ? {
          id: here.id,
          at: iso(here.at),
          by: {
            id: here.byAssistantId,
            name: findAssistantById(here.byAssistantId)?.fullName ?? { ar: "—", en: "—" },
          },
          method: here.method,
          undoableUntil:
            here.byAssistantId === caller.assistant.id &&
            now < here.at + settings.undoWindowMinutes * MINUTE
              ? iso(here.at + settings.undoWindowMinutes * MINUTE)
              : null,
        }
      : null;

    const meetings: RosterMeetingStatus[] = sessionMeetings.map((m) => {
      const c = mine.find((x) => x.meetingId === m.id);
      return {
        meetingId: m.id,
        number: m.number,
        startsAt: iso(m.startsAt),
        status: c ? "ARRIVED" : m.startsAt <= now ? "NOT_YET" : "UPCOMING",
        checkedInAt: c ? iso(c.at) : null,
      };
    });

    return {
      bookingId: booking.id,
      reference: booking.reference,
      name: student.name,
      department: student.department,
      phone: student.phone,
      checkIn,
      attended: mine.length,
      meetings,
    };
  });
}

export const checkinRoutes: Route[] = [
  {
    method: "get",
    pattern: "/checkin/active",
    handler: (req) => {
      const caller = authenticate(req);
      if (isErrorResponse(caller)) return caller;

      const now = mockNow();
      const open = visibleMeetings()
        .filter((m) => isScanOpen(getWindowState(now, windowOf(m))))
        .sort((a, b) => a.startsAt - b.startsAt)
        .map((m) => toActive(m, now));
      const next = nextUpcoming(now);

      const data: ActiveResponse = { open, next: next ? toActive(next, now) : null };
      return ok(data);
    },
  },

  {
    method: "get",
    pattern: "/checkin/meetings/:meetingId/roster",
    handler: (req, params) => {
      const caller = authenticate(req);
      if (isErrorResponse(caller)) return caller;

      const meeting = findMeeting(params.meetingId);
      if (!meeting) return fail(404, "NOT_FOUND", "No such meeting.");

      // SBR-12: only a session with an open window, or the next upcoming one (read-only).
      const now = mockNow();
      const open = isScanOpen(getWindowState(now, windowOf(meeting)));
      const isNext = nextUpcoming(now)?.id === meeting.id;
      if (!open && !isNext) {
        return fail(403, "FORBIDDEN", "This roster is not available.");
      }

      const data: RosterResponse = {
        meetingId: meeting.id,
        readOnly: !open,
        students: rosterFor(meeting, caller, now),
      };
      return { status: 200, body: { data, meta: { total: data.students.length } } };
    },
  },

  {
    method: "post",
    pattern: "/checkin/verify",
    handler: (req) => {
      const caller = authenticate(req);
      if (isErrorResponse(caller)) return caller;
      return runScan(req, caller, "verify");
    },
  },

  {
    method: "post",
    pattern: "/checkin/confirm",
    handler: (req) => {
      const caller = authenticate(req);
      if (isErrorResponse(caller)) return caller;
      return runScan(req, caller, "confirm");
    },
  },

  {
    method: "post",
    pattern: "/checkin/manual",
    handler: (req) => {
      const caller = authenticate(req);
      if (isErrorResponse(caller)) return caller;
      return runScan(req, caller, "manual");
    },
  },

  {
    method: "post",
    pattern: "/checkin/undo",
    handler: (req) => {
      const caller = authenticate(req);
      if (isErrorResponse(caller)) return caller;

      const id = (req.body as { checkInId?: unknown } | null)?.checkInId;
      if (!str(id)) return invalid("checkInId");

      const record = getWorld().checkIns.find((c) => c.id === id);
      if (!record) return fail(404, "NOT_FOUND", "No such check-in.");

      // SBR-08: only your own, only once, only within the undo window.
      if (record.byAssistantId !== caller.assistant.id) {
        return fail(
          403,
          "FORBIDDEN",
          "Only the assistant who checked the student in can undo it.",
          {
            fields: { checkInId: "NOT_YOURS" },
          },
        );
      }
      if (record.undoneAt !== null) {
        return fail(409, "CONFLICT", "Already undone.", {
          fields: { checkInId: "ALREADY_UNDONE" },
        });
      }
      const now = mockNow();
      if (now > record.at + settings.undoWindowMinutes * MINUTE) {
        return fail(409, "CONFLICT", "The undo window has passed.", {
          fields: { checkInId: "WINDOW_PASSED" },
        });
      }

      record.undoneAt = now;
      // The idempotency entry is KEPT: a retry of the scan that created this record returns the
      // original verdict and never creates a second record (SBR-07, SD-034).
      const meeting = getWorld().meetings.find((m) => m.id === record.meetingId) as MeetingRec;
      return ok({
        checkInId: record.id,
        meetingId: meeting.id,
        arrived: arrivedFor(meeting.id),
        expected: expectedFor(meeting.sessionId),
      });
    },
  },

  {
    method: "post",
    pattern: "/checkin/sync",
    handler: (req) => {
      const caller = authenticate(req);
      if (isErrorResponse(caller)) return caller;

      const scans = (req.body as { scans?: unknown } | null)?.scans;
      if (!Array.isArray(scans) || scans.length === 0 || scans.length > 25) {
        return fail(422, "VALIDATION_FAILED", "Send 1–25 scans per batch.", {
          fields: { scans: "INVALID" },
        });
      }

      const serverNow = mockNow();
      const results = scans.map((raw) => {
        const scan = (raw ?? {}) as Record<string, unknown>;
        // Offline scans are judged at the moment they happened at the door, never later than now.
        const at = typeof scan.scannedAt === "string" ? Date.parse(scan.scannedAt) : NaN;
        if (!Number.isNaN(at) && at < serverNow - QUEUE_MAX_AGE_MS) {
          return {
            clientScanId: str(scan.clientScanId) ? scan.clientScanId : null,
            error: {
              code: "VALIDATION_FAILED",
              message: "Too old to sync.",
              fields: { scannedAt: "EXPIRED" },
            },
          };
        }
        const when = Number.isNaN(at) ? serverNow : Math.min(at, serverNow);
        const res = runScan({ body: scan }, caller, "confirm", when);
        return {
          clientScanId: str(scan.clientScanId) ? scan.clientScanId : null,
          ...("data" in res.body ? { verdict: res.body.data } : { error: res.body.error }),
        };
      });
      return ok({ results });
    },
  },
];
