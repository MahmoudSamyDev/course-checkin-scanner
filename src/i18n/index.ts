import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Updates from "expo-updates";
import { I18nManager, Platform } from "react-native";
import { ar } from "./messages/ar";
import type { MessageKey } from "./messages/ar";
import { en } from "./messages/en";
import { pluralCategory } from "./plural";

/**
 * Message layer. Arabic is the default; English is complete (SCN-GEN-01/02).
 *
 * React Native cannot flip layout direction live, so a language change persists the choice,
 * sets the native direction and reloads the app (SCN-GEN-03, SD-012). The active locale is
 * module state read by `t()`, set once at startup by `initLocale()` before the first render —
 * which is why no re-render machinery is needed for it.
 */
export type Locale = "ar" | "en";

export const DEFAULT_LOCALE: Locale = "ar";
export const LOCALE_KEY = "scanner.locale";
export const DIRECTION_RELOAD_KEY = "scanner.directionReload";

const catalogs: Record<Locale, Record<MessageKey, string>> = { ar, en };

let activeLocale: Locale = DEFAULT_LOCALE;

export function getLocale(): Locale {
  return activeLocale;
}

export function isRtl(locale: Locale = activeLocale): boolean {
  return locale === "ar";
}

/** Translate a typed key; `{name}` placeholders are filled from `params`. */
export function t(
  key: MessageKey,
  params?: Record<string, string | number>,
  locale: Locale = activeLocale,
): string {
  const template = catalogs[locale][key];
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in params ? String(params[name]) : whole,
  );
}

/** Counted nouns: one key per CLDR category, `{n}` filled in. Arabic has six forms. */
export type PluralBase =
  | "duration.minutes"
  | "duration.hours"
  | "duration.days"
  | "auth.attempts"
  | "attendance.meetings"
  | "queue.waiting";

export function tPlural(
  base: PluralBase,
  n: number,
  locale: Locale = activeLocale,
  extra?: Record<string, string | number>,
): string {
  const key = `${base}.${pluralCategory(locale, n)}` as MessageKey;
  return t(key, { n, ...extra }, locale);
}

export function applyDirection(locale: Locale): void {
  I18nManager.allowRTL(isRtl(locale));
  I18nManager.forceRTL(isRtl(locale));
}

async function readStoredLocale(): Promise<Locale | null> {
  try {
    const stored = await AsyncStorage.getItem(LOCALE_KEY);
    return stored === "ar" || stored === "en" ? stored : null;
  } catch {
    return null;
  }
}

/**
 * Startup: load the stored locale (Arabic when none), make it active, and make sure the native
 * layout direction matches it. On a fresh install the native direction only takes effect after
 * a restart, so reload once — and record that we did, so a platform that cannot honour the
 * direction can never put the app in a reload loop.
 */
export async function initLocale(): Promise<Locale> {
  activeLocale = (await readStoredLocale()) ?? DEFAULT_LOCALE;
  applyDirection(activeLocale);

  if (Platform.OS !== "web" && I18nManager.isRTL !== isRtl(activeLocale)) {
    const attempted = await AsyncStorage.getItem(DIRECTION_RELOAD_KEY);
    if (attempted !== activeLocale) {
      await AsyncStorage.setItem(DIRECTION_RELOAD_KEY, activeLocale);
      await Updates.reloadAsync();
    }
  }
  return activeLocale;
}

/** Persist the new language, set the native direction, reload. Call only after confirmation. */
export async function changeLocale(next: Locale): Promise<void> {
  await AsyncStorage.setItem(LOCALE_KEY, next);
  await AsyncStorage.removeItem(DIRECTION_RELOAD_KEY);
  applyDirection(next);
  await Updates.reloadAsync();
}

export type { MessageKey };
