import { PASSWORD_MAX, validatePassword } from "./password";

describe("validatePassword (SCN-AUTH-03)", () => {
  it("accepts a good password", () => {
    expect(validatePassword("door2026gate")).toEqual([]);
    expect(validatePassword("Aa1aaaaa")).toEqual([]); // exactly 8
    expect(validatePassword("a1".repeat(32))).toEqual([]); // exactly 64
  });

  it("accepts Arabic letters and Arabic-Indic digits", () => {
    expect(validatePassword("بوابة٢٠٢٦")).toEqual([]);
  });

  it("LENGTH: under 8 and over 64", () => {
    expect(validatePassword("a1b2c3d")).toContain("LENGTH");
    expect(validatePassword("a1".repeat(32) + "x")).toContain("LENGTH");
    expect("a1".repeat(32) + "x").toHaveLength(PASSWORD_MAX + 1);
  });

  it("LETTER: needs at least one", () => {
    expect(validatePassword("12345678")).toContain("LETTER");
  });

  it("DIGIT: needs at least one", () => {
    expect(validatePassword("abcdefgh")).toContain("DIGIT");
  });

  it("EQUALS_PHONE: not the phone number", () => {
    expect(validatePassword("01012345678", "01012345678")).toContain("EQUALS_PHONE");
    expect(validatePassword("01012345678a", "01012345678")).not.toContain("EQUALS_PHONE");
    expect(validatePassword("01012345678")).not.toContain("EQUALS_PHONE"); // phone unknown
  });

  it("COMMON: obvious values, case-insensitively", () => {
    expect(validatePassword("Password1")).toContain("COMMON");
    expect(validatePassword("QWERTY123")).toContain("COMMON");
  });

  it("reports every broken rule, in display order", () => {
    expect(validatePassword("")).toEqual(["LENGTH", "LETTER", "DIGIT"]);
    expect(validatePassword("password")).toEqual(["DIGIT", "COMMON"]);
  });
});
