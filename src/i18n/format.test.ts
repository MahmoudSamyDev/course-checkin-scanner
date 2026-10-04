import { cairo } from "@/domain/cairo";
import {
  formatAttendance,
  formatClock,
  formatClock12,
  formatCountdown,
  formatDay,
  formatMeetingLabel,
  formatTimeRange,
  formatWait,
} from "./format";
import { tPlural } from "./index";

describe("formatWait", () => {
  it.each([
    [1, "دقيقة"],
    [59, "دقيقة"],
    [60, "دقيقة"],
    [61, "دقيقتين"], // rounds up to 2
    [180, "3 دقائق"],
    [600, "10 دقائق"],
    [660, "11 دقيقة"],
    [3000, "50 دقيقة"],
    [3600, "ساعة"], // exactly one hour reads as an hour
    [7200, "ساعتين"],
    [3660, "61 دقيقة"], // not a whole hour → minutes
    [0, "دقيقة"], // never "0 minutes"
  ])("%i s → %s (ar)", (s, expected) => {
    expect(formatWait(s, "ar")).toBe(expected);
  });

  it("English", () => {
    expect(formatWait(30, "en")).toBe("1 minute");
    expect(formatWait(300, "en")).toBe("5 minutes");
    expect(formatWait(3600, "en")).toBe("1 hour");
    expect(formatWait(7200, "en")).toBe("2 hours");
  });
});

describe("tPlural — attempts left", () => {
  it.each([
    [0, "لا توجد محاولات متبقية"],
    [1, "محاولة واحدة متبقية"],
    [2, "محاولتان متبقيتان"],
    [3, "3 محاولات متبقية"],
    [4, "4 محاولات متبقية"],
    [5, "5 محاولات متبقية"],
  ])("%i → %s", (n, expected) => {
    expect(tPlural("auth.attempts", n, "ar")).toBe(expected);
  });
});

describe("formatCountdown", () => {
  const S = 1000;
  const M = 60 * S;
  const H = 60 * M;
  const D = 24 * H;

  it.each([
    [0, "0 ث"],
    [10 * S, "10 ث"],
    [59 * S, "59 ث"],
    [60 * S, "1 د 0 ث"],
    [42 * M + 10 * S, "42 د 10 ث"],
    [H, "1 س 0 د"],
    [H + 42 * M, "1 س 42 د"],
    [23 * H + 59 * M, "23 س 59 د"],
    [D, "يوم"],
    [6 * D + 18 * H, "6 أيام و18 ساعة"],
    [2 * D, "يومين"],
    [2 * D + H, "يومين وساعة"],
    [11 * D, "11 يومًا"],
  ])("%i ms → %s (ar)", (ms, expected) => {
    expect(formatCountdown(ms, "ar")).toBe(expected);
  });

  it("English", () => {
    expect(formatCountdown(H + 42 * M, "en")).toBe("1 h 42 m");
    expect(formatCountdown(6 * D + 18 * H, "en")).toBe("6 days and 18 hours");
    expect(formatCountdown(D, "en")).toBe("1 day");
  });

  it("never goes negative", () => {
    expect(formatCountdown(-5000, "ar")).toBe("0 ث");
  });
});

describe("Cairo time display", () => {
  const m2 = cairo("2026-10-24", "10:12");

  it("24-hour clock for facts", () => {
    expect(formatClock(m2)).toBe("10:12");
    expect(formatClock(cairo("2026-10-24", "09:05"))).toBe("09:05");
    expect(formatClock(cairo("2026-10-24", "00:00"))).toBe("00:00");
  });

  it("12-hour clock for sentences, with the Arabic meridiem", () => {
    expect(formatClock12(cairo("2026-10-27", "18:00"), "ar")).toBe("6:00 م");
    expect(formatClock12(m2, "ar")).toBe("10:12 ص");
    expect(formatClock12(cairo("2026-10-24", "12:00"), "ar")).toBe("12:00 م");
    expect(formatClock12(cairo("2026-10-24", "00:30"), "ar")).toBe("12:30 ص");
    expect(formatClock12(cairo("2026-10-27", "18:00"), "en")).toBe("6:00 PM");
  });

  it("is Cairo time whatever the phone's zone is, across the October change", () => {
    expect(formatClock(cairo("2026-10-24", "10:00"))).toBe("10:00"); // UTC+3
    expect(formatClock(cairo("2026-10-31", "10:00"))).toBe("10:00"); // UTC+2
    expect(formatClock(Date.parse("2026-10-31T08:00:00Z"))).toBe("10:00");
    expect(formatClock(Date.parse("2026-10-24T07:00:00Z"))).toBe("10:00");
  });

  it("day names", () => {
    expect(formatDay(m2, "ar")).toBe("السبت 24 أكتوبر");
    expect(formatDay(m2, "en")).toBe("Sat 24 Oct");
    expect(formatDay(cairo("2026-10-27", "18:00"), "ar")).toBe("الثلاثاء 27 أكتوبر");
    expect(formatDay(cairo("2026-11-14", "10:00"), "ar")).toBe("السبت 14 نوفمبر");
  });

  it("a meeting's range and label", () => {
    expect(formatTimeRange(cairo("2026-10-24", "10:00"), cairo("2026-10-24", "14:00"))).toBe(
      "10:00–14:00",
    );
    expect(formatMeetingLabel(2, 4, "ar")).toBe("اللقاء 2 من 4");
    expect(formatMeetingLabel(2, 4, "en")).toBe("Meeting 2 of 4");
  });

  it.each([
    [2, 4, "حضر 2 من 4 لقاءات"],
    [1, 1, "حضر 1 من لقاء واحد"],
    [0, 2, "حضر 0 من لقاءين"],
    [5, 11, "حضر 5 من 11 لقاءً"],
    [3, 100, "حضر 3 من 100 لقاء"],
  ])("attendance %i of %i → %s (ar)", (attended, total, expected) => {
    expect(formatAttendance(attended, total, "ar")).toBe(expected);
  });

  it("attendance in English", () => {
    expect(formatAttendance(2, 4, "en")).toBe("Attended 2 of 4 meetings");
    expect(formatAttendance(1, 1, "en")).toBe("Attended 1 of 1 meeting");
  });
});
