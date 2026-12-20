import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import {
  DEFAULT_LOCALE,
  extractLocaleFromPath,
  isLocale,
  localizePath,
  type Locale,
} from "./languages";
import { writeStoredLocale } from "./i18n";

export function useLocale(): Locale {
  const { i18n } = useTranslation();
  const { pathname } = useLocation();
  const { locale, hasPrefix } = extractLocaleFromPath(pathname);
  if (hasPrefix) return locale;
  return isLocale(i18n.language) ? i18n.language : DEFAULT_LOCALE;
}

export function useLocalizedPath() {
  const locale = useLocale();
  return useCallback((path: string) => localizePath(path, locale), [locale]);
}

export function useSwitchLocale() {
  const { i18n } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  return useCallback(
    (nextLocale: Locale) => {
      writeStoredLocale(nextLocale);
      void i18n.changeLanguage(nextLocale);

      const params = new URLSearchParams(location.search);
      params.delete("lang");
      const query = params.toString();
      const suffix = `${query ? `?${query}` : ""}${location.hash || ""}`;
      const nextPath = localizePath(location.pathname, nextLocale);
      navigate(`${nextPath}${suffix}`);
    },
    [i18n, location.hash, location.pathname, location.search, navigate]
  );
}
