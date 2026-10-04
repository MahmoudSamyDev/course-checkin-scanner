import type { AxiosInstance } from "axios";
import { mockAdapter } from "./adapter";

export { mockControls, resetMockControls, mockNow } from "./controls";
export { resetMockSessions, expireAllAccessTokens } from "./sessions";

/**
 * Route an axios instance through the mock. Called from `apiClient.ts` only, behind
 * `__DEV__ && EXPO_PUBLIC_API_MOCKING === "true"`; nothing else imports this module except tests.
 */
export function installMockAdapter(client: AxiosInstance): void {
  client.defaults.adapter = mockAdapter;
}
