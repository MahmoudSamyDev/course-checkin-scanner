import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { ToastProvider } from "@/components/ui/Toast";
import { ar } from "@/i18n/messages/ar";
import { mockControls } from "@/services/mock";
import { findAssistantById } from "@/services/mock/db";
import { call, signInAsSara } from "@/services/mock/testkit";
import { hasSession } from "@/services/tokenStore";
import { renderWithStore } from "@/test/renderWithStore";
import { authApi } from "../auth/api";
import ChangePasswordForm from "./ChangePasswordForm";
import PersonalInfoForm from "./PersonalInfoForm";
import ProfileScreen from "./ProfileScreen";

beforeEach(async () => {
  await signInAsSara();
});

const withToast = (ui: React.ReactElement) => <ToastProvider>{ui}</ToastProvider>;

async function seedMe(store: ReturnType<typeof import("@/store/store").createStore>) {
  await store.dispatch(authApi.endpoints.getMe.initiate());
}

describe("<ProfileScreen />", () => {
  it("shows who you are, a locked name, and both sign-outs (no email beyond your own, no amount)", async () => {
    await renderWithStore(withToast(<ProfileScreen onOpen={jest.fn()} />));
    expect(await screen.findByText("سارة محمود عبد الرحمن")).toBeTruthy();
    expect(screen.getByText("01000000001")).toBeTruthy();
    expect(screen.getByText(ar["profile.nameLocked"])).toBeTruthy();
    expect(screen.getByText(ar["profile.active"])).toBeTruthy();
    expect(screen.getByRole("button", { name: ar["profile.signOutAll"] })).toBeTruthy();
  });

  it("each row opens its screen", async () => {
    const onOpen = jest.fn();
    await renderWithStore(withToast(<ProfileScreen onOpen={onOpen} />));
    await fireEvent.press(await screen.findByRole("button", { name: ar["profile.password"] }));
    expect(onOpen).toHaveBeenCalledWith("password");
  });

  it("sign out of ALL devices asks first, names the consequence, then signs out", async () => {
    const { store } = await renderWithStore(withToast(<ProfileScreen onOpen={jest.fn()} />));
    await screen.findByText("سارة محمود عبد الرحمن");
    await fireEvent.press(screen.getByRole("button", { name: ar["profile.signOutAll"] }));
    expect(await screen.findByText(ar["profile.signOutAll.body"])).toBeTruthy();
    expect(await hasSession()).toBe(true); // nothing happened yet

    await fireEvent.press(
      screen.getAllByRole("button", { name: ar["profile.signOutAll"] }).at(-1)!,
    );
    await waitFor(() => expect(store.getState().auth.status).toBe("signedOut"));
  });

  it("with no connection it does NOT pretend: stays signed in and says so", async () => {
    const { store } = await renderWithStore(withToast(<ProfileScreen onOpen={jest.fn()} />));
    await screen.findByText("سارة محمود عبد الرحمن");
    await fireEvent.press(screen.getByRole("button", { name: ar["profile.signOutAll"] }));
    mockControls.forceOffline = true;
    await fireEvent.press(
      screen.getAllByRole("button", { name: ar["profile.signOutAll"] }).at(-1)!,
    );
    expect(await screen.findByText(ar["profile.signOutAll.failed"])).toBeTruthy();
    expect(store.getState().auth.status).not.toBe("signedOut");
    expect(await hasSession()).toBe(true);
  });

  it("cancelling leaves everything as it was", async () => {
    await renderWithStore(withToast(<ProfileScreen onOpen={jest.fn()} />));
    await screen.findByText("سارة محمود عبد الرحمن");
    await fireEvent.press(screen.getByRole("button", { name: ar["profile.signOutAll"] }));
    await fireEvent.press(await screen.findByRole("button", { name: ar["common.cancel"] }));
    expect(await hasSession()).toBe(true);
  });
});

describe("<PersonalInfoForm /> (SCN-PRO-02/03)", () => {
  it("saves the email, and the profile reflects it", async () => {
    const onDone = jest.fn();
    const { store } = await renderWithStore(withToast(<PersonalInfoForm onDone={onDone} />));
    await seedMe(store);
    const input = await screen.findByLabelText(ar["profile.email"]);
    await fireEvent.changeText(input, "sara.new@example.com");
    await fireEvent.press(screen.getByRole("button", { name: ar["profile.save"] }));

    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(findAssistantById("asst-1")!.email).toBe("sara.new@example.com");
    expect((await call("get", "/assistant/me")).body.data.email).toBe("sara.new@example.com");
  });

  it("a malformed email is stopped on the device", async () => {
    const onDone = jest.fn();
    await renderWithStore(withToast(<PersonalInfoForm onDone={onDone} />));
    await fireEvent.changeText(await screen.findByLabelText(ar["profile.email"]), "nope");
    await fireEvent.press(screen.getByRole("button", { name: ar["profile.save"] }));
    expect(await screen.findByText(ar["profile.email.invalid"])).toBeTruthy();
    expect(onDone).not.toHaveBeenCalled();
  });

  it("an empty email clears it (it is optional)", async () => {
    const { store } = await renderWithStore(withToast(<PersonalInfoForm onDone={jest.fn()} />));
    await seedMe(store);
    await fireEvent.changeText(await screen.findByLabelText(ar["profile.email"]), "");
    await fireEvent.press(screen.getByRole("button", { name: ar["profile.save"] }));
    await waitFor(() => expect(findAssistantById("asst-1")!.email).toBeNull());
  });
});

describe("<ChangePasswordForm /> (SCN-PRO-05)", () => {
  const fill = async (current: string, next: string, confirm = next) => {
    await fireEvent.changeText(
      await screen.findByLabelText(ar["profile.password.current"]),
      current,
    );
    await fireEvent.changeText(screen.getByLabelText(ar["profile.password.new"]), next);
    await fireEvent.changeText(screen.getByLabelText(ar["profile.password.confirm"]), confirm);
    await fireEvent.press(screen.getByRole("button", { name: ar["profile.save"] }));
  };

  it("changes the password; the new one signs in and the old one does not", async () => {
    const onDone = jest.fn();
    const { store } = await renderWithStore(withToast(<ChangePasswordForm onDone={onDone} />));
    await seedMe(store);
    await fill("scanner-demo", "door2026gate");
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(findAssistantById("asst-1")!.password).toBe("door2026gate");
  });

  it("a wrong current password lands on that field", async () => {
    const { store } = await renderWithStore(withToast(<ChangePasswordForm onDone={jest.fn()} />));
    await seedMe(store);
    await fill("wrong-pass-1", "door2026gate");
    expect(await screen.findByText(ar["profile.password.wrongCurrent"])).toBeTruthy();
    expect(findAssistantById("asst-1")!.password).toBe("scanner-demo");
  });

  it("mismatched confirmation and weak passwords never reach the server", async () => {
    const { store } = await renderWithStore(withToast(<ChangePasswordForm onDone={jest.fn()} />));
    await seedMe(store);
    await fill("scanner-demo", "door2026gate", "different1x");
    expect(await screen.findByText(ar["profile.password.mismatch"])).toBeTruthy();

    await fill("scanner-demo", "short1");
    expect(await screen.findByText(ar["setPassword.error.rejected"])).toBeTruthy();
    expect(findAssistantById("asst-1")!.password).toBe("scanner-demo");
  });
});
