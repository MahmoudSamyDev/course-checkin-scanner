import { attendedCount, filterCounts, filterRoster, sortRoster, tallyOf } from "./attendance";
import type { RosterMeetingStatus, RosterStudent } from "./session";

const student = (id: string, nameAr: string, arrived: boolean): RosterStudent => ({
  bookingId: id,
  reference: `KM-${id}`,
  name: { ar: nameAr, en: null },
  department: { ar: "مدني", en: "Civil" },
  phone: "01000000000",
  checkIn: arrived
    ? {
        id: `c-${id}`,
        at: "2026-10-24T07:10:00Z",
        by: { id: "a", name: { ar: "س", en: "S" } },
        method: "SCAN",
        undoableUntil: null,
      }
    : null,
  attended: 0,
  meetings: [],
});

const roster = [
  student("1", "ياسر", true),
  student("2", "أحمد", false),
  student("3", "سارة", true),
  student("4", "بدر", false),
  student("5", "منى", false),
];

describe("attendedCount", () => {
  it("counts ARRIVED meetings only — not NOT_YET, not UPCOMING", () => {
    const m = (status: RosterMeetingStatus["status"]): RosterMeetingStatus => ({
      meetingId: "m",
      number: 1,
      startsAt: "x",
      status,
      checkedInAt: null,
    });
    expect(attendedCount([m("ARRIVED"), m("NOT_YET"), m("UPCOMING"), m("ARRIVED")])).toBe(2);
    expect(attendedCount([])).toBe(0);
  });
});

describe("tallyOf", () => {
  it("arrived of expected, from the roster", () => {
    expect(tallyOf(roster)).toEqual({ arrived: 2, expected: 5 });
    expect(tallyOf([])).toEqual({ arrived: 0, expected: 0 });
  });
});

describe("sortRoster (SCN-STU-01)", () => {
  it("not yet first, then arrived, each A→Z in Arabic", () => {
    expect(sortRoster(roster).map((s) => s.name.ar)).toEqual([
      "أحمد",
      "بدر",
      "منى",
      "سارة",
      "ياسر",
    ]);
  });

  it("does not mutate its input", () => {
    const copy = [...roster];
    sortRoster(roster);
    expect(roster).toEqual(copy);
  });

  it("a student who just arrived moves below those still to come", () => {
    const after = roster.map((s) => (s.bookingId === "2" ? student("2", "أحمد", true) : s));
    const names = sortRoster(after).map((s) => s.name.ar);
    expect(names.slice(0, 2)).toEqual(["بدر", "منى"]);
    expect(names).toContain("أحمد");
  });
});

describe("filterRoster / filterCounts (SCN-STU-05)", () => {
  it("filters by attendance", () => {
    expect(filterRoster(roster, "ALL")).toHaveLength(5);
    expect(filterRoster(roster, "ARRIVED").map((s) => s.bookingId)).toEqual(["1", "3"]);
    expect(filterRoster(roster, "NOT_YET").map((s) => s.bookingId)).toEqual(["2", "4", "5"]);
  });

  it("chip counts add up", () => {
    const c = filterCounts(roster);
    expect(c).toEqual({ ALL: 5, ARRIVED: 2, NOT_YET: 3 });
    expect(c.ARRIVED + c.NOT_YET).toBe(c.ALL);
  });
});

import { matchesTerm, normalizeText, searchRoster } from "./attendance";

describe("search (SCN-STU-04, SAC-06)", () => {
  const s = (ar: string, en: string | null, ref: string, phone: string): RosterStudent => ({
    ...student("x", ar, false),
    name: { ar, en },
    reference: ref,
    phone,
  });
  const omar = s("عمر عادل فتحي", "Omar Adel Fathy", "KM-2610-7QX4PD", "01000000101");
  const ahmed = s("أحمد رضا جلال", null, "KM-2610-4WK9NB", "01100000106");
  const manna = s("منة الله حسن", "Mennatallah Hassan", "KM-2610-8BG4VT", "01122200114");

  it("normalizes diacritics, alef forms, yaa and ta marbuta", () => {
    expect(normalizeText("أحمد")).toBe("احمد");
    expect(normalizeText("عُمَر")).toBe("عمر");
    expect(normalizeText("منة")).toBe("منه");
    expect(normalizeText("على")).toBe("علي");
    expect(normalizeText("  OMAR ")).toBe("omar");
  });

  it.each([
    [omar, "عمر", true],
    [omar, "عما", false],
    [omar, "عادل", true], // any word, not just the first
    [omar, "فت", true],
    [omar, "omar", true],
    [omar, "OMAR fat", true], // every token must match, in any order
    [omar, "fat omar", true],
    [omar, "ahmed", false],
    [ahmed, "احمد", true], // typed without the hamza
    [manna, "منه", true],
    [manna, "منة", true],
    [omar, "7QX4PD", true], // reference
    [omar, "4pd", true], // last characters of the reference (SAC-06)
    [omar, "0100000010", true], // phone
    [omar, "", true], // empty term matches everyone
    [omar, "   ", true],
  ])("%#: %j", (st, term, expected) => {
    expect(matchesTerm(st, term)).toBe(expected);
  });

  it("an Arabic-only student is found by Arabic and never crashes on a null English name", () => {
    expect(matchesTerm(ahmed, "رضا")).toBe(true);
    expect(matchesTerm(ahmed, "null")).toBe(false);
  });

  it("searchRoster filters and keeps order", () => {
    expect(searchRoster([omar, ahmed, manna], "ا").map((x) => x.reference)).toEqual([
      "KM-2610-4WK9NB",
      "KM-2610-8BG4VT",
    ]);
  });
});
