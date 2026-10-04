import { fireEvent, render, screen } from "@testing-library/react-native";
import { ar } from "@/i18n/messages/ar";
import Field from "./Field";
import Input from "./Input";

describe("<Field /> + <Input />", () => {
  it("names the input from the field label (TalkBack reads the label, not a placeholder)", async () => {
    await render(
      <Field label="رقم الهاتف">
        <Input value="" onChangeText={jest.fn()} />
      </Field>,
    );
    expect(screen.getByLabelText("رقم الهاتف")).toBeTruthy();
  });

  it("shows the error as a polite alert and exposes it as the input's hint", async () => {
    await render(
      <Field label="رقم الهاتف" error="أدخل رقم الهاتف">
        <Input value="" onChangeText={jest.fn()} />
      </Field>,
    );
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.getByText("أدخل رقم الهاتف")).toBeTruthy();
    expect(screen.getByLabelText("رقم الهاتف").props.accessibilityHint).toBe("أدخل رقم الهاتف");
  });

  it("shows the hint when there is no error, and the error replaces it", async () => {
    const { rerender } = await render(
      <Field label="الهاتف" hint="رقم موبايل مصري">
        <Input value="" onChangeText={jest.fn()} />
      </Field>,
    );
    expect(screen.getByText("رقم موبايل مصري")).toBeTruthy();

    await rerender(
      <Field label="الهاتف" hint="رقم موبايل مصري" error="غير صحيح">
        <Input value="" onChangeText={jest.fn()} />
      </Field>,
    );
    expect(screen.queryByText("رقم موبايل مصري")).toBeNull();
    expect(screen.getByText("غير صحيح")).toBeTruthy();
  });

  it("marks a required field", async () => {
    await render(
      <Field label="الهاتف" required>
        <Input value="" onChangeText={jest.fn()} />
      </Field>,
    );
    expect(screen.getByText("الهاتف *")).toBeTruthy();
  });

  it("reports typing", async () => {
    const onChangeText = jest.fn();
    await render(
      <Field label="الهاتف">
        <Input value="" onChangeText={onChangeText} />
      </Field>,
    );
    await fireEvent.changeText(screen.getByLabelText("الهاتف"), "0101");
    expect(onChangeText).toHaveBeenCalledWith("0101");
  });

  it("renders the prefix cell", async () => {
    await render(
      <Field label="الهاتف">
        <Input value="" onChangeText={jest.fn()} prefix="+20" ltr />
      </Field>,
    );
    expect(screen.getByText("+20")).toBeTruthy();
  });

  describe("password", () => {
    it("is hidden by default and the toggle reveals and re-hides it", async () => {
      await render(
        <Field label="كلمة المرور">
          <Input value="secret1x" onChangeText={jest.fn()} password />
        </Field>,
      );

      expect(screen.getByLabelText("كلمة المرور").props.secureTextEntry).toBe(true);

      await fireEvent.press(screen.getByRole("button", { name: ar["auth.password.show"] }));
      expect(screen.getByLabelText("كلمة المرور").props.secureTextEntry).toBe(false);

      await fireEvent.press(screen.getByRole("button", { name: ar["auth.password.hide"] }));
      expect(screen.getByLabelText("كلمة المرور").props.secureTextEntry).toBe(true);
    });

    it("the toggle is not present on a plain field", async () => {
      await render(
        <Field label="الهاتف">
          <Input value="" onChangeText={jest.fn()} />
        </Field>,
      );
      expect(screen.queryByRole("button")).toBeNull();
    });
  });

  it("disabled input is not editable", async () => {
    await render(
      <Field label="الاسم">
        <Input value="سارة" onChangeText={jest.fn()} disabled />
      </Field>,
    );
    expect(screen.getByLabelText("الاسم").props.editable).toBe(false);
  });
});
