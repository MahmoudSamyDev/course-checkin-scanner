import type { RosterMeetingStatus, RosterStudent } from "./session";

/**
 * Attendance arithmetic (SRS §6.3, matching Dashboard DSH-ATT-02). Counts and wording live
 * here, not in a screen, so Home, the roster and the student sheet can never disagree.
 */

/** How many of a session's meetings a student attended. */
export function attendedCount(meetings: readonly RosterMeetingStatus[]): number {
  return meetings.filter((m) => m.status === "ARRIVED").length;
}

/** "Arrived" and "expected" for one meeting, from a roster. */
export function tallyOf(students: readonly RosterStudent[]): { arrived: number; expected: number } {
  return {
    arrived: students.filter((s) => s.checkIn !== null).length,
    expected: students.length,
  };
}

/** Not yet first, then arrived; each group A→Z by Arabic name (SCN-STU-01). */
export function sortRoster(students: readonly RosterStudent[]): RosterStudent[] {
  return [...students].sort((a, b) => {
    const aIn = a.checkIn !== null ? 1 : 0;
    const bIn = b.checkIn !== null ? 1 : 0;
    if (aIn !== bIn) return aIn - bIn;
    return a.name.ar.localeCompare(b.name.ar, "ar");
  });
}

export type AttendanceFilter = "ALL" | "NOT_YET" | "ARRIVED";

export function filterRoster(
  students: readonly RosterStudent[],
  filter: AttendanceFilter,
): RosterStudent[] {
  if (filter === "ALL") return [...students];
  return students.filter((s) => (filter === "ARRIVED") === (s.checkIn !== null));
}

/** Counts for the three filter chips (SCN-STU-05). */
export function filterCounts(students: readonly RosterStudent[]): Record<AttendanceFilter, number> {
  const { arrived, expected } = tallyOf(students);
  return { ALL: expected, ARRIVED: arrived, NOT_YET: expected - arrived };
}

// ── Search (SCN-STU-04) ─────────────────────────────────────────────────────────────────────────

const ARABIC_INDIC = /[\u0660-\u0669\u06F0-\u06F9]/g;

/**
 * Case-, diacritic- and alef/yaa/ta-marbuta-insensitive, so "احمد" finds "أحمد" and "منه" finds
 * "منة". Arabic-Indic digits become Latin, so a phone typed on an Arabic keyboard ("٠١٠…") matches.
 */
export function normalizeText(text: string): string {
  return text
    .replace(ARABIC_INDIC, (d) => {
      const code = d.charCodeAt(0);
      return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
    })
    .normalize("NFKD")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .toLowerCase()
    .trim();
}

/**
 * Every typed word must match the start of some word of the name (Arabic or English), or appear
 * in the phone or the booking reference (so the last four characters of a reference work).
 */
export function matchesTerm(student: RosterStudent, term: string): boolean {
  const tokens = normalizeText(term).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;

  const words = normalizeText(`${student.name.ar} ${student.name.en ?? ""}`).split(/\s+/);
  const phone = student.phone;
  const reference = student.reference.toLowerCase();
  return tokens.every(
    (tok) => words.some((w) => w.startsWith(tok)) || phone.includes(tok) || reference.includes(tok),
  );
}

export function searchRoster(students: readonly RosterStudent[], term: string): RosterStudent[] {
  return students.filter((s) => matchesTerm(s, term));
}
