import { render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import InlineNotice from "./InlineNotice";

describe("<InlineNotice />", () => {
  it("states the message as a polite alert", async () => {
    await render(<InlineNotice tone="warning" message="انتهت الجلسة — سجّل الدخول مرة أخرى" />);
    const alert = screen.getByRole("alert");
    expect(alert.props.accessibilityLiveRegion).toBe("polite");
    expect(screen.getByText("انتهت الجلسة — سجّل الدخول مرة أخرى")).toBeTruthy();
  });

  it("renders an action beneath the message", async () => {
    await render(
      <InlineNotice tone="danger" message="تم إيقاف وصولك">
        <Text>اتصال بالمركز</Text>
      </InlineNotice>,
    );
    expect(screen.getByText("اتصال بالمركز")).toBeTruthy();
  });
});
