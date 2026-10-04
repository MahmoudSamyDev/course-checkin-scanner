import type { Bilingual } from "./api";
import type { LocalizedName, MeetingRef, BookingStatus, TicketStatus } from "./session";

/**
 * The verdict decision table (SRS §7.4) — the heart of the product. One pure function, shared by
 * the mock (and, as a reference, by the backend team), so the order is written down **once**.
 * The first row that applies wins; row 0 is also checked on the device (SCN-SCAN-05).
 */

/** What the server can say about a scan or a manual check-in. */
export type VerdictCode =
  | "VALID"
  | "ALREADY_CHECKED_IN"
  | "MALFORMED"
  | "WINDOW_CLOSED"
  | "INVALID_SIGNATURE"
  | "NOT_FOUND"
  | "NOT_PAID"
  | "CANCELLED"
  | "EXPIRED"
  | "WRONG_SESSION"
  | "NO_MEETING_TODAY";

/** Rows 1–2 of the table end the session instead of producing a verdict (403, SBR-01). */
export type BlockingCode = "ASSISTANT_INACTIVE" | "DEVICE_REVOKED";

export type VerdictKind = "ADMITTED" | "ALREADY" | "REJECTED";

export function verdictKind(code: VerdictCode): VerdictKind {
  if (code === "VALID") return "ADMITTED";
  if (code === "ALREADY_CHECKED_IN") return "ALREADY";
  return "REJECTED";
}

/** A ticket from another session is "the wrong door" only if its own meeting is close. */
export const WRONG_DOOR_HORIZON_DAYS = 7;

/** What the decision needs to know. The server gathers these; the order of use is the contract. */
export interface VerdictFacts {
  /** 0 — payload matches `TKT1.{uuid}.{base64url}` (the client checks too). */
  shapeValid: boolean;
  /** 1 */
  assistantActive: boolean;
  /** 2 */
  deviceRevoked: boolean;
  /** 3 — the requested meeting's scan window is open at server time. */
  windowOpen: boolean;
  /** 4 — HMAC of `"TKT1." + ticketId` matches. Only the server can know. */
  signatureValid: boolean;
  /** 5 */
  ticketFound: boolean;
  /** 6–7 */
  bookingStatus: BookingStatus | null;
  /** 7–8 */
  ticketStatus: TicketStatus | null;
  /** 9 — the ticket's session is this meeting's session. */
  sameSession: boolean;
  /**
   * 9/10 — for a ticket from another session: that session has a meeting within
   * `WRONG_DOOR_HORIZON_DAYS`, so we can tell the student where to go. See SD-033.
   */
  otherSessionHasUpcomingMeeting: boolean;
  /** 11 — a non-undone check-in exists for (ticket, this meeting). */
  alreadyCheckedIn: boolean;
}

export function decideVerdict(f: VerdictFacts): VerdictCode | BlockingCode {
  if (!f.shapeValid) return "MALFORMED"; // 0
  if (!f.assistantActive) return "ASSISTANT_INACTIVE"; // 1
  if (f.deviceRevoked) return "DEVICE_REVOKED"; // 2
  if (!f.windowOpen) return "WINDOW_CLOSED"; // 3
  if (!f.signatureValid) return "INVALID_SIGNATURE"; // 4
  if (!f.ticketFound) return "NOT_FOUND"; // 5
  if (f.bookingStatus !== "PAID") {
    // 6 / 7 — "not paid" (never paid, still pending) vs "cancelled or refunded"
    return f.bookingStatus === "CANCELLED" || f.bookingStatus === "REFUNDED"
      ? "CANCELLED"
      : "NOT_PAID";
  }
  if (f.ticketStatus === "CANCELLED") return "CANCELLED"; // 7
  if (f.ticketStatus === "EXPIRED") return "EXPIRED"; // 8
  if (!f.sameSession) {
    // 9 / 10
    return f.otherSessionHasUpcomingMeeting ? "WRONG_SESSION" : "NO_MEETING_TODAY";
  }
  if (f.alreadyCheckedIn) return "ALREADY_CHECKED_IN"; // 11
  return "VALID"; // 12
}

/** What `POST /checkin/confirm|manual|verify` answers (HTTP 200 — a refusal is a normal outcome). */
export interface Verdict {
  clientScanId: string;
  kind: VerdictKind;
  code: VerdictCode;
  /** Only when the ticket is genuine and the centre's own (SBR-11) — never for a forged code. */
  student: { name: LocalizedName; department: Bilingual; reference: string } | null;
  /** The meeting the scan was recorded against. */
  meeting: MeetingRef | null;
  /** "2 of 4 meetings", counting this one when admitted. */
  attended: { count: number; of: number } | null;
  /** `ALREADY_CHECKED_IN`: when and by whom the first one was recorded (SBR-06). */
  first: { at: string; by: Bilingual } | null;
  /** `WRONG_SESSION`: where this ticket belongs, so the student can be sent there. */
  correct: { course: Bilingual; startsAt: string } | null;
  /** `VALID`: the record, so an undo is possible (SBR-08). */
  checkIn: { id: string; undoableUntil: string } | null;
}

// ── The ticket payload ──────────────────────────────────────────────────────────────────────────

/** `TKT1.{uuid}.{base64url}` (Website FR-TKT-02). Cheap, and the only check the device does. */
const TICKET_PAYLOAD = /^TKT1\.([0-9a-f-]{36})\.([A-Za-z0-9_-]{20,})$/;

export interface TicketPayload {
  ticketId: string;
  signature: string;
}

/** Shape only — the device never verifies a signature (it would need the secret). */
export function parseTicketPayload(payload: string): TicketPayload | null {
  const m = TICKET_PAYLOAD.exec(payload);
  return m ? { ticketId: m[1], signature: m[2] } : null;
}

export function isTicketPayloadShape(payload: string): boolean {
  return parseTicketPayload(payload) !== null;
}
