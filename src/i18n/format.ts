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
