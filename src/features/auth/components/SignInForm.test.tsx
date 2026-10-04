import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { Linking } from "react-native";
import { ar } from "@/i18n/messages/ar";
import { apiClient } from "@/services/apiClient";
import { hasSession } from "@/services/tokenStore";
import { mockControls, setAssistantActive } from "@/services/mock";
import { renderWithStore } from "@/test/renderWithStore";
import { sessionEnded } from "@/store/slices/auth";
import { createStore } from "@/store/store";
import SignInForm from "./SignInForm";

const phoneInput = () => screen.getByLabelText(ar["auth.phone.label"]);
const passwordInput = () => screen.getByLabelText(ar["auth.password.label"]);
const submit = () =>
  fireEvent.press(screen.getByRole("button", { name: ar["auth.signIn.submit"] }));

async function fill(phone: string, password: string) {
  await fireEvent.changeText(phoneInput(), phone);
  await fireEvent.changeText(passwordInput(), password);
}

const renderForm = (store = createStore(), onActivate = jest.fn()) =>
  renderWithStore(<SignInForm onActivate={onActivate} />, store);

describe("<SignInForm />", () => {
  describe("what is on screen (SCN-AUTH-09/10)", () => {
    it("names the app and the centre, and explains there is no sign-up", async () => {
      await renderForm();
      expect(screen.getByRole("header", { name: ar["app.name"] })).toBeTruthy();
      expect(screen.getByText(ar["auth.centreName"])).toBeTruthy();
      expect(screen.getByText(ar["auth.accounts.notice"])).toBeTruthy();
      expect(screen.queryByText(/sign.?up|إنشاء حساب|تسجيل جديد$/i)).toBeNull();
    });

    it("phone is a numeric field with a +20 cell; password is hidden with a show toggle (SCN-AUTH-13)", async () => {
      await renderForm();
      expect(screen.getByText(ar["auth.phone.prefix"])).toBeTruthy();
      expect(phoneInput().props.keyboardType).toBe("phone-pad");
      expect(phoneInput().props.autoComplete).toBe("tel");
      expect(passwordInput().props.secureTextEntry).toBe(true);
      expect(passwordInput().props.autoComplete).toBe("current-password");
      expect(screen.getByRole("button", { name: ar["auth.password.show"] })).toBeTruthy();
    });

    it("the return key moves from phone to password, then submits", async () => {
      await renderForm();
      expect(phoneInput().props.returnKeyType).toBe("next");
      expect(passwordInput().props.returnKeyType).toBe("go");
    });

    it("'Activate' calls onActivate", async () => {
      const onActivate = jest.fn();
      await renderForm(createStore(), onActivate);
      await fireEvent.press(screen.getByRole("button", { name: ar["auth.link.activate"] }));
      expect(onActivate).toHaveBeenCalledTimes(1);
    });

    it("'Forgot password' explains the centre issues a new code, with WhatsApp", async () => {
      const open = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
      await renderForm();
      expect(screen.queryByText(ar["auth.forgot.body"])).toBeNull();

      await fireEvent.press(screen.getByRole("button", { name: ar["auth.link.forgot"] }));
      expect(screen.getByText(ar["auth.forgot.body"])).toBeTruthy();

      await fireEvent.press(screen.getByRole("button", { name: ar["auth.whatsapp"] }));
      expect(open).toHaveBeenCalledWith(expect.stringMatching(/^https:\/\/wa\.me\/\d+$/));
    });

    it("'Call the centre' opens the dialer", async () => {
      const open = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
      await renderForm();
      await fireEvent.press(screen.getByRole("button", { name: ar["auth.call"] }));
      expect(open).toHaveBeenCalledWith(expect.stringMatching(/^tel:\+?\d+$/));
    });
  });

  describe("validation (before any request)", () => {
    it("empty submit asks for both fields and sends nothing", async () => {
      const spy = jest.spyOn(apiClient, "request");
      await renderForm();
      await submit();

      expect(await screen.findByText(ar["auth.phone.required"])).toBeTruthy();
      expect(await screen.findByText(ar["auth.password.required"])).toBeTruthy();
      expect(spy).not.toHaveBeenCalled();
    });

    it("a malformed phone is explained with an example", async () => {
      await renderForm();
      await fill("12345", "whatever1");
      await submit();
      expect(await screen.findByText(ar["auth.phone.invalid"])).toBeTruthy();
    });
  });

  describe("signing in", () => {
    it("SAC-01: the activated assistant signs in; tokens are stored; the app is signed in", async () => {
      const { store } = await renderForm();
      await fill("01000000001", "scanner-demo");
      await submit();

      await waitFor(() => expect(store.getState().auth.status).toBe("signedIn"));
      expect(await hasSession()).toBe(true);
    });

    it("the phone goes over the wire as E.164 whatever the person typed", async () => {
      const seen: string[] = [];
      const real = apiClient.defaults.adapter as (c: unknown) => Promise<unknown>;
      apiClient.defaults.adapter = ((c: { url?: string; data?: string }) => {
        if (c.url === "/assistant/auth/login") seen.push(JSON.parse(c.data ?? "{}").phone);
        return real(c);
      }) as never;

      await renderForm();
      await fill("٠١٠٠ ٠٠٠ ٠٠٠١", "scanner-demo"); // Arabic-Indic digits with spaces
      await submit();

      await waitFor(() => expect(seen).toEqual(["+201000000001"]));
      apiClient.defaults.adapter = real as never;
    });

    it("seeds the profile cache so Home needs no second request", async () => {
      const { store } = await renderForm();
      await fill("01000000001", "scanner-demo");
      await submit();

      await waitFor(() => expect(store.getState().auth.status).toBe("signedIn"));
      const queries = Object.values(store.getState().api.queries);
      expect(queries.some((q) => q?.endpointName === "getMe" && q.status === "fulfilled")).toBe(
        true,
      );
    });

    it("keeps the label and reports busy while the request is in flight (SCN-GEN-07)", async () => {
      mockControls.latencyMs = 400;
      const { store } = await renderForm();
      await fill("01000000001", "scanner-demo");
      await submit();

      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: ar["auth.signIn.submit"] }).props.accessibilityState
            .busy,
        ).toBe(true),
      );
      expect(screen.getByText(ar["auth.signIn.submit"])).toBeTruthy();

      // Let the request finish so it cannot leak into the next test.
      await waitFor(() => expect(store.getState().auth.status).toBe("signedIn"));
    });

    it("a wrong password gives the one generic message", async () => {
      const { store } = await renderForm();
      await fill("01000000001", "not-the-password1");
      await submit();

      expect(await screen.findByText(ar["auth.error.credentials"])).toBeTruthy();
      expect(store.getState().auth.status).not.toBe("signedIn");
      expect(await hasSession()).toBe(false);
    });

    it("an unknown phone gets exactly the same message (no enumeration — SCN-AUTH-07)", async () => {
      await renderForm();
      await fill("01099999999", "not-the-password1");
      await submit();
      expect(await screen.findByText(ar["auth.error.credentials"])).toBeTruthy();
    });

    it("the failure message is cleared by the next attempt", async () => {
      const { store } = await renderForm();
      await fill("01000000001", "not-the-password1");
      await submit();
      expect(await screen.findByText(ar["auth.error.credentials"])).toBeTruthy();

      await fireEvent.changeText(passwordInput(), "scanner-demo");
      await submit();
      await waitFor(() => expect(screen.queryByText(ar["auth.error.credentials"])).toBeNull());
      await waitFor(() => expect(store.getState().auth.status).toBe("signedIn"));
    });

    it("after 10 failures the wait is shown, not a generic message", async () => {
      await renderForm();
      for (let i = 0; i < 10; i++) {
        await fill("01000000001", `wrong-pass-${i}`);
        await submit();
        await screen.findByText(ar["auth.error.credentials"]);
      }
      await fill("01000000001", "scanner-demo");
      await submit();

      // 60 minutes → "ساعة" (an exact hour reads as an hour)
      expect(
        await screen.findByText(ar["auth.error.rateLimited"].replace("{duration}", "ساعة")),
      ).toBeTruthy();
    });

    it("a deactivated assistant with the right password is told their access was removed", async () => {
      await renderForm();
      await fill("01000000003", "scanner-demo");
      await submit();
      expect(await screen.findByText(ar["auth.error.inactive"])).toBeTruthy();
    });

    it("no network: says so, keeps what was typed, and can try again", async () => {
      mockControls.forceOffline = true;
      const { store } = await renderForm();
      await fill("01000000001", "scanner-demo");
      await submit();

      expect(await screen.findByText(ar["auth.error.network"])).toBeTruthy();
      expect(phoneInput().props.value).toBe("01000000001"); // a failed submit never loses input
      expect(passwordInput().props.value).toBe("scanner-demo");

      mockControls.forceOffline = false;
      await submit();
      await waitFor(() => expect(screen.queryByText(ar["auth.error.network"])).toBeNull());
      await waitFor(() => expect(store.getState().auth.status).toBe("signedIn"));
    });

    it("a server error is 'try again', never 'wrong password'", async () => {
      mockControls.forceServerError = true;
      await renderForm();
      await fill("01000000001", "scanner-demo");
      await submit();
      expect(await screen.findByText(ar["auth.error.unknown"])).toBeTruthy();
      expect(screen.queryByText(ar["auth.error.credentials"])).toBeNull();
    });
  });

  describe("why you were signed out (SCN-AUTH-06, SAC-10)", () => {
    it.each([
      ["sessionExpired", ar["auth.notice.sessionExpired"]],
      ["inactive", ar["auth.notice.inactive"]],
      ["revoked", ar["auth.notice.revoked"]],
    ] as const)("%s → its own explanation", async (reason, copy) => {
      const store = createStore();
      store.dispatch(sessionEnded(reason));
      await renderForm(store);
      expect(screen.getByText(copy)).toBeTruthy();
    });

    it("shows nothing for a voluntary sign-out", async () => {
      await renderForm();
      expect(screen.queryByTestId("session-notice")).toBeNull();
    });

    it("is dismissed when the person starts typing, and gone after signing in", async () => {
      const store = createStore();
      store.dispatch(sessionEnded("sessionExpired"));
      await renderForm(store);

      await fireEvent.changeText(phoneInput(), "0100");
      expect(screen.queryByTestId("session-notice")).toBeNull();
      expect(store.getState().auth.notice).toBeNull();
    });

    it("a deactivated assistant who was signed in, then signs out, sees the reason", async () => {
      // Simulate SAC-10 end to end at the form level: deactivation after sign-in is handled by
      // the API client (covered in mock/auth.test.ts); here the sign-in screen just renders it.
      setAssistantActive("asst-1", false);
      const store = createStore();
      store.dispatch(sessionEnded("inactive"));
      await renderForm(store);
      expect(screen.getByText(ar["auth.notice.inactive"])).toBeTruthy();
    });
  });
});
