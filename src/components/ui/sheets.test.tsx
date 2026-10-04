import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { Text } from "react-native";
import { ar } from "@/i18n/messages/ar";
import BottomSheet, { shouldDismissOnSwipe } from "./BottomSheet";
import ConfirmSheet from "./ConfirmSheet";
import { ToastProvider, TOAST_MS, useToast } from "./Toast";

describe("shouldDismissOnSwipe", () => {
  it.each([
    [150, 0, true], // dragged far enough
    [101, 0, true],
    [100, 0, false], // exactly the threshold is not enough
    [40, 0.3, false], // short and slow
    [40, 1.2, true], // short but a fast flick
    [10, 3, false], // a twitch is not a dismissal
    [-200, 2, false], // upwards never dismisses
  ])("dy=%i vy=%d → %s", (dy, vy, expected) => {
    expect(shouldDismissOnSwipe(dy, vy)).toBe(expected);
  });
});

describe("<BottomSheet />", () => {
  it("renders nothing while closed", async () => {
    await render(
      <BottomSheet visible={false} onClose={jest.fn()} title="أي باب؟">
        <Text>محتوى</Text>
      </BottomSheet>,
    );
    expect(screen.queryByText("محتوى")).toBeNull();
  });

  it("shows its title as a heading and its content when open", async () => {
    await render(
      <BottomSheet visible onClose={jest.fn()} title="أي باب؟">
        <Text>محتوى</Text>
      </BottomSheet>,
    );
    expect(screen.getByRole("header", { name: "أي باب؟" })).toBeTruthy();
    expect(screen.getByText("محتوى")).toBeTruthy();
  });

  it("tapping the backdrop closes it", async () => {
    const onClose = jest.fn();
    await render(
      <BottomSheet visible onClose={onClose}>
        <Text>x</Text>
      </BottomSheet>,
    );
    // Animated opacity stays 0 under Jest (no native driver), so query past the visibility filter.
    await fireEvent.press(screen.getByTestId("sheet-backdrop", { includeHiddenElements: true }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("the system back button closes it (Android)", async () => {
    const onClose = jest.fn();
    await render(
      <BottomSheet visible onClose={onClose} testID="sheet">
        <Text>x</Text>
      </BottomSheet>,
    );
    await fireEvent(screen.getByTestId("sheet"), "requestClose");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("goes away after it is closed", async () => {
    const { rerender } = await render(
      <BottomSheet visible onClose={jest.fn()}>
        <Text>محتوى</Text>
      </BottomSheet>,
    );
    expect(screen.getByText("محتوى")).toBeTruthy();

    await rerender(
      <BottomSheet visible={false} onClose={jest.fn()}>
        <Text>محتوى</Text>
      </BottomSheet>,
    );
    await waitFor(() => expect(screen.queryByText("محتوى")).toBeNull());
  });

  it("opens again after being closed", async () => {
    const sheet = (visible: boolean) => (
      <BottomSheet visible={visible} onClose={jest.fn()}>
        <Text>محتوى</Text>
      </BottomSheet>
    );
    const { rerender } = await render(sheet(true));
    await rerender(sheet(false));
    await waitFor(() => expect(screen.queryByText("محتوى")).toBeNull());
    await rerender(sheet(true));
    expect(screen.getByText("محتوى")).toBeTruthy();
  });
});

describe("<ConfirmSheet />", () => {
  const baseProps = {
    visible: true,
    title: "تسجيل الخروج من كل الأجهزة؟",
    message: "ستحتاج إلى تسجيل الدخول مرة أخرى على كل هاتف.",
    confirmLabel: "تسجيل الخروج",
    onConfirm: jest.fn(),
    onCancel: jest.fn(),
  };

  beforeEach(() => jest.clearAllMocks());

  it("names the object and the consequence, with buttons that name the result", async () => {
    await render(<ConfirmSheet {...baseProps} />);
    expect(screen.getByRole("header", { name: baseProps.title })).toBeTruthy();
    expect(screen.getByText(baseProps.message)).toBeTruthy();
    expect(screen.getByRole("button", { name: "تسجيل الخروج" })).toBeTruthy();
    expect(screen.getByRole("button", { name: ar["common.cancel"] })).toBeTruthy();
  });

  it("confirm confirms; cancel cancels; they never cross", async () => {
    await render(<ConfirmSheet {...baseProps} />);

    await fireEvent.press(screen.getByRole("button", { name: "تسجيل الخروج" }));
    expect(baseProps.onConfirm).toHaveBeenCalledTimes(1);
    expect(baseProps.onCancel).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole("button", { name: ar["common.cancel"] }));
    expect(baseProps.onCancel).toHaveBeenCalledTimes(1);
  });

  it("the backdrop cancels", async () => {
    await render(<ConfirmSheet {...baseProps} />);
    // Animated opacity stays 0 under Jest (no native driver), so query past the visibility filter.
    await fireEvent.press(screen.getByTestId("sheet-backdrop", { includeHiddenElements: true }));
    expect(baseProps.onCancel).toHaveBeenCalledTimes(1);
    expect(baseProps.onConfirm).not.toHaveBeenCalled();
  });

  it("while loading, the confirm keeps its label and cannot be pressed twice, and cancel is off", async () => {
    await render(<ConfirmSheet {...baseProps} loading />);
    const confirm = screen.getByRole("button", { name: "تسجيل الخروج" });
    expect(confirm.props.accessibilityState).toMatchObject({ busy: true, disabled: true });

    await fireEvent.press(confirm);
    expect(baseProps.onConfirm).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: ar["common.cancel"] }).props.accessibilityState,
    ).toMatchObject({ disabled: true });
  });

  it("accepts a custom cancel label", async () => {
    await render(<ConfirmSheet {...baseProps} cancelLabel="ابقَ مسجّلًا" destructive />);
    expect(screen.getByRole("button", { name: "ابقَ مسجّلًا" })).toBeTruthy();
  });

  it("is not shown when not visible", async () => {
    await render(<ConfirmSheet {...baseProps} visible={false} />);
    expect(screen.queryByText(baseProps.message)).toBeNull();
  });
});

describe("<ToastProvider /> / useToast", () => {
  function Probe({ onReady }: { onReady: (api: ReturnType<typeof useToast>) => void }) {
    onReady(useToast());
    return null;
  }

  async function setup() {
    let api!: ReturnType<typeof useToast>;
    await render(
      <ToastProvider>
        <Probe onReady={(a) => (api = a)} />
      </ToastProvider>,
    );
    return () => api;
  }

  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("throws a clear error outside the provider", async () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => undefined);
    await expect(render(<Probe onReady={() => undefined} />)).rejects.toThrow(/ToastProvider/);
    spy.mockRestore();
  });

  it("shows a message as a polite alert", async () => {
    const api = await setup();
    await act(async () => api().show({ tone: "success", message: "تم تسجيل الحضور" }));

    const toast = screen.getByTestId("toast");
    expect(toast.props.accessibilityLiveRegion).toBe("polite");
    expect(toast.props.accessibilityRole).toBe("alert");
    expect(screen.getByText("تم تسجيل الحضور")).toBeTruthy();
  });

  it("disappears by itself after 4 seconds", async () => {
    const api = await setup();
    await act(async () => api().show({ tone: "info", message: "تم حفظ التغييرات" }));
    expect(TOAST_MS).toBe(4000);

    await act(async () => {
      jest.advanceTimersByTime(TOAST_MS - 100);
    });
    expect(screen.getByText("تم حفظ التغييرات")).toBeTruthy();

    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    await waitFor(() => expect(screen.queryByText("تم حفظ التغييرات")).toBeNull());
  });

  it("a newer toast replaces an older one", async () => {
    const api = await setup();
    await act(async () => api().show({ tone: "info", message: "الأول" }));
    await act(async () => api().show({ tone: "error", message: "الثاني" }));

    expect(screen.queryByText("الأول")).toBeNull();
    expect(screen.getByText("الثاني")).toBeTruthy();
  });

  it("can be dismissed explicitly", async () => {
    const api = await setup();
    await act(async () => api().show({ tone: "info", message: "x" }));
    await act(async () => {
      api().dismiss();
      jest.advanceTimersByTime(500);
    });
    await waitFor(() => expect(screen.queryByText("x")).toBeNull());
  });
});
