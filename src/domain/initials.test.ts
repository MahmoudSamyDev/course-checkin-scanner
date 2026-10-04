import { initials } from "./initials";

describe("initials", () => {
  it.each([
    ["Sara Mahmoud", "SM"],
    ["sara mahmoud abdel rahman", "SM"], // only the first two words
    ["سارة محمود عبد الرحمن", "سم"],
    ["Karim", "K"],
    ["  Karim   Fathy  ", "KF"],
    ["", ""],
    ["   ", ""],
    ["عُمَر عادل", "عع"], // diacritics do not become the letter
    ["Ana-Maria Lopez", "AL"], // hyphen is dropped from the word, not split
  ])("%p → %p", (name, expected) => {
    expect(initials(name)).toBe(expected);
  });
});
