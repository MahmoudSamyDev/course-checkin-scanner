import type { Ionicons } from "@expo/vector-icons";
import { I18nManager } from "react-native";
import type { ComponentProps } from "react";

export type IconName = ComponentProps<typeof Ionicons>["name"];

/**
 * React Native does not mirror glyphs in RTL, so a "back" arrow must be chosen by direction:
 * in Arabic the way back points right (`chevron-forward`). Decorative icons (check, wifi…) are
 * symmetric and need no treatment.
 */
export function backIcon(): IconName {
  return I18nManager.isRTL ? "chevron-forward" : "chevron-back";
}

/** The "go deeper" chevron of a list row. */
export function nextIcon(): IconName {
  return I18nManager.isRTL ? "chevron-back" : "chevron-forward";
}
