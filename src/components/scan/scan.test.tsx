import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { computeWindow } from "@/domain/window";
import { ar } from "@/i18n/messages/ar";
import { en } from "@/i18n/messages/en";
import { resetServerClock, syncServerTime } from "@/services/serverClock";
import ScanControls from "./ScanControls";
import VerdictCard from "./VerdictCard";
import type { VerdictOutcome } from "./VerdictCard";
import Viewfinder from "./Viewfinder";
import WindowGauge from "./WindowGauge";

const T = (iso: string) => Date.parse(iso);
// Meeting 2 of ETB-2610-A: Sat 24 Oct 2026, 10:00–14:00 Cairo → window 09:00 … 14:30.
const win = computeWindow(T("2026-10-24T10:00:00+03:00"), T("2026-10-24T14:00:00+03:00"));

describe("<WindowGauge /> (SCN-HOME-02)", () => {
  it.each([
    ["08:35", "OPENS_IN", "يفتح المسح بعد 25 د 0 ث"],
    ["10:12", "OPEN", "المسح مفتوح — يغلق بعد 4 س 18 د"],
    ["14:20", "CLOSING_SOON", "المسح يغلق بعد 10 د 0 ث"],
    ["15:30", "CLOSED", "أُغلق المسح منذ 1 س 0 د"],
  ])("%s is %s: %s", async (time, _state, sentence) => {
    await render(<WindowGauge window={win} nowMs={T(`2026-10-24T${time}:00+03:00`)} />);
    const gauge = screen.getByTestId("window-gauge");
    expect(gauge.props.accessibilityLabel).toBe(sentence);
    expect(screen.getByText(sentence)).toBeTruthy();
  });

  it("the sentence is one spoken unit, a timer that is not a live region (no per-second chatter)", async () => {
    await render(<WindowGauge window={win} nowMs={T("2026-10-24T10:12:00+03:00")} />);
    const gauge = screen.getByTestId("window-gauge");
    expect(gauge.props.accessibilityRole).toBe("timer");
    expect(gauge.props.accessibilityLiveRegion).toBe("none");
  });

  it("fills the elapsed part of the line only while scanning can happen", async () => {
    const { rerender } = await render(
      <WindowGauge window={win} nowMs={T("2026-10-24T08:00:00+03:00")} />,
    );
    expect(screen.queryByTestId("window-elapsed")).toBeNull();

    await rerender(<WindowGauge window={win} nowMs={T("2026-10-24T11:45:00+03:00")} />);
    // 11:45 is exactly half way through 09:00 → 14:30
    expect(screen.getByTestId("window-elapsed").props.style).toMatchObject({ width: "50%" });
    expect(screen.getByTestId("window-now").props.style).toMatchObject({ start: "50%" });

    await rerender(<WindowGauge window={win} nowMs={T("2026-10-24T16:00:00+03:00")} />);
    expect(screen.queryByTestId("window-elapsed")).toBeNull();
    expect(screen.getByTestId("window-now").props.style).toMatchObject({ start: "100%" });
  });

  describe("ticking", () => {
    beforeEach(() => {
      jest.useFakeTimers();
      resetServerClock();
    });
    afterEach(() => {
      jest.useRealTimers();
      jest.restoreAllMocks();
      resetServerClock();
    });

    it("counts down once a second, from the server clock", async () => {
      jest.setSystemTime(T("2026-10-24T10:12:00+03:00"));
      await render(<WindowGauge window={win} />);
      expect(screen.getByText("المسح مفتوح — يغلق بعد 4 س 18 د")).toBeTruthy();

      await act(async () => {
        jest.advanceTimersByTime(60_000);
      });
      expect(screen.getByText("المسح مفتوح — يغلق بعد 4 س 17 د")).toBeTruthy();
    });

    it("SAC-02: a device clock two hours ahead changes nothing — the server's time wins", async () => {
      // The phone says 12:12 but the server (corrected via serverTime) says it is 10:12.
      jest.setSystemTime(T("2026-10-24T12:12:00+03:00"));
      syncServerTime("2026-10-24T10:12:00+03:00", Date.now());

      await render(<WindowGauge window={win} />);
      expect(screen.getByText("المسح مفتوح — يغلق بعد 4 س 18 د")).toBeTruthy();
    });

    it("moves from OPEN to CLOSING_SOON to CLOSED by itself", async () => {
      jest.setSystemTime(T("2026-10-24T14:14:50+03:00"));
      await render(<WindowGauge window={win} />);
      expect(screen.getByText(/^المسح مفتوح/)).toBeTruthy();

      await act(async () => {
        jest.advanceTimersByTime(11_000); // 14:15:01
      });
      expect(screen.getByText(/^المسح يغلق بعد/)).toBeTruthy();

      await act(async () => {
        jest.advanceTimersByTime(15 * 60_000); // 14:30:01
      });
      expect(screen.getByText(/^أُغلق المسح منذ/)).toBeTruthy();
    });

    it("stops its interval when it unmounts", async () => {
      jest.setSystemTime(T("2026-10-24T10:12:00+03:00"));
      const set = jest.spyOn(global, "setInterval");
      const clear = jest.spyOn(global, "clearInterval");
      const { unmount } = await render(<WindowGauge window={win} />);
      const ours = set.mock.results.map((r) => r.value).at(-1);

      await unmount();
      expect(clear).toHaveBeenCalledWith(ours);
    });
  });
});

