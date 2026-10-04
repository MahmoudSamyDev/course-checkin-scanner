import { cairo, cairoOffsetMinutes, cairoToUtc, toCairo } from "./cairo";

const iso = (s: string) => Date.parse(s);

describe("cairoOffsetMinutes — Egypt's DST rule (last Fri April → last Thu October)", () => {
  it.each([
    // [UTC instant, expected offset, why]
    ["2026-01-15T12:00:00Z", 120, "winter"],
    [
      "2026-04-23T21:59:59Z",
      120,
      "the instant before DST starts (Thu 22:00 UTC = Fri 00:00 Cairo)",
    ],
    ["2026-04-23T22:00:00Z", 180, "DST starts last Friday of April 2026 (24 Apr) at 00:00 Cairo"],
    ["2026-07-01T12:00:00Z", 180, "summer"],
    ["2026-09-05T07:00:00Z", 180, "September"],
    ["2026-10-24T07:00:00Z", 180, "24 Oct — still DST"],
    [
      "2026-10-29T20:59:59Z",
      180,
      "the last second of DST (last Thursday of October 2026 is the 29th)",
    ],
    ["2026-10-29T21:00:00Z", 120, "DST ends at 24:00 Cairo on 29 Oct"],
    ["2026-10-31T08:00:00Z", 120, "31 Oct — back to UTC+2"],
    ["2026-11-14T08:00:00Z", 120, "November"],
    [
      "2027-04-29T22:00:00Z",
      180,
      "2027: last Friday of April is the 30th, DST starts the night of the 29th",
    ],
    ["2027-04-29T21:59:59Z", 120, "2027: the instant before"],
  ])("%s → UTC+%i (%s)", (utc, minutes) => {
    expect(cairoOffsetMinutes(iso(utc))).toBe(minutes);
  });
});

describe("toCairo", () => {
  it("reads wall-clock fields, weekday included", () => {
    expect(toCairo(iso("2026-10-24T07:12:00Z"))).toEqual({
      year: 2026,
      month: 10,
      day: 24,
      weekday: 6, // Saturday
      hour: 10,
      minute: 12,
      second: 0,
    });
  });

  it("rolls over midnight Cairo, not UTC", () => {
    const t = toCairo(iso("2026-10-24T22:30:00Z")); // 01:30 Sunday 25 Oct in Cairo
    expect([t.day, t.weekday, t.hour, t.minute]).toEqual([25, 0, 1, 30]);
  });

  it("uses UTC+2 in winter", () => {
    expect(toCairo(iso("2026-11-14T08:00:00Z")).hour).toBe(10);
  });
});

describe("cairoToUtc / cairo — meetings are spelled in Cairo wall-clock time", () => {
  it.each([
    ["2026-10-24", "10:00", "2026-10-24T07:00:00Z"], // DST
    ["2026-10-31", "10:00", "2026-10-31T08:00:00Z"], // after DST ends
    ["2026-11-14", "10:00", "2026-11-14T08:00:00Z"],
    ["2026-09-05", "10:00", "2026-09-05T07:00:00Z"],
    ["2026-10-13", "18:00", "2026-10-13T15:00:00Z"],
    ["2026-11-03", "18:00", "2026-11-03T16:00:00Z"],
  ])("%s %s Cairo = %s", (date, time, utc) => {
    expect(cairo(date, time)).toBe(iso(utc));
  });

  it("is the inverse of toCairo for every hour across the October change", () => {
    for (let h = 0; h < 24 * 5; h++) {
      const utc = iso("2026-10-27T00:00:00Z") + h * 3_600_000;
      const t = toCairo(utc);
      // 23:00–23:59 on 29 Oct happens twice (clocks go back at 24:00): that wall time is
      // genuinely ambiguous, and no inverse can tell the two instants apart.
      if (t.month === 10 && t.day === 29 && t.hour === 23) continue;
      expect(cairoToUtc(t.year, t.month, t.day, t.hour, t.minute)).toBe(utc);
    }
  });

  it("the documented demo moment: Sat 24 Oct 2026, 10:12 Cairo", () => {
    expect(cairo("2026-10-24", "10:12")).toBe(iso("2026-10-24T07:12:00Z"));
  });
});
