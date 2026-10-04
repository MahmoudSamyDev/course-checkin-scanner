import { t, tPlural } from "./index";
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
