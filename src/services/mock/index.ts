import type { AxiosInstance } from "axios";
import { mockAdapter } from "./adapter";
import { resetMockControls } from "./controls";
import { resetMockDb } from "./db";
import { resetMockSessions } from "./sessions";

export { mockControls, resetMockControls, mockNow, setMockClockToCairo } from "./controls";
export { getFixtures, setAssistantActive, resetMockDb } from "./db";
export {
  expireAllAccessTokens,
  resetMockSessions,
  revokeDevice,
  revokeRefreshTokensFor,
} from "./sessions";

/**
 * Route an axios instance through the mock. Called from `apiClient.ts` only, behind
 * `__DEV__ && EXPO_PUBLIC_API_MOCKING === "true"`; nothing else imports this module except tests.
 */
export function installMockAdapter(client: AxiosInstance): void {
  client.defaults.adapter = mockAdapter;
}

/** Back to the seed: controls, database, sessions. The dev panel's "reset" and every test's setup. */
export function resetMock(): void {
  resetMockControls();
  resetMockDb();
  resetMockSessions();
}
