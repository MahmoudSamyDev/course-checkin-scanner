import type { ReactNode } from "react";
import { View } from "react-native";

interface Props {
  children: ReactNode;
  /** `framed` = the title-block frame (1.5 px `line-strong`); `plain` = a 1 px `line` card. */
  variant?: "plain" | "framed";
  testID?: string;
}

/** No shadow on a resting surface (DESIGN_SYSTEM §3.3) — structure comes from the rule. */
export default function Card({ children, variant = "plain", testID }: Props) {
  return (
    <View
      testID={testID}
      className={`rounded-md bg-sheet ${
        variant === "framed" ? "border-[1.5px] border-line-strong" : "border border-line"
      }`}
    >
      {children}
    </View>
  );
}
