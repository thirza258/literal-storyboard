import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "vite";

const root = resolve(new URL("..", import.meta.url).pathname);
const distDir = join(root, "dist");
const ssrOutDir = join(root, "dist-ssr");
const SITE_ORIGIN = "https://story.nevatal.id";

const LOCALES = [
  { code: "en", dir: "ltr", ogLocale: "en_US", hreflang: "en" },
  { code: "ja", dir: "ltr", ogLocale: "ja_JP", hreflang: "ja" },
  { code: "id", dir: "ltr", ogLocale: "id_ID", hreflang: "id" },
  { code: "ru", dir: "ltr", ogLocale: "ru_RU", hreflang: "ru" },
  { code: "zh", dir: "ltr", ogLocale: "zh_CN", hreflang: "zh" },
  { code: "es", dir: "ltr", ogLocale: "es_ES", hreflang: "es" },
];

const PUBLIC_ROUTES = [
  { basePath: "/", metaKeys: (t) => [t.hub.meta.title, t.hub.meta.description] },
  { basePath: "/about", metaKeys: (t) => [t.about.meta.title, t.about.meta.description] },
  { basePath: "/privacy", metaKeys: (t) => [t.legal.meta.privacyTitle, t.legal.meta.privacyDescription] },
  { basePath: "/terms", metaKeys: (t) => [t.legal.meta.termsTitle, t.legal.meta.termsDescription] },
  { basePath: "/new", metaKeys: (t) => [t.pagesMeta.new.title, t.pagesMeta.new.description] },
  { basePath: "/creator", metaKeys: (t) => [t.pagesMeta.creator.title, t.pagesMeta.creator.description] },
  { basePath: "/campaigns", metaKeys: (t) => [t.pagesMeta.campaigns.title, t.pagesMeta.campaigns.description] },
  { basePath: "/achievements", metaKeys: (t) => [t.pagesMeta.achievements.title, t.pagesMeta.achievements.description] },
  { basePath: "/settings", metaKeys: (t) => [t.pagesMeta.settings.title, t.pagesMeta.settings.description] },
  { basePath: "/profile", metaKeys: (t) => [t.pagesMeta.profile.title, t.pagesMeta.profile.description] },
];

function localizePath(basePath, localeCode) {
  if (localeCode === "en") return basePath;
  return basePath === "/" ? `/${localeCode}/` : `/${localeCode}${basePath}`;
}

function canonicalFor(basePath, localeCode) {
  return `${SITE_ORIGIN}${localizePath(basePath, localeCode)}`;
}

