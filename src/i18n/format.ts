import { toCairo } from "@/domain/cairo";
import { MERIDIEM, MONTHS, WEEKDAYS } from "./calendar";
import { getLocale, t, tPlural } from "./index";
import type { Locale } from "./index";

/**
 * "Try again in 12 minutes". Rounds *up* so a person who waits the stated time is never still
 * locked out; exact hours read as hours ("ساعة", not "60 دقيقة").
 */
export function formatWait(seconds: number, locale?: Locale): string {
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  if (minutes >= 60 && minutes % 60 === 0) return tPlural("duration.hours", minutes / 60, locale);
  return tPlural("duration.minutes", minutes, locale);
}

export { t };

/**
 * A running countdown, as the window gauge shows it. The unit that matters first, never more
 * than two of them: `6 days and 18 hours` · `1 h 42 m` · `42 m 10 s` · `10 s`.
 * Latin digits in both languages.
 */
export function formatCountdown(ms: number, locale?: Locale): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;

  const short = (unit: "h" | "m" | "s", n: number) => t(`duration.short.${unit}`, { n }, locale);

  if (days >= 1) {
    const d = tPlural("duration.days", days, locale);
    return hours === 0
      ? d
      : t("duration.join", { a: d, b: tPlural("duration.hours", hours, locale) }, locale);
  }
  if (hours >= 1) return `${short("h", hours)} ${short("m", minutes)}`;
  if (minutes >= 1) return `${short("m", minutes)} ${short("s", seconds)}`;
  return short("s", seconds);
}

// ── Cairo wall-clock display (all times in the app are Cairo time) ──────────────────────────────

const two = (n: number) => String(n).padStart(2, "0");

/** `10:12` — 24-hour, for precise facts ("Arrived 10:01", the title block's range). */
export function formatClock(ms: number): string {
  const c = toCairo(ms);
  return `${two(c.hour)}:${two(c.minute)}`;
}

/** `10:12 ص` / `6:00 م` (Arabic) · `10:12 AM` (English) — for sentences a person reads aloud. */
export function formatClock12(ms: number, locale: Locale = getLocale()): string {
  const c = toCairo(ms);
  const hour12 = c.hour % 12 === 0 ? 12 : c.hour % 12;
  const meridiem = MERIDIEM[locale][c.hour < 12 ? "am" : "pm"];
  return `${hour12}:${two(c.minute)} ${meridiem}`;
}

/** `السبت 24 أكتوبر` · `Sat 24 Oct` */
export function formatDay(ms: number, locale: Locale = getLocale()): string {
  const c = toCairo(ms);
  return `${WEEKDAYS[locale][c.weekday]} ${c.day} ${MONTHS[locale][c.month - 1]}`;
}

/** `10:00–14:00` */
export function formatTimeRange(startMs: number, endMs: number): string {
  return `${formatClock(startMs)}–${formatClock(endMs)}`;
}

/** "Meeting 2 of 4". */
export function formatMeetingLabel(number: number, count: number, locale?: Locale): string {
  return t("meeting.label", { n: number, m: count }, locale);
}

/** "Attended 2 of 4 meetings" — counted noun, six Arabic forms. */
export function formatAttendance(attended: number, total: number, locale?: Locale): string {
  return tPlural("attendance.meetings", total, locale, { attended });
}
