/* eslint-env jest */
import { resetMock, mockControls } from "@/services/mock";
import { clearTokens } from "@/services/tokenStore";

/**
 * Global test setup. Native modules the app touches at import time are replaced with
 * in-memory fakes so the suite runs headless (build-ahead mode, AGENTS.md §5.3).
 */

// expo-secure-store: an in-memory Map, so tokenStore is testable end to end.
const mockSecureStore = new Map<string, string>();
jest.mock("expo-secure-store", () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: "WHEN_UNLOCKED_THIS_DEVICE_ONLY",
  getItemAsync: jest.fn(async (key: string) => mockSecureStore.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => {
    mockSecureStore.set(key, value);
  }),
  deleteItemAsync: jest.fn(async (key: string) => {
    mockSecureStore.delete(key);
  }),
  __backing: mockSecureStore,
}));

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

jest.mock("@react-native-community/netinfo", () =>
  require("@react-native-community/netinfo/jest/netinfo-mock.js"),
);

jest.mock(
  "react-native-safe-area-context",
  () => require("react-native-safe-area-context/jest/mock").default,
);

jest.mock("expo-camera", () => require("@/test/expoCameraMock"));
jest.mock("expo-haptics", () => ({
  impactAsync: jest.fn(async () => undefined),
  notificationAsync: jest.fn(async () => undefined),
  ImpactFeedbackStyle: { Light: "light" },
  NotificationFeedbackType: { Error: "error" },
}));
jest.mock("expo-keep-awake", () => ({
  activateKeepAwakeAsync: jest.fn(async () => undefined),
  deactivateKeepAwake: jest.fn(async () => undefined),
}));

jest.mock("expo-updates", () => ({ reloadAsync: jest.fn(async () => undefined) }));

jest.mock("expo-crypto", () => ({
  randomUUID: () => require("crypto").randomUUID(),
}));

jest.mock("expo-device", () => ({
  modelName: "Test Phone",
  modelId: "test-1",
  brand: "Test",
  manufacturer: "Test",
  osVersion: "14",
}));

beforeEach(async () => {
  mockSecureStore.clear();
  // Fresh mock server, no latency, and no cached access token from the previous test.
  resetMock();
  mockControls.latencyMs = 0;
  await clearTokens();
  // The dev-only request log ("[api] GET /path") is noise in test output.
  jest.spyOn(console, "log").mockImplementation(() => undefined);
});
