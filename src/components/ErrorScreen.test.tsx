import { fireEvent, render, screen } from "@testing-library/react-native";
import { ar } from "@/i18n/messages/ar";
import ErrorScreen from "./ErrorScreen";

describe("<ErrorScreen /> (SCN-GEN-10)", () => {
  it("says what happened and offers both ways out", async () => {
    await render(<ErrorScreen onRetry={jest.fn()} onSignOut={jest.fn()} />);

    expect(screen.getByRole("header", { name: ar["error.title"] })).toBeTruthy();
    expect(screen.getByText(ar["error.body"])).toBeTruthy();
    expect(screen.getByRole("button", { name: ar["error.retry"] })).toBeTruthy();
    expect(screen.getByRole("button", { name: ar["error.signOut"] })).toBeTruthy();
  });

  it("Try again calls onRetry only", async () => {
    const onRetry = jest.fn();
    const onSignOut = jest.fn();
    await render(<ErrorScreen onRetry={onRetry} onSignOut={onSignOut} />);

    await fireEvent.press(screen.getByRole("button", { name: ar["error.retry"] }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onSignOut).not.toHaveBeenCalled();
  });

  it("Sign out calls onSignOut only", async () => {
    const onRetry = jest.fn();
    const onSignOut = jest.fn();
    await render(<ErrorScreen onRetry={onRetry} onSignOut={onSignOut} />);

    await fireEvent.press(screen.getByRole("button", { name: ar["error.signOut"] }));
    expect(onSignOut).toHaveBeenCalledTimes(1);
    expect(onRetry).not.toHaveBeenCalled();
  });
});
