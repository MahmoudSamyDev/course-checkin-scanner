/** @type {import('tailwindcss').Config} */
module.exports = {
  // NOTE: Update this to include the paths to all files that contain Nativewind classes.
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      fontFamily: {
        rubik: ["Rubik-Regular", "sans-serif"],
        "rubik-bold": ["Rubik-Bold", "sans-serif"],
        "rubik-extrabold": ["Rubik-ExtraBold", "sans-serif"],
        "rubik-semibold": ["Rubik-SemiBold", "sans-serif"],
        "rubik-light": ["Rubik-Light", "sans-serif"],
        "rubik-medium": ["Rubik-Medium", "sans-serif"],
        tajawal: ["Tajawal-Regular", "sans-serif"],
        "tajawal-bold": ["Tajawal-Bold", "sans-serif"],
        "tajawal-extrabold": ["Tajawal-ExtraBold", "sans-serif"],
        "tajawal-black": ["Tajawal-Black", "sans-serif"],
        "tajawal-light": ["Tajawal-Light", "sans-serif"],
        "tajawal-extralight": ["Tajawal-ExtraLight", "sans-serif"],
        "tajawal-medium": ["Tajawal-Medium", "sans-serif"],
      },
      colors: {
        primary: {
          100: "#0061FF0A",
          200: "#0061FF1A",
          300: "#0061FF",
        },
        accent: {
          100: "#FBFBFD",
        },
        black: {
          DEFAULT: "#000000",
          100: "#8C8E98",
          200: "#666876",
          300: "#191D31",
        },
        danger: "#F75555",
      },
    },
  },
  plugins: [
    require("tailwindcss/plugin")(function ({ addComponents }) {
      addComponents({
        ".card-container": {
          "@apply bg-white border border-[#0F3A5F1A] rounded-2xl": {},
        },
        ".white-card": {
          "@apply bg-white border border-black/10 rounded-[16px] p-[16px]": {},
        },
        ".gray-button": {
          "@apply w-full h-[56px] rounded-[18px] bg-[#E5E7EB] items-center justify-center": {},
        },
      });
    }),
  ],
};
