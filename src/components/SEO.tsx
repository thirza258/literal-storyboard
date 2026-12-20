import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import backgroundImg from "../assets/background.png";
import {
  buildCanonicalUrl,
  DEFAULT_LOCALE,
  extractLocaleFromPath,
  getLocaleMeta,
  LOCALES,
  SITE_ORIGIN,
} from "../i18n/languages";
import { useLocale } from "../i18n/useLocalizedNavigation";

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  ogImage?: string;
  canonicalUrl?: string;
  noIndex?: boolean;
}

const DEFAULT_ROBOTS = "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

export default function SEO({
  title,
  description,
  keywords,
  ogImage,
  canonicalUrl,
  noIndex = false,
}: SEOProps) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const locale = useLocale();
  const { basePath } = extractLocaleFromPath(pathname);
  const effectiveNoIndex = noIndex || basePath.startsWith("/play/");

  const resolvedTitle = title ?? t("hub.meta.title");
  const resolvedDesc = description ?? t("hub.meta.description");
  const resolvedCanonical = canonicalUrl ?? buildCanonicalUrl(locale, basePath);
  const resolvedImage = (() => {
    const raw = ogImage && ogImage !== "./src/assets/background.png" ? ogImage : backgroundImg;
    try {
      return new URL(raw, SITE_ORIGIN).toString();
    } catch {
      return `${SITE_ORIGIN}${backgroundImg}`;
    }
  })();
  const localeMeta = getLocaleMeta(locale);

  useEffect(() => {
    document.title = resolvedTitle;
    document.documentElement.lang = localeMeta.code;
    document.documentElement.dir = localeMeta.dir;

    const setMetaTag = (selector: string, attr: string, value: string) => {
      let meta = document.querySelector(selector);
      if (!meta) {
        meta = document.createElement("meta");
        const [attrName, attrVal] = selector.replace(/[[\]']/g, "").split("=");
        meta.setAttribute(attrName, attrVal);
        document.head.appendChild(meta);
      }
      meta.setAttribute(attr, value);
    };

    setMetaTag("meta[name='robots']", "content", effectiveNoIndex ? "noindex, follow" : DEFAULT_ROBOTS);
    setMetaTag("meta[name='title']", "content", resolvedTitle);
    setMetaTag("meta[name='description']", "content", resolvedDesc);
    setMetaTag("meta[property='og:title']", "content", resolvedTitle);
    setMetaTag("meta[property='og:description']", "content", resolvedDesc);
    setMetaTag("meta[property='og:url']", "content", resolvedCanonical);
    setMetaTag("meta[property='og:image']", "content", resolvedImage);
    setMetaTag("meta[property='og:locale']", "content", localeMeta.ogLocale);
    setMetaTag("meta[name='twitter:title']", "content", resolvedTitle);
    setMetaTag("meta[name='twitter:description']", "content", resolvedDesc);
    setMetaTag("meta[name='twitter:url']", "content", resolvedCanonical);
    setMetaTag("meta[name='twitter:image']", "content", resolvedImage);

    if (keywords) {
      setMetaTag("meta[name='keywords']", "content", keywords);
    }

    document.querySelectorAll("meta[property='og:locale:alternate']").forEach((el) => el.remove());
    for (const item of LOCALES) {
      if (item.code === locale) continue;
      const altMeta = document.createElement("meta");
      altMeta.setAttribute("property", "og:locale:alternate");
      altMeta.setAttribute("content", item.ogLocale);
      document.head.appendChild(altMeta);
    }

    let canonical = document.querySelector("link[rel='canonical']") as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = resolvedCanonical;

    document.querySelectorAll("link[rel='alternate'][hreflang]").forEach((el) => el.remove());
    if (!effectiveNoIndex) {
      for (const item of LOCALES) {
        const link = document.createElement("link");
        link.rel = "alternate";
        link.hreflang = item.hreflang;
        link.href = buildCanonicalUrl(item.code, basePath);
        document.head.appendChild(link);
      }
      const xDefault = document.createElement("link");
      xDefault.rel = "alternate";
      xDefault.hreflang = "x-default";
      xDefault.href = buildCanonicalUrl(DEFAULT_LOCALE, basePath);
      document.head.appendChild(xDefault);
    }

    const ldScript = document.querySelector("script[type='application/ld+json']");
    if (ldScript?.textContent) {
      try {
        const parsed = JSON.parse(ldScript.textContent) as {
          "@graph"?: Array<Record<string, unknown>>;
        };
        if (Array.isArray(parsed["@graph"])) {
          parsed["@graph"] = parsed["@graph"].map((node) => {
            if (node["@type"] === "WebSite") {
              return {
                ...node,
                url: buildCanonicalUrl(locale, "/"),
                inLanguage: localeMeta.code,
                description: resolvedDesc,
              };
            }
            if (node["@type"] === "VideoGame") {
              return {
                ...node,
                url: buildCanonicalUrl(locale, "/"),
                inLanguage: LOCALES.map((item) => item.code),
              };
            }
            return node;
          });
          ldScript.textContent = JSON.stringify(parsed);
        }
      } catch {
        /* ignore malformed JSON-LD */
      }
    }
  }, [
    basePath,
    keywords,
    locale,
    localeMeta.code,
    localeMeta.dir,
    localeMeta.ogLocale,
    effectiveNoIndex,
    resolvedCanonical,
    resolvedDesc,
    resolvedImage,
    resolvedTitle,
  ]);

  return null;
}
