/**
 * DEV ONLY: with the mock on, the device's own "is this a ticket-shaped code?" refusal is skipped,
 * so *any* QR reaches the mock, which maps it to a student. `__DEV__` is a constant `false` in a
 * release build, so this is always `false` there and the bypass is dead code.
 */
export const acceptAnyQr = (): boolean => __DEV__ && process.env.EXPO_PUBLIC_API_MOCKING === "true";
