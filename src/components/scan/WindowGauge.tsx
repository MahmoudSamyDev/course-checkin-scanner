import { Text, View } from "react-native";
import { getWindowState, windowProgress } from "@/domain/window";
import type { ScanWindow, WindowState } from "@/domain/window";
import { useServerNow } from "@/hooks/useServerNow";
import { t } from "@/i18n";
import { formatCountdown } from "@/i18n/format";

interface Props {
  window: ScanWindow;
  /** Freeze "now" (tests, the component gallery). Normally omitted: the gauge ticks itself. */
  nowMs?: number;
}

const MARKER: Record<WindowState, string> = {
  OPENS_IN: "bg-info",
  OPEN: "bg-success",
  CLOSING_SOON: "bg-warning",
  CLOSED: "bg-neutral",
};

/**
 * The window gauge (DESIGN_SYSTEM §1, SCN-HOME-02): a sentence in words and a dimension-chain
 * line — `├────◆─────┤` — from "opens" to "closes" with a marker for *now*.
 *
 * Ticks once per second from the **server-corrected** clock, in this component only; the
 * decision whether a scan is accepted is the server's, never this display's (SBR-03).
 * Read to a screen reader as one sentence — it does not announce every second.
 */
export default function WindowGauge({ window, nowMs }: Props) {
  const ticking = useServerNow(1000);
  const now = nowMs ?? ticking;
  const state = getWindowState(now, window);
  const progress = windowProgress(now, window);

  const sentence = {
    OPENS_IN: () => t("window.opensIn", { duration: formatCountdown(window.opensAt - now) }),
    OPEN: () => t("window.open", { duration: formatCountdown(window.closesAt - now) }),
    CLOSING_SOON: () =>
      t("window.closingSoon", { duration: formatCountdown(window.closesAt - now) }),
    CLOSED: () => t("window.closed", { duration: formatCountdown(now - window.closesAt) }),
  }[state]();

  const active = state === "OPEN" || state === "CLOSING_SOON";

  return (
    <View
      testID="window-gauge"
      accessible
      accessibilityRole="timer"
      accessibilityLiveRegion="none"
      accessibilityLabel={sentence}
      className="gap-3"
    >
      <View className="flex-row items-center gap-2">
        <View testID="window-marker" className={`h-2 w-2 ${MARKER[state]}`} />
        <Text
          className="flex-1 font-sans-semibold text-subheading text-ink"
          style={{ fontVariant: ["tabular-nums"] }}
        >
          {sentence}
        </Text>
      </View>

      <View className="h-5 justify-center">
        <View className="h-0.5 bg-line-strong" />
        {active ? (
          <View
            testID="window-elapsed"
            className="absolute h-1 bg-cyan"
            style={{ start: 0, width: `${progress * 100}%` }}
          />
        ) : null}
        <View className="absolute start-0 h-3.5 w-0.5 bg-ink" />
        <View className="absolute end-0 h-3.5 w-0.5 bg-ink" />
        <View
          testID="window-now"
          className={`absolute h-3 w-3 rotate-45 border-2 ${
            active ? "border-cyan-deep bg-cyan-deep" : "border-graphite bg-sheet"
          }`}
          style={{ start: `${progress * 100}%`, marginStart: -6 }}
        />
      </View>
    </View>
  );
}
