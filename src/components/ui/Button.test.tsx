import { fireEvent, render, screen } from "@testing-library/react-native";
import Button from "./Button";

describe("<Button />", () => {
  it("is a button named by its label and fires onPress", async () => {
    const onPress = jest.fn();
    await render(<Button label="تسجيل الدخول" onPress={onPress} />);

    await fireEvent.press(screen.getByRole("button", { name: "تسجيل الدخول" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("loading keeps the label, reports busy, and ignores presses (no double submit)", async () => {
    const onPress = jest.fn();
    await render(<Button label="متابعة" onPress={onPress} loading />);

    const button = screen.getByRole("button", { name: "متابعة" });
    expect(screen.getByText("متابعة")).toBeTruthy(); // label is kept
    expect(button.props.accessibilityState).toMatchObject({ busy: true, disabled: true });

    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it("disabled ignores presses and reports disabled", async () => {
    const onPress = jest.fn();
    await render(<Button label="حفظ" onPress={onPress} disabled />);

    const button = screen.getByRole("button", { name: "حفظ" });
    expect(button.props.accessibilityState).toMatchObject({ disabled: true, busy: false });
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it("passes the accessibility hint through", async () => {
    await render(<Button label="حفظ" onPress={jest.fn()} accessibilityHint="يحفظ التغييرات" />);
    expect(screen.getByRole("button", { name: "حفظ" }).props.accessibilityHint).toBe(
      "يحفظ التغييرات",
    );
  });
});
