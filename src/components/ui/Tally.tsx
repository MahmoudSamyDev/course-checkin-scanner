import { Text, View } from "react-native";
import { t } from "@/i18n";

interface Props {
  arrived: number;
  expected: number;
}

/**
 * "8 of 13 arrived · 5 not yet" — the literal numbers, in words, with a thin bar. Deliberately
 * not a ring or a percentage: the assistant needs to know there are five people still to come
 * (DESIGN_SYSTEM §2). Numbers are tabular so the line does not jitter as they change.
 */
export default function Tally({ arrived, expected }: Props) {
  const safeExpected = Math.max(0, expected);
  const safeArrived = Math.min(Math.max(0, arrived), safeExpected);
  const complete = safeExpected > 0 && safeArrived === safeExpected;
  const sentence = complete
    ? t("tally.all", { total: safeExpected })
    : t("tally.progress", {
        n: safeArrived,
        total: safeExpected,
        remaining: safeExpected - safeArrived,
      });
  const ratio = safeExpected === 0 ? 0 : safeArrived / safeExpected;

  return (
    <View
      testID="tally"
      accessible
      accessibilityLabel={sentence}
      accessibilityValue={{ min: 0, max: safeExpected, now: safeArrived }}
      className="gap-2"
    >
      <Text
        className="font-title text-tally text-ink"
        style={{ fontVariant: ["tabular-nums"] }}
        accessibilityElementsHidden
        importantForAccessibility="no"
      >
        {sentence}
      </Text>
      <View className="h-1.5 w-full overflow-hidden rounded-xs bg-line">
        <View
          testID="tally-fill"
          className={`h-full ${complete ? "bg-success" : "bg-cyan"}`}
          style={{ width: `${Math.round(ratio * 100)}%` }}
        />
      </View>
    </View>
  );
}
