import { configureStore } from "@reduxjs/toolkit";
import { renderHook, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { Provider } from "react-redux";
import { clearTokens, setTokens } from "@/services/tokenStore";
import authReducer from "@/store/slices/auth";
import { useRestoreSession } from "./useRestoreSession";

function makeStore() {
  return configureStore({ reducer: { auth: authReducer } });
}

function wrapperFor(store: ReturnType<typeof makeStore>) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <Provider store={store}>{children}</Provider>;
  };
}

describe("useRestoreSession", () => {
  beforeEach(async () => {
    await clearTokens();
  });

  it("starts unknown, so the guard waits instead of flashing sign-in", async () => {
    const store = makeStore();
    expect(store.getState().auth.status).toBe("unknown");
  });

  it("restores a session when a refresh token is stored", async () => {
    await setTokens({ accessToken: "A", refreshToken: "R" });
    const store = makeStore();

    await renderHook(() => useRestoreSession(), { wrapper: wrapperFor(store) });

    await waitFor(() => expect(store.getState().auth.status).toBe("signedIn"));
  });

  it("is signed out when nothing is stored", async () => {
    const store = makeStore();

    await renderHook(() => useRestoreSession(), { wrapper: wrapperFor(store) });

    await waitFor(() => expect(store.getState().auth.status).toBe("signedOut"));
  });

  it("treats a SecureStore failure as signed out, not a crash", async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const SecureStore = require("expo-secure-store");
    SecureStore.getItemAsync.mockRejectedValueOnce(new Error("keystore unavailable"));
    const store = makeStore();

    await renderHook(() => useRestoreSession(), { wrapper: wrapperFor(store) });

    await waitFor(() => expect(store.getState().auth.status).toBe("signedOut"));
  });

  it("does not re-run once resolved", async () => {
    const store = makeStore();
    await renderHook(() => useRestoreSession(), { wrapper: wrapperFor(store) });
    await waitFor(() => expect(store.getState().auth.status).toBe("signedOut"));

    await setTokens({ accessToken: "A", refreshToken: "R" }); // a later write must not flip it
    await new Promise((r) => setTimeout(r, 20));
    expect(store.getState().auth.status).toBe("signedOut");
  });
});
