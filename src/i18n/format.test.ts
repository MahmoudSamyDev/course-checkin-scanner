import { formatWait } from "./format";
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
