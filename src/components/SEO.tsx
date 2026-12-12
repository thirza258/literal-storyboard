import { useEffect } from "react";

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  ogImage?: string;
  canonicalUrl?: string;
}

const DEFAULT_TITLE = "Literal Storyboard — AI-Powered Living-World RPG";
const DEFAULT_DESC =
  "Create a character, generate a persistent fantasy world, recruit companions, and shape faction politics in Literal Storyboard. The deterministic engine owns every rule; AI agents bring the world, dialogue, and quests to life.";

export default function SEO({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESC,
  keywords,
  ogImage = "./src/assets/background.png",
  canonicalUrl = "https://story.nevatal.id/",
}: SEOProps) {
  useEffect(() => {
    // Document title
    document.title = title;

    // Helper to update meta tag by name or property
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

    setMetaTag("meta[name='description']", "content", description);
    setMetaTag("meta[property='og:title']", "content", title);
    setMetaTag("meta[property='og:description']", "content", description);
    setMetaTag("meta[property='og:image']", "content", ogImage);
    setMetaTag("meta[name='twitter:title']", "content", title);
    setMetaTag("meta[name='twitter:description']", "content", description);
    setMetaTag("meta[name='twitter:image']", "content", ogImage);

    if (keywords) {
      setMetaTag("meta[name='keywords']", "content", keywords);
    }

    // Canonical link
    let canonical = document.querySelector("link[rel='canonical']") as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
  }, [title, description, keywords, ogImage, canonicalUrl]);

  return null;
}
