import { Ionicons } from "@expo/vector-icons";
import { Pressable } from "react-native";
import { colors, scanColors } from "@/theme/tokens";
import type { IconName } from "./icons";

interface Props {
  icon: IconName;
  /** Required: an icon-only control with no name is unusable with TalkBack (SNFR-A11Y-01). */
  accessibilityLabel: string;
  onPress: () => void;
  tone?: "ghost" | "on-dark";
  disabled?: boolean;
  /** For toggles (torch, show password). */
  selected?: boolean;
  testID?: string;
}

/** 48 × 48 touch target around a 24 px icon. */
export default function IconButton({
  icon,
  accessibilityLabel,
  onPress,
  tone = "ghost",
  disabled = false,
  selected,
  testID,
}: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      hitSlop={4}
      className={`w-control h-control items-center justify-center rounded-sm ${
        tone === "on-dark" ? "active:bg-scan-chrome" : "active:bg-cyan-wash"
      } ${disabled ? "opacity-50" : ""}`}
    >
      <Ionicons name={icon} size={24} color={tone === "on-dark" ? scanColors.text : colors.ink} />
    </Pressable>
  );
}
