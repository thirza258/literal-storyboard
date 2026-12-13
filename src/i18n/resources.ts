/**
 * Bundled translation resources.
 *
 * Usage with i18next:
 *
 *   import i18n from "i18next";
 *   import { initReactI18next } from "react-i18next";
 *   import { resources } from "./i18n/resources";
 *   import { DEFAULT_LOCALE } from "./i18n/languages";
 *
 *   i18n.use(initReactI18next).init({
 *     resources,
 *     lng: DEFAULT_LOCALE,
 *     fallbackLng: DEFAULT_LOCALE,
 *     interpolation: { escapeValue: false },
 *   });
 *
 * The bundle has a single namespace (`translation`) and nested keys such as
 * `landing.hero.titleLine1` or `about.productPrinciple.pillars.engineDecides.title`.
 */

import en from "./locales/en.json";
import ja from "./locales/ja.json";
import id from "./locales/id.json";
import ru from "./locales/ru.json";
import zh from "./locales/zh.json";
import es from "./locales/es.json";

export const resources = {
  en: { translation: en },
  ja: { translation: ja },
  id: { translation: id },
  ru: { translation: ru },
  zh: { translation: zh },
  es: { translation: es },
} as const;

export type TranslationResources = typeof resources;
