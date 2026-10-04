import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { colors } from "@/theme/tokens";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "lg" | "md";

interface Props {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows a spinner **and keeps the label** (DESIGN_SYSTEM §6); presses are ignored meanwhile. */
  loading?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
  testID?: string;
}

// Full class strings, so Tailwind's scanner sees every one of them.
const container: Record<ButtonVariant, string> = {
  primary: "bg-safety active:bg-safety-press",
  secondary: "bg-sheet border-[1.5px] border-ink active:bg-paper",
  ghost: "bg-transparent active:bg-cyan-wash",
  danger: "bg-sheet border-[1.5px] border-danger active:bg-danger-bg",
};
const text: Record<ButtonVariant, string> = {
  primary: "text-ink font-sans-bold",
  secondary: "text-ink font-sans-semibold",
  ghost: "text-cyan font-sans-semibold",
  danger: "text-danger font-sans-semibold",
};
const height: Record<ButtonSize, string> = { lg: "h-primary", md: "h-control" };
const spinner: Record<ButtonVariant, string> = {
  primary: colors.ink,
  secondary: colors.ink,
  ghost: colors.cyan,
  danger: colors.ink,
};

/**
 * One primary action per screen (safety yellow, ink text). Labels name the result:
 * "Start scanning", "Save changes" — never "OK".
 */
export default function Button({
  label,
  onPress,
  variant = "primary",
  size = "lg",
  loading = false,
  disabled = false,
  accessibilityHint,
  testID,
}: Props) {
  const inert = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inert, busy: loading }}
      disabled={inert}
      onPress={onPress}
      testID={testID}
      className={`${height[size]} w-full flex-row items-center justify-center gap-2 rounded-sm px-4 ${container[variant]} ${disabled ? "opacity-50" : ""}`}
    >
      {loading ? (
        <View importantForAccessibility="no-hide-descendants">
          <ActivityIndicator size="small" color={spinner[variant]} />
        </View>
      ) : null}
      <Text className={`text-subheading ${text[variant]}`}>{label}</Text>
    </Pressable>
  );
}
