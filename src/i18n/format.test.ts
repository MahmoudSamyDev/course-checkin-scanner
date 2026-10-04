import { formatCountdown, formatWait } from "./format";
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
