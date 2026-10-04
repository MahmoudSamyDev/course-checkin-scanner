import { getOffsetMs, hasSynced, now, resetServerClock, syncServerTime } from "./serverClock";

describe("serverClock", () => {
  beforeEach(() => resetServerClock());

  it("starts with no offset and not synced", () => {
    expect(getOffsetMs()).toBe(0);
    expect(hasSynced()).toBe(false);
  });

  it("computes the offset as serverTime − receivedAt", () => {
    syncServerTime("2026-10-24T09:00:00.000Z", Date.parse("2026-10-24T09:00:05.000Z"));
    expect(getOffsetMs()).toBe(-5000);
    expect(hasSynced()).toBe(true);
  });

  it("now() follows the server when the device clock is wrong", () => {
    // Device claims it is two hours ahead of the server.
    const device = Date.parse("2026-10-24T11:00:00.000Z");
    jest.spyOn(Date, "now").mockReturnValue(device);
    syncServerTime("2026-10-24T09:00:00.000Z", device);
    expect(now()).toBe(Date.parse("2026-10-24T09:00:00.000Z"));

    // Time passes on the device: server time passes with it.
    jest.spyOn(Date, "now").mockReturnValue(device + 60_000);
    expect(now()).toBe(Date.parse("2026-10-24T09:01:00.000Z"));
    jest.restoreAllMocks();
  });

  it.each([undefined, null, 123, "", "not a date"])("ignores a bad serverTime (%p)", (bad) => {
    syncServerTime("2026-10-24T09:00:00.000Z", Date.parse("2026-10-24T09:00:01.000Z"));
    const before = getOffsetMs();
    syncServerTime(bad);
    expect(getOffsetMs()).toBe(before);
  });
});
