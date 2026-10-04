import type { Locale } from "./index";

/** Day and month names — a table, not `Intl`, so they never depend on the JS engine's locale data. */
export const WEEKDAYS: Record<Locale, readonly string[]> = {
  ar: ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"],
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
};

export const MONTHS: Record<Locale, readonly string[]> = {
  ar: [
    "يناير",
    "فبراير",
    "مارس",
    "أبريل",
    "مايو",
    "يونيو",
    "يوليو",
    "أغسطس",
    "سبتمبر",
    "أكتوبر",
    "نوفمبر",
    "ديسمبر",
  ],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
};

/** ص / م, AM / PM. */
export const MERIDIEM: Record<Locale, { am: string; pm: string }> = {
  ar: { am: "ص", pm: "م" },
  en: { am: "AM", pm: "PM" },
};
