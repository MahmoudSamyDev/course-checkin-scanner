import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { ar } from "@/i18n/messages/ar";
import { apiClient } from "@/services/apiClient";
import { mockControls } from "@/services/mock";
import { renderWithStore } from "@/test/renderWithStore";
import ActivateForm from "./ActivateForm";

const phoneInput = () => screen.getByLabelText(ar["auth.phone.label"]);
const codeInput = () => screen.getByLabelText(ar["activate.code.label"]);
const submit = () => fireEvent.press(screen.getByRole("button", { name: ar["activate.submit"] }));

async function fill(phone: string, code: string) {
  await fireEvent.changeText(phoneInput(), phone);
  await fireEvent.changeText(codeInput(), code);
}

const renderForm = (props: Partial<Parameters<typeof ActivateForm>[0]> = {}) =>
  renderWithStore(<ActivateForm onActivated={jest.fn()} onSignIn={jest.fn()} {...props} />);

describe("<ActivateForm /> (SCN-AUTH-02, SBR-13, SAC-01)", () => {
  it("states the purpose and offers one code field and one phone field", async () => {
    await renderForm();
    expect(screen.getByRole("header", { name: ar["activate.title"] })).toBeTruthy();
    expect(screen.getByText(ar["activate.subtitle"])).toBeTruthy();
    expect(phoneInput()).toBeTruthy();
    expect(codeInput()).toBeTruthy();
  });

  it("validates before sending: phone, then an incomplete code", async () => {
    const onActivated = jest.fn();
    await renderForm({ onActivated });

    await fill("12", "K7P");
    await submit();

    expect(await screen.findByText(ar["auth.phone.invalid"])).toBeTruthy();
    expect(await screen.findByText(ar["activate.code.incomplete"])).toBeTruthy();
    expect(onActivated).not.toHaveBeenCalled();
  });

  it("the right code hands the ticket and the phone to the next step", async () => {
    const onActivated = jest.fn();
    await renderForm({ onActivated });

    await fill("01000000002", "K7P2QX9M");
    await submit();

    await waitFor(() => expect(onActivated).toHaveBeenCalledTimes(1));
    expect(onActivated).toHaveBeenCalledWith({
      activationTicket: expect.stringMatching(/^ticket-/),
      phone: "01000000002", // national form, for the "not your phone number" rule
    });
  });

  it("a code typed in lower case with a dash still works", async () => {
    const onActivated = jest.fn();
    await renderForm({ onActivated });

    await fill("01000000002", "k7p2-qx9m");
    await submit();

    await waitFor(() => expect(onActivated).toHaveBeenCalled());
  });

  it("a wrong code says so and how many attempts are left — 4, then 3 …", async () => {
    await renderForm();
    await fill("01000000002", "AAAAAAAA");
    await submit();
    expect(
      await screen.findByText(
        `${ar["activate.error.invalid"]} — ${ar["auth.attempts.few"].replace("{n}", "4")}`,
      ),
    ).toBeTruthy();

    await fill("01000000002", "BBBBBBBB");
    await submit();
    expect(
      await screen.findByText(
        `${ar["activate.error.invalid"]} — ${ar["auth.attempts.few"].replace("{n}", "3")}`,
      ),
    ).toBeTruthy();
  });

  it("uses the Arabic dual and 'none left' forms near the end", async () => {
    await renderForm();
    const wrong = async (code: string) => {
      await fill("01000000002", code);
      await submit();
    };
    for (const code of ["AAAAAAAA", "BBBBBBBB", "CCCCCCCC"]) await wrong(code);
    expect(
      await screen.findByText(`${ar["activate.error.invalid"]} — ${ar["auth.attempts.two"]}`),
    ).toBeTruthy();

    await wrong("DDDDDDDD");
    expect(
      await screen.findByText(`${ar["activate.error.invalid"]} — ${ar["auth.attempts.one"]}`),
    ).toBeTruthy();

    await wrong("EEEEEEEE");
    expect(
      await screen.findByText(`${ar["activate.error.invalid"]} — ${ar["auth.attempts.zero"]}`),
    ).toBeTruthy();
  });

  it("the sixth attempt is locked for an hour, and says so", async () => {
    const onActivated = jest.fn();
    await renderForm({ onActivated });
    for (const code of ["AAAAAAAA", "BBBBBBBB", "CCCCCCCC", "DDDDDDDD", "EEEEEEEE"]) {
      await fill("01000000002", code);
      await submit();
      await screen.findByText(new RegExp(ar["activate.error.invalid"]));
    }

    await fill("01000000002", "K7P2QX9M"); // even the right code
    await submit();

    expect(await screen.findByText(ar["activate.error.locked"])).toBeTruthy();
    expect(onActivated).not.toHaveBeenCalled();
  });

  it("an expired code says to ask the centre for a new one", async () => {
    mockControls.clockOffsetMs = 8 * 24 * 60 * 60 * 1000;
    await renderForm();
    await fill("01000000002", "K7P2QX9M");
    await submit();
    expect(await screen.findByText(ar["activate.error.expired"])).toBeTruthy();
  });

  it("editing the code clears its error", async () => {
    await renderForm();
    await fill("01000000002", "AAAAAAAA");
    await submit();
    await screen.findByText(new RegExp(ar["activate.error.invalid"]));

    await fireEvent.changeText(codeInput(), "AAAAAAA");
    await waitFor(() =>
      expect(screen.queryByText(new RegExp(ar["activate.error.invalid"]))).toBeNull(),
    );
  });

  it("an already-activated account is told to sign in instead, with a way there", async () => {
    // Activate fully through the API once, so the code is spent.
    const first = jest.fn();
    const { unmount } = await renderForm({ onActivated: first });
    await fill("01000000002", "K7P2QX9M");
    await submit();
    await waitFor(() => expect(first).toHaveBeenCalled());
    const { activationTicket } = first.mock.calls[0][0];
    await apiClient.post("/assistant/auth/set-password", {
      activationTicket,
      password: "door2026gate",
    });
    await unmount();

    const onSignIn = jest.fn();
    await renderForm({ onSignIn });
    await fill("01000000002", "K7P2QX9M");
    await submit();

    expect(await screen.findByText(ar["activate.error.alreadyActive"])).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: ar["auth.signIn.submit"] }));
    expect(onSignIn).toHaveBeenCalledTimes(1);
  });

  it("no network is explained and keeps the input", async () => {
    mockControls.forceOffline = true;
    await renderForm();
    await fill("01000000002", "K7P2QX9M");
    await submit();

    expect(await screen.findByText(ar["auth.error.network"])).toBeTruthy();
    expect(phoneInput().props.value).toBe("01000000002");
    expect(codeInput().props.value).toBe("K7P2QX9M");
  });
});
