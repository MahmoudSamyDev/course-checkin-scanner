// Every test runs against the mock transport — the same path the app takes in development.
process.env.EXPO_PUBLIC_API_URL = process.env.EXPO_PUBLIC_API_URL || "https://api.test/api/v1";
process.env.EXPO_PUBLIC_API_MOCKING = "true";
