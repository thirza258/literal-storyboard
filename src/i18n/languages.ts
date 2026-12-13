/**
 * Locale registry for the Literal Storyboard i18n bundle.
 *
 * Add new locales here after creating `locales/<code>.json`. The `code`
 * values follow BCP 47 / i18next conventions.
 */

export const LOCALES = [
  { code: "en", label: "English", nativeName: "English", dir: "ltr" },
  { code: "ja", label: "Japanese", nativeName: "日本語", dir: "ltr" },
  { code: "id", label: "Indonesian", nativeName: "Bahasa Indonesia", dir: "ltr" },
  { code: "ru", label: "Russian", nativeName: "Русский", dir: "ltr" },
  { code: "zh", label: "Chinese (Simplified)", nativeName: "简体中文", dir: "ltr" },
  { code: "es", label: "Spanish", nativeName: "Español", dir: "ltr" },
] as const;

export type Locale = (typeof LOCALES)[number]["code"];

export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_CODES: Locale[] = LOCALES.map((locale) => locale.code);

export function isLocale(value: string | null | undefined): value is Locale {
  return Boolean(value && LOCALE_CODES.includes(value as Locale));
}

export function getLocaleMeta(code: string) {
  return LOCALES.find((locale) => locale.code === code) ?? LOCALES[0];
}
