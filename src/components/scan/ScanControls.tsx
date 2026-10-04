import { Text, View } from "react-native";
import IconButton from "@/components/ui/IconButton";
import { t } from "@/i18n";

interface Props {
  onClose: () => void;
  /** "8 / 13" — this meeting's tally, not a personal score. Omit to hide it. */
  counter?: { arrived: number; expected: number };
  /** Omit when the device has no torch: the control is hidden, never disabled-and-confusing. */
  torch?: { on: boolean; onToggle: () => void };
}

/**
 * The control bar of the scan screen, on `scan-chrome`. The caller places it inside the safe
 * area — the camera draws under the status bar, its controls do not (SCN-GEN-04). 48 px targets.
 */
export default function ScanControls({ onClose, counter, torch }: Props) {
  return (
    <View
      testID="scan-controls"
      className="flex-row items-center justify-between rounded-md bg-scan-chrome px-1"
    >
      <IconButton
        tone="on-dark"
        icon="close"
        accessibilityLabel={t("scan.close")}
        onPress={onClose}
      />

      {counter ? (
        <Text
          testID="scan-counter"
          accessibilityLabel={`${counter.arrived} / ${counter.expected}`}
          className="font-title text-heading text-scan-text"
          style={{ fontVariant: ["tabular-nums"], writingDirection: "ltr" }}
        >
          {counter.arrived}/{counter.expected}
        </Text>
      ) : (
        <View />
      )}

      {torch ? (
        <IconButton
          tone="on-dark"
          icon={torch.on ? "flash" : "flash-off"}
          accessibilityLabel={torch.on ? t("scan.torchOff") : t("scan.torchOn")}
          selected={torch.on}
          onPress={torch.onToggle}
        />
      ) : (
        <View className="w-control h-control" />
      )}
    </View>
  );
}
