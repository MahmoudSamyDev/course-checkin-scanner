import {
  CLOSING_SOON_MS,
  computeWindow,
  getWindowState,
  isScanOpen,
  windowProgress,
} from "./window";

const T = (iso: string) => Date.parse(iso);

// Meeting 2 of ETB-2610-A: Sat 24 Oct 2026, 10:00–14:00 Cairo (UTC+3 in October after DST ends? Egypt
// observes DST: UTC+3 until the last Thursday of October). Using explicit +03:00 keeps the test exact.
const starts = T("2026-10-24T10:00:00+03:00");
const ends = T("2026-10-24T14:00:00+03:00");
const window = computeWindow(starts, ends);

describe("computeWindow (SBR-02)", () => {
  it("opens 60 minutes before the start and closes 30 minutes after the end", () => {
    expect(window.opensAt).toBe(T("2026-10-24T09:00:00+03:00"));
    expect(window.closesAt).toBe(T("2026-10-24T14:30:00+03:00"));
  });

  it("honours configured offsets (SDR-03)", () => {
    const w = computeWindow(starts, ends, 30, 0);
    expect(w.opensAt).toBe(T("2026-10-24T09:30:00+03:00"));
    expect(w.closesAt).toBe(ends);
  });
});

describe("getWindowState — the DUMMY_DATA §3 arithmetic", () => {
  it.each([
    ["08:00", "OPENS_IN"],
    ["08:59:59", "OPENS_IN"],
    ["09:00:00", "OPEN"], // the window opens exactly at 09:00
    ["10:12", "OPEN"], // the documented demo state
    ["14:00", "OPEN"], // the meeting has ended but the door is still open for stragglers
    ["14:14:59", "OPEN"],
    ["14:15:00", "CLOSING_SOON"], // 15 minutes left
    ["14:29:59", "CLOSING_SOON"],
    ["14:30:00", "CLOSED"], // closes exactly at 14:30
    ["14:31", "CLOSED"],
    ["20:00", "CLOSED"],
  ])("%s → %s", (time, expected) => {
    const now = T(`2026-10-24T${time.length === 5 ? `${time}:00` : time}+03:00`);
    expect(getWindowState(now, window)).toBe(expected);
  });

  it("is the same function whatever the device clock says — it only reads the time it is given", () => {
    // A phone set two hours ahead passes *its* time; the server-corrected `now` is what callers pass.
    const serverNow = T("2026-10-24T08:00:00+03:00");
    expect(getWindowState(serverNow, window)).toBe("OPENS_IN");
    expect(getWindowState(serverNow + 2 * 60 * 60 * 1000, window)).toBe("OPEN");
  });

  it("CLOSING_SOON starts exactly CLOSING_SOON_MS before close", () => {
    expect(getWindowState(window.closesAt - CLOSING_SOON_MS - 1, window)).toBe("OPEN");
    expect(getWindowState(window.closesAt - CLOSING_SOON_MS, window)).toBe("CLOSING_SOON");
  });
});

describe("isScanOpen", () => {
  it("is true for OPEN and CLOSING_SOON only", () => {
    expect(isScanOpen("OPEN")).toBe(true);
    expect(isScanOpen("CLOSING_SOON")).toBe(true);
    expect(isScanOpen("OPENS_IN")).toBe(false);
    expect(isScanOpen("CLOSED")).toBe(false);
  });
});

describe("windowProgress", () => {
  it("is 0 at opening, 1 at closing, and clamped outside", () => {
    expect(windowProgress(window.opensAt, window)).toBe(0);
    expect(windowProgress(window.closesAt, window)).toBe(1);
    expect(windowProgress(window.opensAt - 10_000_000, window)).toBe(0);
    expect(windowProgress(window.closesAt + 10_000_000, window)).toBe(1);
  });

  it("is proportional in between", () => {
    const mid = (window.opensAt + window.closesAt) / 2;
    expect(windowProgress(mid, window)).toBeCloseTo(0.5, 5);
  });

  it("copes with a zero-length window", () => {
    expect(windowProgress(5, { opensAt: 10, closesAt: 10 })).toBe(0);
    expect(windowProgress(15, { opensAt: 10, closesAt: 10 })).toBe(1);
  });
});
