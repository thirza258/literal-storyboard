/**
 * Locale registry and URL localization helpers for Literal Storyboard.
 *
 * Add new locales here after creating `locales/<code>.json`. The `code`
 * values follow BCP 47 / i18next conventions.
 */

export const SITE_ORIGIN = "https://story.nevatal.id";

export const LOCALES = [
  { code: "en", label: "English", nativeName: "English", dir: "ltr", ogLocale: "en_US", hreflang: "en" },
  { code: "ja", label: "Japanese", nativeName: "日本語", dir: "ltr", ogLocale: "ja_JP", hreflang: "ja" },
  { code: "id", label: "Indonesian", nativeName: "Bahasa Indonesia", dir: "ltr", ogLocale: "id_ID", hreflang: "id" },
  { code: "ru", label: "Russian", nativeName: "Русский", dir: "ltr", ogLocale: "ru_RU", hreflang: "ru" },
  { code: "zh", label: "Chinese (Simplified)", nativeName: "简体中文", dir: "ltr", ogLocale: "zh_CN", hreflang: "zh" },
  { code: "es", label: "Spanish", nativeName: "Español", dir: "ltr", ogLocale: "es_ES", hreflang: "es" },
] as const;

export type Locale = (typeof LOCALES)[number]["code"];

export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_CODES: Locale[] = LOCALES.map((locale) => locale.code);

export const NON_DEFAULT_LOCALES: Locale[] = LOCALES.filter(
  (locale) => locale.code !== DEFAULT_LOCALE
).map((locale) => locale.code);

export function isLocale(value: string | null | undefined): value is Locale {
  return Boolean(value && LOCALE_CODES.includes(value as Locale));
}

export function getLocaleMeta(code: string) {
  return LOCALES.find((locale) => locale.code === code) ?? LOCALES[0];
}

/** Extracts a leading `/:locale` prefix and normalized base path from a pathname. */
export function extractLocaleFromPath(pathname: string): {
  locale: Locale;
  hasPrefix: boolean;
  basePath: string;
} {
  const clean = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const segments = clean.split("/");
  const maybeLocale = segments[1];

  if (isLocale(maybeLocale)) {
    const rest = `/${segments.slice(2).join("/")}`;
    const normalizedRest = rest === "/" || rest === "" ? "/" : rest.replace(/\/+$/, "");
    return {
      locale: maybeLocale,
      hasPrefix: true,
      basePath: normalizedRest,
    };
  }

  const normalized = clean === "/" ? "/" : clean.replace(/\/+$/, "") || "/";
  return {
    locale: DEFAULT_LOCALE,
    hasPrefix: false,
    basePath: normalized,
  };
}

/** Builds a localized app path for a target locale, preserving query/hash suffixes. */
export function localizePath(path: string, locale: Locale): string {
  const match = /^([^?#]*)(.*)$/.exec(path);
  const rawPathname = match?.[1] || "/";
  const suffix = match?.[2] || "";
  const { basePath } = extractLocaleFromPath(rawPathname);

  if (locale === DEFAULT_LOCALE) {
    return `${basePath}${suffix}`;
  }

  if (basePath === "/") {
    return `/${locale}/${suffix}`;
  }

  return `/${locale}${basePath}${suffix}`;
}

/** Returns the absolute canonical URL for a locale and unprefixed base path. */
export function buildCanonicalUrl(locale: Locale, basePath: string): string {
  return `${SITE_ORIGIN}${localizePath(basePath, locale)}`;
}