describe("<VerdictCard /> (the product's most important component)", () => {
  const OUTCOMES: [VerdictOutcome, string][] = [
    ["admitted", ar["verdict.admitted"]],
    ["already", ar["verdict.already"]],
    ["refused", ar["verdict.refused"]],
    ["queued", ar["verdict.queued"]],
    ["unreachable", ar["verdict.unreachable"]],
  ];

  it.each(OUTCOMES)("%s shows its one fixed word: %s", async (outcome, word) => {
    await render(<VerdictCard outcome={outcome} />);
    expect(screen.getByTestId("verdict-word").props.children).toBe(word);
  });

  it("the five words are all different (consistency is what makes it readable without reading)", () => {
    expect(new Set(OUTCOMES.map(([, w]) => w)).size).toBe(5);
  });

  it("the fixed words match the product's vocabulary exactly", () => {
    expect(ar["verdict.admitted"]).toBe("مسموح");
    expect(ar["verdict.already"]).toBe("تم مسبقًا");
    expect(ar["verdict.refused"]).toBe("مرفوض");
    expect(ar["verdict.queued"]).toBe("في الانتظار");
    expect(en["verdict.admitted"]).toBe("Admitted");
    expect(en["verdict.already"]).toBe("Already checked in");
    expect(en["verdict.refused"]).toBe("Refused");
    expect(en["verdict.queued"]).toBe("Queued");
  });

  it.each(OUTCOMES)(
    "%s is announced assertively the moment it appears (SNFR-A11Y-02)",
    async (outcome) => {
      await render(<VerdictCard outcome={outcome} />);
      const card = screen.getByTestId("verdict-card");
      expect(card.props.accessibilityRole).toBe("alert");
      expect(card.props.accessibilityLiveRegion).toBe("assertive");
    },
  );

  it("is spoken as one sentence: the word first, then who, then why, then context", async () => {
    await render(
      <VerdictCard
        outcome="refused"
        name="عمر عادل فتحي"
        reason="هذه التذكرة ملغاة"
        detail="مدني · KM-2610-1CB8RK"
      />,
    );
    expect(screen.getByTestId("verdict-card").props.accessibilityLabel).toBe(
      "مرفوض. عمر عادل فتحي. هذه التذكرة ملغاة. مدني · KM-2610-1CB8RK",
    );
  });

  it("an admission shows the student, the context, and says it closes by itself", async () => {
    await render(
      <VerdictCard
        outcome="admitted"
        name="عمر عادل فتحي"
        detail="مدني · KM-2610-7QX4PD · اللقاء 2 من 4"
        autoDismiss
      />,
    );
    expect(screen.getByText("عمر عادل فتحي")).toBeTruthy();
    expect(screen.getByText("مدني · KM-2610-7QX4PD · اللقاء 2 من 4")).toBeTruthy();
    expect(screen.getByText(ar["verdict.autoDismiss"])).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("a refusal says why and does not close by itself — it offers a dismiss", async () => {
    const onDismiss = jest.fn();
    await render(
      <VerdictCard outcome="refused" reason="هذا الحجز غير مدفوع" onDismiss={onDismiss} />,
    );
    expect(screen.getByText("هذا الحجز غير مدفوع")).toBeTruthy();
    expect(screen.queryByText(ar["verdict.autoDismiss"])).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: ar["verdict.dismiss"] }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("the unreachable-server card says the student is NOT checked in, with Retry", async () => {
    const onRetry = jest.fn();
    await render(
      <VerdictCard
        outcome="unreachable"
        reason="لم نتمكن من الوصول للسيرفر — لم يُسجَّل حضور الطالب بعد"
        action={{ label: ar["common.retry"], onPress: onRetry }}
      />,
    );
    expect(screen.getByTestId("verdict-word").props.children).toBe(ar["verdict.unreachable"]);
    await fireEvent.press(screen.getByRole("button", { name: ar["common.retry"] }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("a wrong-door refusal can offer the next step", async () => {
    const onPress = jest.fn();
    await render(
      <VerdictCard
        outcome="refused"
        reason="باب خطأ — هذه التذكرة لـ SAFE، السبت 24 أكتوبر 11:00 ص"
        action={{ label: "قائمة الطلاب", onPress }}
      />,
    );
    await fireEvent.press(screen.getByRole("button", { name: "قائمة الطلاب" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("never shows an email or an amount — it has no field for either (SNFR-PRIV-01)", async () => {
    // The props are the contract: a name, a reason, a detail line. Nothing monetary or contact-like.
    await render(<VerdictCard outcome="admitted" name="سارة" />);
    expect(screen.queryByText(/@/)).toBeNull();
    expect(screen.queryByText(/ج\.م|EGP|\$/)).toBeNull();
  });

  it("with no name, reason or detail it is just the word and the shape", async () => {
    await render(<VerdictCard outcome="queued" />);
    expect(screen.getByTestId("verdict-word")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("fits a long name and a long course on one card without a layout error", async () => {
    await render(
      <VerdictCard
        outcome="admitted"
        name="محمد عبد الرحمن إبراهيم عبد العزيز السيد الشاذلي"
        detail="التصميم الإنشائي المتقدم باستخدام ETABS وSAFE · KM-2610-7QX4PD · اللقاء 2 من 4"
        autoDismiss
      />,
    );
    expect(screen.getByText("محمد عبد الرحمن إبراهيم عبد العزيز السيد الشاذلي")).toBeTruthy();
  });
});

describe("<Viewfinder />", () => {
  it("draws four corner marks and one instruction, and never intercepts touches", async () => {
    await render(<Viewfinder instruction={ar["viewfinder.instruction"]} />);
    expect(screen.getAllByTestId("viewfinder-corner")).toHaveLength(4);
    expect(screen.getByTestId("viewfinder-instruction").props.children).toBe(
      ar["viewfinder.instruction"],
    );
    expect(screen.getByTestId("viewfinder").props.pointerEvents).toBe("none");
  });

  it.each(["idle", "reading", "blocked"] as const)("renders in the %s state", async (state) => {
    await render(<Viewfinder state={state} instruction="x" />);
    expect(screen.getAllByTestId("viewfinder-corner")).toHaveLength(4);
  });

  it("shows extra content under the instruction (the 4-second hint)", async () => {
    await render(
      <Viewfinder instruction="x">
        <Text>لا يقرأ؟ ابحث عن الطالب في القائمة</Text>
      </Viewfinder>,
    );
    expect(screen.getByText("لا يقرأ؟ ابحث عن الطالب في القائمة")).toBeTruthy();
  });
});

describe("<ScanControls />", () => {
  it("close is labelled and works", async () => {
    const onClose = jest.fn();
    await render(<ScanControls onClose={onClose} />);
    await fireEvent.press(screen.getByRole("button", { name: ar["scan.close"] }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("shows this meeting's counter, left-to-right", async () => {
    await render(<ScanControls onClose={jest.fn()} counter={{ arrived: 8, expected: 13 }} />);
    const counter = screen.getByTestId("scan-counter");
    expect(counter.props.accessibilityLabel).toBe("8 / 13");
    expect(counter.props.style).toMatchObject({ writingDirection: "ltr" });
  });

  it("the torch is hidden when the device has none (no disabled-and-confusing control)", async () => {
    await render(<ScanControls onClose={jest.fn()} />);
    expect(screen.queryByRole("button", { name: ar["scan.torchOn"] })).toBeNull();
    expect(screen.queryByRole("button", { name: ar["scan.torchOff"] })).toBeNull();
  });

  it("the torch toggles and says what pressing it will do", async () => {
    const onToggle = jest.fn();
    const { rerender } = await render(
      <ScanControls onClose={jest.fn()} torch={{ on: false, onToggle }} />,
    );
    await fireEvent.press(screen.getByRole("button", { name: ar["scan.torchOn"] }));
    expect(onToggle).toHaveBeenCalledTimes(1);

    await rerender(<ScanControls onClose={jest.fn()} torch={{ on: true, onToggle }} />);
    const off = screen.getByRole("button", { name: ar["scan.torchOff"] });
    expect(off.props.accessibilityState).toMatchObject({ selected: true });
  });
});
