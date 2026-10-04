import * as SecureStore from "expo-secure-store";
import {
  ACCESS_KEY,
  REFRESH_KEY,
  clearTokens,
  getAccessToken,
  getRefreshToken,
  hasSession,
  setTokens,
} from "./tokenStore";

describe("tokenStore", () => {
  beforeEach(async () => {
    await clearTokens();
    jest.clearAllMocks();
  });

  it("stores the two tokens under two separate short keys, device-only", async () => {
    await setTokens({ accessToken: "a.b.c", refreshToken: "r-123" });

    expect(SecureStore.setItemAsync).toHaveBeenCalledTimes(2);
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(ACCESS_KEY, "a.b.c", {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(REFRESH_KEY, "r-123", {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
    expect(ACCESS_KEY).not.toBe(REFRESH_KEY);
  });

  it("reads them back", async () => {
    await setTokens({ accessToken: "A", refreshToken: "R" });
    expect(await getAccessToken()).toBe("A");
    expect(await getRefreshToken()).toBe("R");
  });

  it("caches the access token (one SecureStore read for many requests)", async () => {
    await setTokens({ accessToken: "A", refreshToken: "R" });
    await getAccessToken();
    await getAccessToken();
    expect(SecureStore.getItemAsync).not.toHaveBeenCalled(); // populated by setTokens
  });

  it("hasSession reflects the refresh token", async () => {
    expect(await hasSession()).toBe(false);
    await setTokens({ accessToken: "A", refreshToken: "R" });
    expect(await hasSession()).toBe(true);
  });

  it("clearTokens removes both and the cache", async () => {
    await setTokens({ accessToken: "A", refreshToken: "R" });
    await clearTokens();
    expect(await getAccessToken()).toBeNull();
    expect(await getRefreshToken()).toBeNull();
    expect(await hasSession()).toBe(false);
  });

  it("never touches AsyncStorage (B-02)", async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const AsyncStorage = require("@react-native-async-storage/async-storage");
    await setTokens({ accessToken: "A", refreshToken: "R" });
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
  });
});
