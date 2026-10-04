import type { ReactNode } from "react";
import { Text, View } from "react-native";

export type NoticeTone = "info" | "warning" | "danger";

interface Props {
  tone: NoticeTone;
  message: string;
  /** An action under the message, e.g. a "Call the centre" button. */
  children?: ReactNode;
  testID?: string;
}

const box: Record<NoticeTone, string> = {
  info: "bg-info-bg",
  warning: "bg-warning-bg",
  danger: "bg-danger-bg",
};
const marker: Record<NoticeTone, string> = {
  info: "bg-info",
  warning: "bg-warning",
  danger: "bg-danger",
};
const text: Record<NoticeTone, string> = {
  info: "text-info",
  warning: "text-warning",
  danger: "text-danger",
};

/**
 * A message that stays on screen until the situation changes (a rejected sign-in, "your
 * session expired"). Tinted background + square marker + words — never colour alone.
 */
export default function InlineNotice({ tone, message, children, testID }: Props) {
  return (
    <View
      testID={testID}
      accessible={!children}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      className={`gap-3 rounded-sm p-3 ${box[tone]}`}
    >
      <View className="flex-row items-start gap-2">
        <View className={`mt-1.5 h-1.5 w-1.5 ${marker[tone]}`} />
        <Text className={`flex-1 font-sans-medium text-body ${text[tone]}`}>{message}</Text>
      </View>
      {children}
    </View>
  );
}
