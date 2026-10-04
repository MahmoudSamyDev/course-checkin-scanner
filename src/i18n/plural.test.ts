import { plural, pluralCategory } from "./plural";

describe("pluralCategory — Arabic", () => {
  it.each([
    [0, "zero"],
    [1, "one"],
    [2, "two"],
    [3, "few"],
    [10, "few"],
    [11, "many"],
    [99, "many"],
    [100, "other"],
    [102, "other"], // CLDR: only n = 2 itself is "two"; 102 has mod100 = 2
    [103, "few"],
    [111, "many"],
    [8, "few"],
    [13, "many"],
  ] as const)("%i → %s", (n, expected) => {
    expect(pluralCategory("ar", n)).toBe(expected);
  });
});

describe("pluralCategory — English", () => {
  it.each([
    [0, "other"],
    [1, "one"],
    [2, "other"],
    [13, "other"],
  ] as const)("%i → %s", (n, expected) => {
    expect(pluralCategory("en", n)).toBe(expected);
  });
});

describe("plural()", () => {
  const forms = {
    zero: "لم يصل أحد",
    one: "وصل طالب",
    two: "وصل طالبان",
    few: "وصل {n} طلاب",
    many: "وصل {n} طالبًا",
    other: "وصل {n} طالب",
  };

  it("picks the Arabic form and substitutes {n}", () => {
    expect(plural("ar", 0, forms)).toBe("لم يصل أحد");
    expect(plural("ar", 8, forms)).toBe("وصل 8 طلاب");
    expect(plural("ar", 13, forms)).toBe("وصل 13 طالبًا");
  });

  it("falls back to `other` when a category has no form", () => {
    expect(plural("en", 5, { one: "{n} student", other: "{n} students" })).toBe("5 students");
    expect(plural("ar", 2, { other: "{n} طالب" })).toBe("2 طالب");
  });
});
