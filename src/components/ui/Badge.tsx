import { Text, View } from "react-native";
import type { StatusTone } from "@/theme/tokens";

interface Props {
  tone: StatusTone;
  label: string;
  /** On the dark scan surface the tinted-dark variants are used. */
  onDark?: boolean;
}

type ToneClasses = { box: string; marker: string; text: string };

// Full class strings so Tailwind's scanner sees every one of them.
const paper: Record<StatusTone, ToneClasses> = {
  success: { box: "bg-success-bg", marker: "bg-success", text: "text-success" },
  warning: { box: "bg-warning-bg", marker: "bg-warning", text: "text-warning" },
  danger: { box: "bg-danger-bg", marker: "bg-danger", text: "text-danger" },
  neutral: { box: "bg-neutral-bg", marker: "bg-neutral", text: "text-neutral" },
  info: { box: "bg-info-bg", marker: "bg-info", text: "text-info" },
};
const dark: Record<StatusTone, ToneClasses> = {
  success: {
    box: "bg-success-bg-dark",
    marker: "bg-success-text-dark",
    text: "text-success-text-dark",
  },
  warning: {
    box: "bg-warning-bg-dark",
    marker: "bg-warning-text-dark",
    text: "text-warning-text-dark",
  },
  danger: {
    box: "bg-danger-bg-dark",
    marker: "bg-danger-text-dark",
    text: "text-danger-text-dark",
  },
  neutral: {
    box: "bg-neutral-bg-dark",
    marker: "bg-neutral-text-dark",
    text: "text-neutral-text-dark",
  },
  info: { box: "bg-info-bg-dark", marker: "bg-info-text-dark", text: "text-info-text-dark" },
};

/**
 * A status, never colour alone: 6 px square marker + the word (DESIGN_SYSTEM §3.3, MP2).
 * 2 px radius — a drawing-sheet stamp, not a pill.
 */
export default function Badge({ tone, label, onDark = false }: Props) {
  const c = (onDark ? dark : paper)[tone];
  return (
    <View
      accessible
      accessibilityLabel={label}
      className={`flex-row items-center gap-1.5 self-start rounded-xs px-2 py-1 ${c.box}`}
    >
      <View className={`h-1.5 w-1.5 ${c.marker}`} />
      <Text className={`font-sans-medium text-label ${c.text}`}>{label}</Text>
    </View>
  );
}
