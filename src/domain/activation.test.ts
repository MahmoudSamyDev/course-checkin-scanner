import { isCompleteActivationCode, normalizeActivationCode } from "./activation";

describe("normalizeActivationCode", () => {
  it.each([
    ["K7P2QX9M", "K7P2QX9M"],
    ["k7p2qx9m", "K7P2QX9M"], // case-insensitive
    ["K7P2-QX9M", "K7P2QX9M"], // separators dropped
    [" K7P2 QX9M ", "K7P2QX9M"],
    ["K7P2QXOM", "K7P2QX0M"], // O → 0
    ["K7P2QXIM", "K7P2QX1M"], // I → 1
    ["K7P2QXLM", "K7P2QX1M"], // L → 1
    ["K7P2QX9MZZZZ", "K7P2QX9M"], // never longer than 8
    ["K7P", "K7P"], // partial input is kept
    ["", ""],
  ])("%p → %p", (input, expected) => {
    expect(normalizeActivationCode(input)).toBe(expected);
  });

  it("drops U and symbols, which are not Crockford characters", () => {
    expect(normalizeActivationCode("UU!!@@")).toBe("");
  });

  it("is idempotent", () => {
    const once = normalizeActivationCode("k7p2-qxom");
    expect(normalizeActivationCode(once)).toBe(once);
  });
});

describe("isCompleteActivationCode", () => {
  it("needs exactly 8 valid characters", () => {
    expect(isCompleteActivationCode("K7P2QX9M")).toBe(true);
    expect(isCompleteActivationCode("K7P2QX9")).toBe(false);
    expect(isCompleteActivationCode("K7P2QX9MM")).toBe(false);
    expect(isCompleteActivationCode("k7p2qx9m")).toBe(false); // must already be normalised
  });
});
