import type { Locale } from "./index";

/**
 * Plural categories (CLDR). Arabic has six; English two. Written out rather than taken from
 * `Intl.PluralRules` because Hermes' Intl coverage varies by platform and a door app cannot
 * show "1 students". Pure and tested.
 */
export type PluralCategory = "zero" | "one" | "two" | "few" | "many" | "other";

export function pluralCategory(locale: Locale, n: number): PluralCategory {
  const count = Math.abs(Math.trunc(n));

  if (locale === "en") return count === 1 ? "one" : "other";

  // Arabic
  if (count === 0) return "zero";
  if (count === 1) return "one";
  if (count === 2) return "two";
  const mod100 = count % 100;
  if (mod100 >= 3 && mod100 <= 10) return "few";
  if (mod100 >= 11 && mod100 <= 99) return "many";
  return "other";
}

/** The forms a message must supply; `other` is the required fallback. */
export type PluralForms = Partial<Record<PluralCategory, string>> & { other: string };

/** Pick the form for `n` and substitute `{n}`. */
export function plural(locale: Locale, n: number, forms: PluralForms): string {
  const form = forms[pluralCategory(locale, n)] ?? forms.other;
  return form.replace("{n}", String(n));
}
