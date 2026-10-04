/** @type {import('jest').Config} */
module.exports = {
  preset: "jest-expo",
  // Env first (modules read it at import), then the framework-level setup.
  setupFiles: ["<rootDir>/jest.env.js"],
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
    "^@assets/(.*)$": "<rootDir>/assets/$1",
  },
  // jest-expo's default list, plus the ESM-only packages the app imports (query-string and its helpers, immer/Redux).
  transformIgnorePatterns: [
    "node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|query-string|decode-uri-component|split-on-first|filter-obj|immer|@reduxjs/toolkit|redux|redux-thunk|reselect|react-redux)",
  ],
  testPathIgnorePatterns: ["/node_modules/", "/.maestro/", "/dist/"],
  collectCoverageFrom: ["src/**/*.{ts,tsx}", "!src/**/*.test.{ts,tsx}"],
};
