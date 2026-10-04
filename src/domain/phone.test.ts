import { formatPhone, fromE164, isValidEgyptianMobile, normalizePhone, toE164 } from "./phone";

describe("normalizePhone", () => {
  it.each([
    ["01012345678", "01012345678"],
    ["010 1234 5678", "01012345678"],
    ["010-1234-5678", "01012345678"],
    ["+201012345678", "01012345678"],
    ["+20 10 1234 5678", "01012345678"],
    ["00201012345678", "01012345678"],
    ["201012345678", "01012345678"],
    ["1012345678", "01012345678"], // typed after the "+20" prefix cell
    ["٠١٠١٢٣٤٥٦٧٨", "01012345678"], // Arabic-Indic digits
    ["۰۱۰۱۲۳۴۵۶۷۸", "01012345678"], // Persian digits
    ["01112345678", "01112345678"],
    ["01212345678", "01212345678"],
    ["01512345678", "01512345678"],
    ["01000000001", "01000000001"], // the mock assistants
  ])("%s → %s", (input, expected) => {
    expect(normalizePhone(input)).toBe(expected);
  });

  it.each([
    "",
    "   ",
    "0101234567", // 10 digits
    "010123456789", // 12 digits
    "01312345678", // 013 is not a mobile prefix
    "0212345678", // landline
    "+971501234567", // UAE
    "abcdefghijk",
    "0101234567a",
    "+20+1012345678",
  ])("rejects %p", (input) => {
    expect(normalizePhone(input)).toBeNull();
    expect(isValidEgyptianMobile(input)).toBe(false);
  });
});

describe("E.164", () => {
  it("converts national → E.164 → national", () => {
    expect(toE164("01012345678")).toBe("+201012345678");
    expect(fromE164("+201012345678")).toBe("01012345678");
  });

  it("fromE164 rejects non-Egyptian numbers", () => {
    expect(fromE164("+971501234567")).toBeNull();
  });
});

describe("formatPhone", () => {
  it("groups 3-4-4", () => {
    expect(formatPhone("01012345678")).toBe("010 1234 5678");
  });
});
