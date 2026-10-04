import { I18nManager } from "react-native";
import { ar } from "./messages/ar";
import type { MessageKey } from "./messages/ar";
import { en } from "./messages/en";

/**
 * Minimal message layer for S1. The provider (locale persistence, plural forms, language
 * switch with reload) arrives in S2 and replaces `getLocale`; `t` keeps its signature.
 */
export type Locale = "ar" | "en";

export const DEFAULT_LOCALE: Locale = "ar";

const catalogs: Record<Locale, Record<MessageKey, string>> = { ar, en };

export function getLocale(): Locale {
  return DEFAULT_LOCALE;
}

export function t(key: MessageKey, locale: Locale = getLocale()): string {
  return catalogs[locale][key];
}

/**
 * RTL cannot flip live in React Native: the direction is applied at startup and a language
 * change reloads the app (SCN-GEN-03, SD-012). One function, called from the root layout.
 */
export function applyDirection(locale: Locale = getLocale()): void {
  const rtl = locale === "ar";
  I18nManager.allowRTL(rtl);
  I18nManager.forceRTL(rtl);
}

export type { MessageKey };
