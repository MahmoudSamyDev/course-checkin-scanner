import { colors, fonts, radius, scanColors, statusColors } from "./tokens";

// The typed mirror and tailwind.config.js must never drift (DESIGN_SYSTEM §10).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const tw = require("../../tailwind.config.js").theme.extend;

const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

describe("design tokens", () => {
  it("colors mirror the Tailwind palette", () => {
    for (const [key, value] of Object.entries(colors)) {
      expect(tw.colors[kebab(key)]).toBe(value);
    }
  });

  it("scan colors mirror the Tailwind scan group", () => {
    for (const [key, value] of Object.entries(scanColors)) {
      expect(tw.colors.scan[key]).toBe(value);
    }
  });

  it("status colors mirror the Tailwind status families", () => {
    for (const [tone, v] of Object.entries(statusColors)) {
      const family = tw.colors[tone];
      expect(family.DEFAULT).toBe(v.text);
      expect(family.bg).toBe(v.bg);
      expect(family["bg-dark"]).toBe(v.bgDark);
      expect(family["text-dark"]).toBe(v.textDark);
    }
  });

  it("font families are the six brand files, one family per file", () => {
    const declared = Object.values(tw.fontFamily).flat();
    expect(new Set(declared)).toEqual(new Set(Object.values(fonts)));
  });

  it("radii mirror Tailwind", () => {
    for (const [key, value] of Object.entries(radius)) {
      expect(tw.borderRadius[key]).toBe(`${value}px`);
    }
  });

  it("every declared font has a file in the expo-font plugin list", () => {
    const app = require("../../app.json").expo;
    const fontPlugin = app.plugins.find((p: unknown) => Array.isArray(p) && p[0] === "expo-font");
    const files: string[] = fontPlugin[1].fonts;
    for (const family of Object.values(fonts)) {
      expect(files.some((f) => f.endsWith(`/${family}.ttf`))).toBe(true);
    }
  });
});
