import { fireEvent, renderHook, screen, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { Provider } from "react-redux";
import { ar } from "@/i18n/messages/ar";
import { setOnSessionEnded } from "@/services/apiClient";
import { mockControls, setAssistantActive } from "@/services/mock";
import { getAccessToken, hasSession } from "@/services/tokenStore";
import { newTrackedStore, renderWithStore } from "@/test/renderWithStore";
import { selectAuthNotice } from "@/store/slices/auth";
import { authApi } from "./api";
import ActivateForm from "./components/ActivateForm";
import SetPasswordForm from "./components/SetPasswordForm";
import { handleSessionEnded } from "./sessionEnded";
import { signOut } from "./signOut";
import { useRestoreSession } from "./useRestoreSession";

/**
 * SAC-01 end to end, headless: activate with the code, set a valid password, land signed in,
 * kill the app and reopen it without retyping anything. And the exits: sign-out, sign-out-all,
 * deactivation.
 */
describe("SAC-01 — activate and sign in", () => {
  it("activate → set password → signed in → kill and reopen → still signed in", async () => {
    // 1. Activate
    const onActivated = jest.fn();
    const first = await renderWithStore(
      <ActivateForm onActivated={onActivated} onSignIn={jest.fn()} />,
    );
    await fireEvent.changeText(screen.getByLabelText(ar["auth.phone.label"]), "01000000002");
    await fireEvent.changeText(screen.getByLabelText(ar["activate.code.label"]), "K7P2QX9M");
    await fireEvent.press(screen.getByRole("button", { name: ar["activate.submit"] }));
    await waitFor(() => expect(onActivated).toHaveBeenCalled());
    const { activationTicket, phone } = onActivated.mock.calls[0][0];
    await first.unmount();

    // 2. Set the first password
    const second = await renderWithStore(
      <SetPasswordForm activationTicket={activationTicket} phone={phone} onRestart={jest.fn()} />,
    );
    await fireEvent.changeText(screen.getByLabelText(ar["auth.password.label"]), "door2026gate");
    await fireEvent.press(screen.getByRole("button", { name: ar["setPassword.submit"] }));
    await waitFor(() => expect(second.store.getState().auth.status).toBe("signedIn"));
    await second.unmount();

    // 3. "Kill the app": a brand-new store with nothing in memory, only SecureStore survives.
    const reopened = newTrackedStore();
    function Wrapper({ children }: { children: ReactNode }) {
      return <Provider store={reopened}>{children}</Provider>;
    }
    expect(reopened.getState().auth.status).toBe("unknown");
    await renderHook(() => useRestoreSession(), { wrapper: Wrapper });
    await waitFor(() => expect(reopened.getState().auth.status).toBe("signedIn"));

    // …and the session is real: the profile loads with the stored token, nothing retyped.
    const me = await reopened.dispatch(authApi.endpoints.getMe.initiate());
    expect(me.data?.id).toBe("asst-2");
    expect(me.data?.appAccess).toBe("ACTIVE");
  });
});

describe("signing out (SCN-AUTH-08)", () => {
  async function signedInStore() {
    const store = newTrackedStore();
    await store.dispatch(
      authApi.endpoints.login.initiate({
        phone: "+201000000001",
        password: "scanner-demo",
        device: {
          deviceId: "d1",
          platform: "android",
          model: "x",
          osVersion: "14",
          appVersion: "1",
        },
      }),
    );
    // The mutation resolves first; `onQueryStarted` then stores the tokens and flips the status.
    await waitFor(() => expect(store.getState().auth.status).toBe("signedIn"));
    await store.dispatch(authApi.endpoints.getMe.initiate());
    return store;
  }

  it("clears tokens AND every cache, and returns to signed-out", async () => {
    const store = await signedInStore();
    expect(store.getState().auth.status).toBe("signedIn");
    expect(Object.keys(store.getState().api.queries)).not.toHaveLength(0);

    const result = await store.dispatch(signOut());

    expect(result).toEqual({ ok: true });
    expect(store.getState().auth.status).toBe("signedOut");
    expect(await hasSession()).toBe(false);
    expect(await getAccessToken()).toBeNull();
    expect(Object.keys(store.getState().api.queries)).toHaveLength(0); // nothing outlives the person
    expect(selectAuthNotice(store.getState())).toBeNull(); // a voluntary sign-out has no "reason"
  });

  it("still signs out locally when the phone has no signal", async () => {
    const store = await signedInStore();
    mockControls.forceOffline = true;

    expect(await store.dispatch(signOut())).toEqual({ ok: true });
    expect(await hasSession()).toBe(false);
  });

  it("sign out of ALL devices does not pretend when the server cannot be reached", async () => {
    const store = await signedInStore();
    mockControls.forceOffline = true;

    expect(await store.dispatch(signOut({ everywhere: true }))).toEqual({ ok: false });
    expect(store.getState().auth.status).toBe("signedIn"); // nothing was signed out
    expect(await hasSession()).toBe(true);
  });

  it("sign out of all devices revokes the refresh tokens, then signs this device out", async () => {
    const store = await signedInStore();
    expect(await store.dispatch(signOut({ everywhere: true }))).toEqual({ ok: true });
    expect(store.getState().auth.status).toBe("signedOut");
  });
});

describe("SAC-10 — deactivation", () => {
  it("the next request signs the device out with the reason, and every cache is cleared", async () => {
    const store = newTrackedStore();
    setOnSessionEnded((reason: Parameters<typeof handleSessionEnded>[1]) =>
      handleSessionEnded(store.dispatch, reason),
    );
    await store.dispatch(
      authApi.endpoints.login.initiate({
        phone: "+201000000001",
        password: "scanner-demo",
        device: {
          deviceId: "d1",
          platform: "android",
          model: "x",
          osVersion: "14",
          appVersion: "1",
        },
      }),
    );
    await waitFor(() => expect(store.getState().auth.status).toBe("signedIn"));

    setAssistantActive("asst-1", false); // the owner deactivates them in the Dashboard
    await store.dispatch(authApi.endpoints.getMe.initiate(undefined, { forceRefetch: true }));

    expect(store.getState().auth.status).toBe("signedOut");
    expect(selectAuthNotice(store.getState())).toBe("inactive");
    expect(await hasSession()).toBe(false);
    expect(
      Object.values(store.getState().api.queries).filter((q) => q?.status === "fulfilled"),
    ).toHaveLength(0);
  });
});
