/**
 * Single source of truth for the design tokens (docs/DESIGN_SYSTEM.md §3–§5).
 * `src/theme/tokens.ts` mirrors these values for the few places React Native needs a raw
 * value (status bar, tab bar, camera overlay); a test keeps the two in step.
 *
 * Tailwind stays at 3.4 — NativeWind 4.1 requires it (SD-020).
 *
 * @type {import('tailwindcss').Config}
 */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        // Paper surfaces
        paper: "#F3F5F6",
        sheet: "#FFFFFF",
        ink: "#1A2633",
        graphite: "#4A5763",
        concrete: "#8996A3", // decorative only — never text
        line: "#D3DAE0",
        "line-strong": "#AEB8C2",
        cyan: "#1C4DB8",
        "cyan-deep": "#102A5C",
        "cyan-wash": "#E8EEFB",
        safety: "#F4B400",
        "safety-press": "#DDA300",
        overlay: "rgba(26, 38, 51, 0.45)",
        // Dark scan surface (Scan screen only)
        scan: {
          bg: "#0E1620",
          chrome: "rgba(14, 22, 32, 0.72)",
          frame: "#FFFFFF",
          text: "#E7ECF1",
          muted: "#9AA7B4",
        },
        // Status families — always paired with the square marker and a word
        success: {
          DEFAULT: "#1F6B45",
          bg: "#E6F4EC",
          "bg-dark": "#153D2A",
          "text-dark": "#7FD4A4",
        },
        warning: {
          DEFAULT: "#8A4B00",
          bg: "#FFF1DC",
          "bg-dark": "#4A2A00",
          "text-dark": "#F2BE72",
        },
        danger: { DEFAULT: "#A8231B", bg: "#FCEBEA", "bg-dark": "#4A1210", "text-dark": "#F09A94" },
        neutral: {
          DEFAULT: "#4A5763",
          bg: "#EBEFF2",
          "bg-dark": "#1E2A36",
          "text-dark": "#AEB8C2",
        },
        info: { DEFAULT: "#1C4DB8", bg: "#E8EEFB", "bg-dark": "#132A52", "text-dark": "#9CBAF0" },
      },
      // One file = one family on both platforms (assets/fonts/brand/README.md)
      fontFamily: {
        title: ["Alexandria-SemiBold"],
        "title-bold": ["Alexandria-Bold"],
        sans: ["IBMPlexSansArabic-Regular"],
        "sans-medium": ["IBMPlexSansArabic-Medium"],
        "sans-semibold": ["IBMPlexSansArabic-SemiBold"],
        "sans-bold": ["IBMPlexSansArabic-Bold"],
      },
      // Type scale — minimum 13 px (Arabic legibility)
      fontSize: {
        verdict: ["34px", { lineHeight: "40px" }],
        title: ["24px", { lineHeight: "32px" }],
        tally: ["28px", { lineHeight: "34px" }],
        heading: ["18px", { lineHeight: "26px" }],
        subheading: ["16px", { lineHeight: "24px" }],
        body: ["15px", { lineHeight: "23px" }],
        input: ["16px", { lineHeight: "24px" }],
        label: ["13px", { lineHeight: "18px" }],
        caption: ["13px", { lineHeight: "18px" }],
      },
      borderRadius: {
        xs: "2px", // badges
        sm: "6px", // buttons, inputs, chips
        md: "12px", // cards, verdict card
        lg: "20px", // bottom sheets (top corners)
      },
      // Control heights: 48 px minimum target, primary button 56 px
      minHeight: { control: "48px", primary: "56px" },
      height: { control: "48px", primary: "56px", row: "72px", "list-item": "56px" },
    },
  },
  plugins: [],
};
