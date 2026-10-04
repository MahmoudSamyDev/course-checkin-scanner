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
