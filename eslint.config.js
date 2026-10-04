// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

/**
 * Project rules (SNFR-MNT-06, AGENTS.md §6). Each one stops a mistake that is easy to make and
 * expensive to find: a hard-coded colour, a layout that breaks in RTL, a decision made from the
 * device clock, a log line that leaks a student.
 */

// 1. Colour lives in the token files only. `#fff`, `#1A2633`, `bg-[#F4B400]`, `"#0001"` …
const HEX = "#[0-9a-fA-F]{3,8}\\b";
const noRawHex = [
  {
    selector: `Literal[value=/${HEX}/]`,
    message: "No raw hex colours. Use a token (Tailwind class, or `src/theme/tokens.ts`).",
  },
  {
    selector: `TemplateElement[value.raw=/${HEX}/]`,
    message: "No raw hex colours. Use a token (Tailwind class, or `src/theme/tokens.ts`).",
  },
];

// 2. The device clock never decides anything — `serverClock.now()` does (SCN-GEN-08).
const noDeviceClock = [
  {
    selector: "NewExpression[callee.name='Date'][arguments.length=0]",
    message: "Do not read the device clock. Use `now()` from `@/services/serverClock`.",
  },
];

// 3. Logical direction only (SCN-GEN-01): start/end, never left/right.
const PHYSICAL_CLASSES =
  "(^|\\s)(-?(ml|mr|pl|pr|left|right)-|border-(l|r)(-|\\s|$)|rounded-(l|r|tl|tr|bl|br)(-|\\s|$)|text-(left|right)(\\s|$)|float-(left|right)|clear-(left|right))";
const PHYSICAL_STYLE_KEYS =
  "^(left|right|marginLeft|marginRight|paddingLeft|paddingRight|borderLeftWidth|borderRightWidth|borderLeftColor|borderRightColor|borderTopLeftRadius|borderTopRightRadius|borderBottomLeftRadius|borderBottomRightRadius)$";
const noPhysicalDirection = [
  {
    selector: `Literal[value=/${PHYSICAL_CLASSES}/]`,
    message:
      "Use logical classes (ms-/me-/ps-/pe-/start-/end-/border-s/border-e/text-start), not left/right.",
  },
  {
    selector: `Property[key.name=/${PHYSICAL_STYLE_KEYS}/]`,
    message:
      "Use marginStart/marginEnd/paddingStart/paddingEnd/start/end, not left/right style keys.",
  },
];

module.exports = defineConfig([
  expoConfig,
  { ignores: ["dist/*", ".expo/*", "coverage/*"] },

  {
    rules: {
      "no-restricted-syntax": ["error", ...noRawHex, ...noDeviceClock],
      "no-restricted-properties": [
        "error",
        {
          object: "Date",
          property: "now",
          message: "Do not read the device clock. Use `now()` from `@/services/serverClock`.",
        },
      ],
      // Logging goes through `devLog` (dev builds only, never a body or a name).
      "no-console": "error",
    },
  },

  // UI files: direction rules too.
  {
    files: [
      "app/**/*.{ts,tsx}",
      "src/components/**/*.{ts,tsx}",
      "src/features/**/components/**/*.{ts,tsx}",
    ],
    rules: {
      "no-restricted-syntax": ["error", ...noRawHex, ...noDeviceClock, ...noPhysicalDirection],
    },
  },

  // The token files are where colour is allowed to be a literal.
  {
    files: ["tailwind.config.js", "src/theme/tokens.ts"],
    rules: { "no-restricted-syntax": ["error", ...noDeviceClock] },
  },

  // The places that legitimately own the clock or the console.
  {
    files: ["src/services/serverClock.ts", "src/services/mock/**", "src/services/devLog.ts"],
    rules: {
      "no-restricted-properties": "off",
      "no-restricted-syntax": ["error", ...noRawHex],
      "no-console": "off",
    },
  },

  // Tests: free to use hex fixtures, fake clocks and the console.
  {
    files: ["**/*.test.{ts,tsx}", "jest.setup.ts"],
    rules: {
      "no-restricted-syntax": "off",
      "no-restricted-properties": "off",
      "no-console": "off",
    },
  },
]);
