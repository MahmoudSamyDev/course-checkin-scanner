import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { ar } from "@/i18n/messages/ar";
import { apiClient } from "@/services/apiClient";
import { mockControls } from "@/services/mock";
import { hasSession } from "@/services/tokenStore";
import { renderWithStore } from "@/test/renderWithStore";
import SetPasswordForm from "./SetPasswordForm";

const PHONE = "01000000002";
const passwordInput = () => screen.getByLabelText(ar["auth.password.label"]);
const submit = () =>
  fireEvent.press(screen.getByRole("button", { name: ar["setPassword.submit"] }));

async function ticket(): Promise<string> {
  const res = (await apiClient.post("/assistant/auth/activate", {
    phone: "+201000000002",
    code: "K7P2QX9M",
    device: { deviceId: "d1", platform: "android", model: "x", osVersion: "14", appVersion: "1" },
  })) as { data: { activationTicket: string } };
  return res.data.activationTicket;
}

const ruleLabel = (key: keyof typeof ar, met: boolean) =>
  `${ar[key]} — ${met ? ar["setPassword.rule.met"] : ar["setPassword.rule.unmet"]}`;

describe("<SetPasswordForm /> (SCN-AUTH-02/03)", () => {
  it("shows the rules BEFORE the first keystroke, none marked yet", async () => {
    await renderWithStore(
      <SetPasswordForm activationTicket="t" phone={PHONE} onRestart={jest.fn()} />,
    );
    expect(screen.getByText(ar["setPassword.rules"])).toBeTruthy();
    for (const key of [
      "setPassword.rule.length",
      "setPassword.rule.letter",
      "setPassword.rule.digit",
      "setPassword.rule.equalsPhone",
      "setPassword.rule.common",
    ] as const) {
      expect(screen.getByLabelText(ruleLabel(key, false))).toBeTruthy(); // present and unmet
    }
  });

  it("ticks each rule as it is met, and says so to a screen reader", async () => {
    await renderWithStore(
      <SetPasswordForm activationTicket="t" phone={PHONE} onRestart={jest.fn()} />,
    );

    await fireEvent.changeText(passwordInput(), "abcdefgh");
    expect(screen.getByLabelText(ruleLabel("setPassword.rule.length", true))).toBeTruthy();
    expect(screen.getByLabelText(ruleLabel("setPassword.rule.letter", true))).toBeTruthy();
    expect(screen.getByLabelText(ruleLabel("setPassword.rule.digit", false))).toBeTruthy();

    await fireEvent.changeText(passwordInput(), "abcdefg1");
    expect(screen.getByLabelText(ruleLabel("setPassword.rule.digit", true))).toBeTruthy();
  });

  it("the phone number is not an acceptable password", async () => {
    await renderWithStore(
      <SetPasswordForm activationTicket="t" phone={PHONE} onRestart={jest.fn()} />,
    );
    await fireEvent.changeText(passwordInput(), PHONE);
    expect(screen.getByLabelText(ruleLabel("setPassword.rule.equalsPhone", false))).toBeTruthy();
  });

  it("a weak password is stopped on the device — nothing is sent", async () => {
    const spy = jest.spyOn(apiClient, "request");
    await renderWithStore(
      <SetPasswordForm activationTicket="t" phone={PHONE} onRestart={jest.fn()} />,
    );
    await fireEvent.changeText(passwordInput(), "short1");
    await submit();

    expect(await screen.findByText(ar["setPassword.error.rejected"])).toBeTruthy();
    expect(spy).not.toHaveBeenCalled();
  });

  it("a valid password signs the assistant in and stores the tokens", async () => {
    const t = await ticket();
    const { store } = await renderWithStore(
      <SetPasswordForm activationTicket={t} phone={PHONE} onRestart={jest.fn()} />,
    );
    await fireEvent.changeText(passwordInput(), "door2026gate");
    await submit();

    await waitFor(() => expect(store.getState().auth.status).toBe("signedIn"));
    expect(await hasSession()).toBe(true);
  });

  it("password field is hidden, with a show toggle and the right autofill hints", async () => {
    await renderWithStore(
      <SetPasswordForm activationTicket="t" phone={PHONE} onRestart={jest.fn()} />,
    );
    expect(passwordInput().props.secureTextEntry).toBe(true);
    expect(passwordInput().props.autoComplete).toBe("new-password");
    expect(passwordInput().props.textContentType).toBe("newPassword");
    expect(screen.getByRole("button", { name: ar["auth.password.show"] })).toBeTruthy();
  });

  it("an expired ticket sends the person back to activation", async () => {
    const t = await ticket();
    mockControls.clockOffsetMs = 6 * 60 * 1000;
    const onRestart = jest.fn();
    await renderWithStore(
      <SetPasswordForm activationTicket={t} phone={PHONE} onRestart={onRestart} />,
    );
    await fireEvent.changeText(passwordInput(), "door2026gate");
    await submit();

    expect(await screen.findByText(ar["setPassword.error.ticketExpired"])).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: ar["activate.title"] }));
    expect(onRestart).toHaveBeenCalledTimes(1);
  });

  it("no network keeps the password the person typed", async () => {
    const t = await ticket();
    mockControls.forceOffline = true;
    await renderWithStore(
      <SetPasswordForm activationTicket={t} phone={PHONE} onRestart={jest.fn()} />,
    );
    await fireEvent.changeText(passwordInput(), "door2026gate");
    await submit();

    expect(await screen.findByText(ar["auth.error.network"])).toBeTruthy();
    expect(passwordInput().props.value).toBe("door2026gate");
  });
});
