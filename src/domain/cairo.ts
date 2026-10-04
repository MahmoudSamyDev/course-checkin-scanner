/**
 * Africa/Cairo wall-clock time, computed — not looked up. Every time the app shows is Cairo time
 * (the course happens in Cairo; the assistant's phone may be anywhere), and `Intl` with a
 * `timeZone` is not something to bet a door on across Hermes builds.
 *
 * Egypt's rule since 2023: UTC+2, and UTC+3 from the **last Friday of April 00:00** to the
 * **last Thursday of October 24:00**. If the government changes the rule, this is the one place
 * to change (and `cairo.test.ts` the one place to prove it).
 */

const HOUR = 3_600_000;
const MINUTE = 60_000;

/** Day of month of the last `weekday` (0 = Sunday … 6 = Saturday) in a month (0-based). */
function lastWeekdayOfMonth(year: number, month0: number, weekday: number): number {
  const lastDay = new Date(Date.UTC(year, month0 + 1, 0)).getUTCDate();
  const dow = new Date(Date.UTC(year, month0, lastDay)).getUTCDay();
  return lastDay - ((dow - weekday + 7) % 7);
}

/** `120` (UTC+2) or `180` (UTC+3, daylight saving). */
export function cairoOffsetMinutes(utcMs: number): 120 | 180 {
  const year = new Date(utcMs + 2 * HOUR).getUTCFullYear();
  const start = Date.UTC(year, 3, lastWeekdayOfMonth(year, 3, 5), 0) - 2 * HOUR;
  const end = Date.UTC(year, 9, lastWeekdayOfMonth(year, 9, 4), 24) - 3 * HOUR;
  return utcMs >= start && utcMs < end ? 180 : 120;
}

export interface CairoTime {
  year: number;
  month: number; // 1–12
  day: number;
  weekday: number; // 0 = Sunday … 6 = Saturday
  hour: number;
  minute: number;
  second: number;
}

export function toCairo(utcMs: number): CairoTime {
  const d = new Date(utcMs + cairoOffsetMinutes(utcMs) * MINUTE);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    weekday: d.getUTCDay(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    second: d.getUTCSeconds(),
  };
}

/** Cairo wall-clock `2026-10-24 10:00` → epoch ms. */
export function cairoToUtc(year: number, month: number, day: number, hour = 0, minute = 0): number {
  const wall = Date.UTC(year, month - 1, day, hour, minute);
  for (const offset of [180, 120] as const) {
    const candidate = wall - offset * MINUTE;
    if (cairoOffsetMinutes(candidate) === offset) return candidate;
  }
  return wall - 120 * MINUTE; // a wall time that does not exist (the skipped hour): treat as UTC+2
}

/** `"2026-10-24"`, `"10:00"` → epoch ms. The way the seed and the tests spell a meeting time. */
export function cairo(date: string, time: string): number {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  return cairoToUtc(y, m, d, hh, mm);
}
