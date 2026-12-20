import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { resources } from "./resources";
import { DEFAULT_LOCALE, extractLocaleFromPath, getLocaleMeta, isLocale, type Locale } from "./languages";

export const LOCALE_STORAGE_KEY = "locale";

export function readStoredLocale(): Locale | null {
  try {
    if (typeof localStorage === "undefined") return null;
    const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
    return isLocale(stored) ? stored : null;
  } catch {
    return null;
  }
}

export function writeStoredLocale(locale: Locale): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    }
  } catch {
    /* ignore storage errors */
  }
}

export function detectInitialLocale(): Locale {
  if (typeof window === "undefined") return DEFAULT_LOCALE;
  const { locale, hasPrefix, basePath } = extractLocaleFromPath(window.location.pathname);
  if (hasPrefix) return locale;

  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get("lang");
  if (isLocale(fromQuery)) return fromQuery;

  // In-game routes without a locale prefix honor the player's stored preference.
  if (basePath.startsWith("/play/")) {
    return readStoredLocale() ?? DEFAULT_LOCALE;
  }

  return DEFAULT_LOCALE;
}

export function syncDocumentLocale(locale: Locale): void {
  if (typeof document === "undefined") return;
  const meta = getLocaleMeta(locale);
  document.documentElement.lang = meta.code;
  document.documentElement.dir = meta.dir;
}

if (!i18n.isInitialized) {
  const initialLocale = detectInitialLocale();
  void i18n.use(initReactI18next).init({
    resources,
    lng: initialLocale,
    fallbackLng: DEFAULT_LOCALE,
    interpolation: { escapeValue: false },
  });
  syncDocumentLocale(initialLocale);
}

i18n.on("languageChanged", (lng) => {
  const resolved = isLocale(lng) ? lng : DEFAULT_LOCALE;
  syncDocumentLocale(resolved);
});

export default i18n;