function escapeAttr(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function replaceMetaContent(html, attrName, attrValue, newContent) {
  const escapedContent = escapeAttr(newContent);
  const re = new RegExp(
    `(<meta\\s+[^>]*${attrName}=["']${attrValue}["'][^>]*content=["'])([^"']*)(["'][^>]*>)`,
    "i"
  );
  if (re.test(html)) {
    return html.replace(re, `$1${escapedContent}$3`);
  }
  return html;
}

function buildHeadInjection(basePath, locale, templateHtml) {
  const alternates = LOCALES.map(
    (item) =>
      `    <link rel="alternate" hreflang="${item.hreflang}" href="${escapeAttr(canonicalFor(basePath, item.code))}" />`
  );
  alternates.push(
    `    <link rel="alternate" hreflang="x-default" href="${escapeAttr(canonicalFor(basePath, "en"))}" />`
  );
  const ogAlternates = LOCALES.filter((item) => item.code !== locale.code).map(
    (item) => `    <meta property="og:locale:alternate" content="${item.ogLocale}" />`
  );

  let out = templateHtml;
  const canonicalUrl = canonicalFor(basePath, locale.code);

  out = out.replace(/<html\s+[^>]*>/i, `<html lang="${locale.code}" dir="${locale.dir}" class="scroll-smooth">`);
  out = out.replace(
    /<link\s+rel=["']canonical["'][^>]*>/i,
    `<link rel="canonical" href="${escapeAttr(canonicalUrl)}" />\n${alternates.join("\n")}`
  );
  out = out.replace(
    /(<meta\s+property=["']og:locale["'][^>]*content=["'])([^"']*)(["'][^>]*>)/i,
    `$1${locale.ogLocale}$3\n${ogAlternates.join("\n")}`
  );

  return out;
}

function resolveAbsoluteOgImage(html) {
  const match = html.match(/<meta\s+property=["']og:image["'][^>]*content=["']([^"']+)["']/i);
  if (!match) return html;
  const raw = match[1];
  if (/^https?:\/\//i.test(raw)) return html;
  const abs = `${SITE_ORIGIN}${raw.startsWith("/") ? "" : "/"}${raw}`;
  let out = replaceMetaContent(html, "property", "og:image", abs);
  out = replaceMetaContent(out, "name", "twitter:image", abs);
  return out;
}

function updateJsonLd(html, locale, description) {
  return html.replace(
    /(<script\s+type=["']application\/ld\+json["']>)([\s\S]*?)(<\/script>)/i,
    (full, open, body, close) => {
      try {
        const parsed = JSON.parse(body);
        if (Array.isArray(parsed["@graph"])) {
          parsed["@graph"] = parsed["@graph"].map((node) => {
            if (node["@type"] === "WebSite") {
              return {
                ...node,
                url: canonicalFor("/", locale.code),
                inLanguage: locale.code,
                description,
              };
            }
            if (node["@type"] === "VideoGame") {
              return {
                ...node,
                url: canonicalFor("/", locale.code),
                inLanguage: LOCALES.map((item) => item.code),
              };
            }
            return node;
          });
        }
        return `${open}\n      ${JSON.stringify(parsed)}\n    ${close}`;
      } catch {
        return full;
      }
    }
  );
}

function writeOut(relPath, content) {
  const target = join(distDir, relPath);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content, "utf8");
}

async function main() {
  const templateHtml = resolveAbsoluteOgImage(readFileSync(join(distDir, "index.html"), "utf8"));

  await build({
    root,
    logLevel: "silent",
    build: {
      ssr: "src/entry-ssr.tsx",
      outDir: "dist-ssr",
      emptyOutDir: true,
      rollupOptions: {
        output: {
          entryFileNames: "entry-ssr.mjs",
          format: "es",
        },
      },
    },
  });

  const { renderRoute } = await import(pathToFileURL(join(ssrOutDir, "entry-ssr.mjs")).href);

  const localeData = Object.fromEntries(
    LOCALES.map((loc) => [
      loc.code,
      JSON.parse(readFileSync(join(root, "src", "i18n", "locales", `${loc.code}.json`), "utf8")),
    ])
  );

  let count = 0;
  for (const route of PUBLIC_ROUTES) {
    for (const locale of LOCALES) {
      const [title, description] = route.metaKeys(localeData[locale.code]);
      const localizedUrl = localizePath(route.basePath, locale.code);
      const canonicalUrl = canonicalFor(route.basePath, locale.code);
      const { html: appHtml } = await renderRoute(localizedUrl, locale.code);

      let pageHtml = buildHeadInjection(route.basePath, locale, templateHtml);
      pageHtml = pageHtml.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
      pageHtml = replaceMetaContent(pageHtml, "name", "title", title);
      pageHtml = replaceMetaContent(pageHtml, "name", "description", description);
      pageHtml = replaceMetaContent(pageHtml, "property", "og:title", title);
      pageHtml = replaceMetaContent(pageHtml, "property", "og:description", description);
      pageHtml = replaceMetaContent(pageHtml, "property", "og:url", canonicalUrl);
      pageHtml = replaceMetaContent(pageHtml, "name", "twitter:title", title);
      pageHtml = replaceMetaContent(pageHtml, "name", "twitter:description", description);
      pageHtml = replaceMetaContent(pageHtml, "name", "twitter:url", canonicalUrl);
      pageHtml = updateJsonLd(pageHtml, locale, description);
      pageHtml = pageHtml.replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`);

      if (locale.code === "en") {
        const fileName = route.basePath === "/" ? "index.html" : `${route.basePath.slice(1)}.html`;
        writeOut(fileName, pageHtml);
        count++;
      } else {
        if (route.basePath === "/") {
          writeOut(`${locale.code}/index.html`, pageHtml);
          writeOut(`${locale.code}.html`, pageHtml);
          count += 2;
        } else {
          writeOut(`${locale.code}/${route.basePath.slice(1)}.html`, pageHtml);
          count++;
        }
      }
    }
  }

  rmSync(ssrOutDir, { recursive: true, force: true });
  console.log(`Prerendered ${count} localized SEO HTML files into dist/`);
}

main().catch((error) => {
  rmSync(ssrOutDir, { recursive: true, force: true });
  console.error(error);
  process.exit(1);
});
