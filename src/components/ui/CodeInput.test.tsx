import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import Field from "./Field";
import CodeInput from "./CodeInput";

function Harness({ initial = "", onChange }: { initial?: string; onChange?: (v: string) => void }) {
  const [value, setValue] = useState(initial);
  return (
    <Field label="رمز التنشيط">
      <CodeInput
        value={value}
        onChange={(v) => {
          setValue(v);
          onChange?.(v);
        }}
      />
    </Field>
  );
}

describe("<CodeInput />", () => {
  it("is one text field named by its label — not eight", async () => {
    await render(<Harness />);
    expect(screen.getAllByLabelText("رمز التنشيط")).toHaveLength(1);
  });

  it("shows each typed character in its own cell, in order", async () => {
    await render(<Harness initial="K7P2" />);
    for (const ch of ["K", "7", "P", "2"])
      expect(screen.getByText(ch, { includeHiddenElements: true })).toBeTruthy();
  });

  it("cleans typed input: case, O→0, I/L→1, separators", async () => {
    const onChange = jest.fn();
    await render(<Harness onChange={onChange} />);

    await fireEvent.changeText(screen.getByLabelText("رمز التنشيط"), "k7p2-qxom");
    expect(onChange).toHaveBeenLastCalledWith("K7P2QX0M");
  });

  it("a paste longer than eight characters is cut to eight", async () => {
    const onChange = jest.fn();
    await render(<Harness onChange={onChange} />);

    await fireEvent.changeText(screen.getByLabelText("رمز التنشيط"), "K7P2QX9M-EXTRA");
    expect(onChange).toHaveBeenLastCalledWith("K7P2QX9M");
  });

  it("drops characters that are not in the alphabet", async () => {
    const onChange = jest.fn();
    await render(<Harness onChange={onChange} />);

    await fireEvent.changeText(screen.getByLabelText("رمز التنشيط"), "U!@#");
    expect(onChange).toHaveBeenLastCalledWith("");
  });

  it("hides the cells from the screen reader (the input speaks for them)", async () => {
    await render(<Harness initial="K7" />);
    expect(screen.getByLabelText("رمز التنشيط")).toBeTruthy();
    // The cell digits are not exposed as separate accessible elements.
    expect(screen.queryByRole("text", { name: "K" })).toBeNull();
  });

  it("is not editable when disabled", async () => {
    await render(
      <Field label="رمز التنشيط">
        <CodeInput value="" onChange={jest.fn()} disabled />
      </Field>,
    );
    expect(screen.getByLabelText("رمز التنشيط").props.editable).toBe(false);
  });
});
