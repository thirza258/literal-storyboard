import { describe, expect, it } from "vitest";
import {
  buildCanonicalUrl,
  extractLocaleFromPath,
  isLocale,
  LOCALE_CODES,
  localizePath,
} from "../../i18n/languages";
import { resources } from "../../i18n/resources";

describe("i18n locale routing helpers", () => {
  it("extracts locale prefixes and normalizes base paths", () => {
    expect(extractLocaleFromPath("/")).toEqual({ locale: "en", hasPrefix: false, basePath: "/" });
    expect(extractLocaleFromPath("/about")).toEqual({ locale: "en", hasPrefix: false, basePath: "/about" });
    expect(extractLocaleFromPath("/ja")).toEqual({ locale: "ja", hasPrefix: true, basePath: "/" });
    expect(extractLocaleFromPath("/ja/")).toEqual({ locale: "ja", hasPrefix: true, basePath: "/" });
    expect(extractLocaleFromPath("/es/about/")).toEqual({ locale: "es", hasPrefix: true, basePath: "/about" });
    expect(extractLocaleFromPath("/unknown/path")).toEqual({
      locale: "en",
      hasPrefix: false,
      basePath: "/unknown/path",
    });
  });

  it("localizes paths and canonical URLs cleanly", () => {
    expect(localizePath("/", "en")).toBe("/");
    expect(localizePath("/ja/", "en")).toBe("/");
    expect(localizePath("/ja/about", "en")).toBe("/about");
    expect(localizePath("/", "ja")).toBe("/ja/");
    expect(localizePath("/about", "ja")).toBe("/ja/about");
    expect(localizePath("/es/about?tab=1#top", "ru")).toBe("/ru/about?tab=1#top");

    expect(buildCanonicalUrl("en", "/")).toBe("https://story.nevatal.id/");
    expect(buildCanonicalUrl("ja", "/")).toBe("https://story.nevatal.id/ja/");
    expect(buildCanonicalUrl("zh", "/privacy")).toBe("https://story.nevatal.id/zh/privacy");
  });

  it("validates supported locale codes and clean bundled translations", () => {
    expect(LOCALE_CODES).toEqual(["en", "ja", "id", "ru", "zh", "es"]);
    expect(isLocale("ja")).toBe(true);
    expect(isLocale("fr")).toBe(false);

    for (const code of LOCALE_CODES) {
      const serialized = JSON.stringify(resources[code].translation);
      expect(serialized).not.toMatch(/\\\\u[0-9a-fA-F]{4}/);
      expect(serialized).not.toMatch(/%[0-9A-F]{2}/);
    }
  });
});
