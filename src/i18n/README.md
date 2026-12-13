# Literal Storyboard i18n bundle

Static translations for the portfolio / marketing site, the shared app chrome,
and the hub dashboard.

## Supported locales

| Code | Language | File |
| --- | --- | --- |
| `en` | English (source of truth) | `locales/en.json` |
| `ja` | Japanese | `locales/ja.json` |
| `id` | Indonesian | `locales/id.json` |
| `ru` | Russian | `locales/ru.json` |
| `zh` | Chinese (Simplified / Mandarin) | `locales/zh.json` |
| `es` | Spanish | `locales/es.json` |

## What is covered

- `common` — shared UI labels, actions, status text, and placeholders.
- `nav` — desktop, mobile, and footer navigation.
- `footer` — global footer copy.
- `landing` — the full marketing/portfolio page: hero, live simulator (all
  scenarios, options, and verdicts), four AI pillars, Eldoria lore and the four
  companions, embarkation form, how-to-play steps, technology stack, FAQ, and
  footer copy.
- `about` — product principle, feature list, turn lifecycle, technology,
  cartography, acknowledgements, and actions.
- `legal` — privacy policy and terms of service.
- `hub` — game hub dashboard, campaign cards, quick actions, recent
  adventures, and closing call to action.
- `game` / `notFound` — shared in-game navigation labels and the not-found page.

Procedurally generated game content (worlds, NPCs, quests, items, AI prose) is
created at runtime and is intentionally not stored in these files. The static
UI around it is translated.

## Structure

Files are nested JSON with a single `translation` namespace:

```json
{
  "landing": {
    "hero": {
      "ctaEmbark": "Embark on Quest"
    }
  }
}
```

Interpolation follows i18next syntax: `{{name}}`, `{{margin}}`, `{{npc}}`,
`{{year}}`, `{{date}}`, `{{count}}`, `{{world}}`, `{{chapter}}`, `{{level}}`,
`{{names}}`.

## Usage with i18next + react-i18next

```bash
npm install i18next react-i18next
```

```ts
// src/i18n/i18n.ts
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { resources } from "./resources";
import { DEFAULT_LOCALE, isLocale } from "./languages";

const stored = localStorage.getItem("locale");
const initialLocale = isLocale(stored) ? stored : DEFAULT_LOCALE;

i18n.use(initReactI18next).init({
  resources,
  lng: initialLocale,
  fallbackLng: DEFAULT_LOCALE,
  interpolation: { escapeValue: false },
});

export default i18n;
```

Import it once in `src/main.tsx` (`import "./i18n/i18n";`) and use the hook:

```tsx
import { useTranslation } from "react-i18next";

function Hero() {
  const { t } = useTranslation();
  return <h1>{t("landing.hero.titleLine2")}</h1>;
}
```

`src/i18n/resources.ts` already imports every locale, so no fetch or backend is
required. `src/i18n/languages.ts` exposes the locale registry for a language
switcher:

```ts
import { LOCALES } from "./i18n/languages";

LOCALES.map(({ code, nativeName }) => (
  <option key={code} value={code}>{nativeName}</option>
));
```

Persist changes and keep `<html lang>` in sync:

```ts
i18n.on("languageChanged", (lng) => {
  localStorage.setItem("locale", lng);
  document.documentElement.lang = lng;
});
```

## Validation

```bash
node scripts/validate-i18n.mjs
```

The script checks that every locale parses, has exactly the same key set as
`en.json`, contains no empty strings, and keeps every interpolation placeholder.
