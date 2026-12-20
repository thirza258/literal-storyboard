import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const localesDir = join(root, "src", "i18n", "locales");
const baseLocale = "en";
const targetLocales = ["ja", "id", "ru", "zh", "es"];

function readLocale(code) {
  const path = join(localesDir, `${code}.json`);
  if (!existsSync(path)) {
    console.error(`Missing locale file: ${path}`);
    process.exitCode = 1;
    return null;
  }
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    console.error(`Invalid JSON in ${code}.json: ${error.message}`);
    process.exitCode = 1;
    return null;
  }
}

function flatten(value, prefix = "", out = new Map()) {
  if (Array.isArray(value)) {
    value.forEach((entry, index) => flatten(entry, `${prefix}.${index}`, out));
    return out;
  }
  if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      flatten(child, prefix ? `${prefix}.${key}` : key, out);
    }
    return out;
  }
  out.set(prefix, value);
  return out;
}

function placeholders(value) {
  if (typeof value !== "string") return [];
  return [...value.matchAll(/\{\{\s*([\w.]+)\s*\}\}/g)].map((match) => match[1]).sort();
}

const base = readLocale(baseLocale);
if (base) {
  const baseFlat = flatten(base);
  console.log(`Base locale ${baseLocale}: ${baseFlat.size} strings`);

  for (const code of targetLocales) {
    const locale = readLocale(code);
    if (!locale) continue;
    const flat = flatten(locale);
    const missing = [...baseFlat.keys()].filter((key) => !flat.has(key));
    const extra = [...flat.keys()].filter((key) => !baseFlat.has(key));
    const empty = [...flat.entries()].filter(([, value]) => typeof value === "string" && value.trim() === "").map(([key]) => key);
    const corrupted = [...flat.entries()]
      .filter(([, value]) => typeof value === "string" && (/\\u[0-9a-fA-F]{4}/.test(value) || /%[0-9A-F]{2}/.test(value)))
      .map(([key]) => key);
    const sameAsBase = [...flat.entries()].filter(([key, value]) => value === baseFlat.get(key)).length;
    const mismatched = [];

    for (const [key, value] of baseFlat) {
      if (!flat.has(key)) continue;
      const expected = placeholders(value);
      const actual = placeholders(flat.get(key));
      if (expected.join(",") !== actual.join(",")) {
        mismatched.push(`${key} (expected ${expected.join(", ") || "none"}; found ${actual.join(", ") || "none"})`);
      }
    }

    const tooManyUntranslated = sameAsBase > 80;
    const problems = missing.length + extra.length + empty.length + corrupted.length + mismatched.length + (tooManyUntranslated ? 1 : 0);
    console.log(`${problems === 0 ? "OK" : "FAIL"} ${code}: ${flat.size} strings (${sameAsBase} shared/proper-noun matches)`);
    if (missing.length) console.error(`  Missing keys: ${missing.slice(0, 12).join(", ")}${missing.length > 12 ? "…" : ""}`);
    if (extra.length) console.error(`  Extra keys: ${extra.slice(0, 12).join(", ")}${extra.length > 12 ? "…" : ""}`);
    if (empty.length) console.error(`  Empty values: ${empty.slice(0, 12).join(", ")}${empty.length > 12 ? "…" : ""}`);
    if (corrupted.length) console.error(`  Corrupted encoding in keys: ${corrupted.slice(0, 12).join(", ")}${corrupted.length > 12 ? "…" : ""}`);
    if (tooManyUntranslated) console.error(`  Too many untranslated strings identical to ${baseLocale}: ${sameAsBase}`);
    for (const issue of mismatched.slice(0, 12)) console.error(`  Placeholder mismatch: ${issue}`);
    if (problems > 0) process.exitCode = 1;
  }
}

if (!process.exitCode) console.log("All locale files are complete and consistent.");
