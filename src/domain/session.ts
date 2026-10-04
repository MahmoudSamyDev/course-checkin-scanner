import type { Bilingual } from "./api";
import type { WindowState } from "./window";

/**
 * The check-in contract's data (SRS §7.3, §6.3). Every field here is something the assistant is
 * allowed to see: no email (SNFR-PRIV-01), no amount, no payment status — the shapes simply do
 * not have a place for them.
 */

/** A person's name: Arabic always, English when the platform has it. */
export interface LocalizedName {
  ar: string;
  en: string | null;
}

export type BookingStatus = "PENDING_PAYMENT" | "PAID" | "CANCELLED" | "REFUNDED";
/** Website DR-15. */
export type TicketStatus = "VALID" | "CHECKED_IN" | "CANCELLED" | "EXPIRED";

export interface MeetingRef {
  id: string;
  number: number; // "meeting 2"
  count: number; // "of 4"
}

/** One meeting the assistant can work, with the session facts Home shows (SCN-HOME-01). */
export interface ActiveMeeting {
  id: string;
  sessionId: string;
  /** `ETB-2610-A` */
  sessionCode: string;
  course: { code: string; title: Bilingual };
  number: number;
  count: number;
  /** ISO-8601 UTC. */
  startsAt: string;
  endsAt: string;
  /** The server's window for this meeting (SBR-02) and its opinion of the state at `serverTime`. */
  window: { opensAt: string; closesAt: string; state: WindowState };
  location: { name: Bilingual; room: Bilingual | null };
  instructor: Bilingual;
  /** Non-undone check-ins ÷ paid bookings (SRS §6.3). */
  arrived: number;
  expected: number;
}

/** `GET /checkin/active`. */
export interface ActiveResponse {
  /** Meetings whose scan window is open right now (OPEN or CLOSING_SOON). */
  open: ActiveMeeting[];
  /** The next meeting whose window has not opened yet, if any (SCN-HOME-06). */
  next: ActiveMeeting | null;
}

export interface CheckInInfo {
  id: string;
  at: string;
  by: { id: string; name: Bilingual };
  method: "SCAN" | "MANUAL";
  /** Set only for the caller's own check-in, inside the undo window (SBR-08). */
  undoableUntil: string | null;
}

export interface RosterMeetingStatus {
  meetingId: string;
  number: number;
  startsAt: string;
  status: "ARRIVED" | "NOT_YET" | "UPCOMING";
  checkedInAt: string | null;
}

export interface RosterStudent {
  bookingId: string;
  /** `KM-2610-7QX4PD` */
  reference: string;
  name: LocalizedName;
  department: Bilingual;
  /** National form; always shown left-to-right. */
  phone: string;
  /** This meeting's check-in, or `null` = not yet. */
  checkIn: CheckInInfo | null;
  /** Meetings attended in the whole session. */
  attended: number;
  /** Per-meeting attendance for the student sheet (SCN-STU-06). */
  meetings: RosterMeetingStatus[];
}

/** `GET /checkin/meetings/{meetingId}/roster` — the paid roster only (SCN-STU-01). */
export interface RosterResponse {
  meetingId: string;
  /** The next, not-yet-open meeting: viewable, check-in disabled (SCN-STU-10). */
  readOnly: boolean;
  students: RosterStudent[];
}
