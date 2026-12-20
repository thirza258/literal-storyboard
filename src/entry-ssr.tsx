import { renderToString } from "react-dom/server";
import { I18nextProvider } from "react-i18next";
import { StaticRouter } from "react-router-dom";
import App from "./App";
import i18n from "./i18n/i18n";
import type { Locale } from "./i18n/languages";

export async function renderRoute(url: string, locale: Locale): Promise<{ html: string }> {
  if (i18n.language !== locale) {
    await i18n.changeLanguage(locale);
  }

  const html = renderToString(
    <I18nextProvider i18n={i18n}>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </I18nextProvider>
  );

  return { html };
}
