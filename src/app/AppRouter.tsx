import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import HubLayout from "../components/layout/HubLayout";
import About from "../components/About";
import LegalPage from "../components/LegalPage";
import GameHubPage from "../features/hub/GameHubPage";
import NewCampaignPage from "../features/campaigns/NewCampaignPage";
import CreatorPage from "../features/campaigns/CreatorPage";
import CampaignsPage from "../features/campaigns/CampaignsPage";
import SettingsPage from "../features/settings/SettingsPage";
import AchievementsPage from "../features/achievements/AchievementsPage";
import ProfilePage from "../features/profile/ProfilePage";
import GameLayout from "../features/game/GameLayout";
import WorldPage from "../features/world/WorldPage";
import StoryPage from "../features/narrative/StoryPage";
import CharacterPage from "../features/character/CharacterPage";
import PartyPage from "../features/party/PartyPage";
import QuestsPage from "../features/quests/QuestsPage";
import InventoryPage from "../features/inventory/InventoryPage";
import JournalPage from "../features/journal/JournalPage";
import CodexPage from "../features/codex/CodexPage";
import NotFoundPage from "../features/game/NotFoundPage";
import {
  DEFAULT_LOCALE,
  extractLocaleFromPath,
  isLocale,
  localizePath,
  NON_DEFAULT_LOCALES,
} from "../i18n/languages";
import { readStoredLocale, syncDocumentLocale, writeStoredLocale } from "../i18n/i18n";

function LocaleSync() {
  const { i18n } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const queryLang = params.get("lang");
    if (isLocale(queryLang)) {
      params.delete("lang");
      const query = params.toString();
      const target = `${localizePath(location.pathname, queryLang)}${query ? `?${query}` : ""}${location.hash}`;
      writeStoredLocale(queryLang);
      void i18n.changeLanguage(queryLang);
      navigate(target, { replace: true });
      return;
    }

    const { locale, hasPrefix, basePath } = extractLocaleFromPath(location.pathname);

    if (hasPrefix && locale === DEFAULT_LOCALE) {
      navigate(`${basePath}${location.search}${location.hash}`, { replace: true });
      return;
    }

    const targetLocale = hasPrefix
      ? locale
      : basePath.startsWith("/play/")
        ? (readStoredLocale() ?? DEFAULT_LOCALE)
        : DEFAULT_LOCALE;

    if (hasPrefix) {
      writeStoredLocale(targetLocale);
    }

    if (i18n.language !== targetLocale) {
      void i18n.changeLanguage(targetLocale);
    }
    syncDocumentLocale(targetLocale);
  }, [i18n, location.hash, location.pathname, location.search, navigate]);

  return null;
}

const hubChildRoutes = (
  <>
    <Route index element={<GameHubPage />} />
    <Route path="new" element={<NewCampaignPage />} />
    <Route path="creator" element={<CreatorPage />} />
    <Route path="campaigns" element={<CampaignsPage />} />
    <Route path="settings" element={<SettingsPage />} />
    <Route path="achievements" element={<AchievementsPage />} />
    <Route path="profile" element={<ProfilePage />} />
    <Route path="about" element={<About />} />
    <Route path="privacy" element={<LegalPage initialTab="privacy" />} />
    <Route path="terms" element={<LegalPage initialTab="terms" />} />
  </>
);

const gameChildRoutes = (
  <>
    <Route index element={<Navigate to="world" replace />} />
    <Route path="world" element={<WorldPage />} />
    <Route path="story" element={<StoryPage />} />
    <Route path="character" element={<CharacterPage />} />
    <Route path="party" element={<PartyPage />} />
    <Route path="quests" element={<QuestsPage />} />
    <Route path="inventory" element={<InventoryPage />} />
    <Route path="journal" element={<JournalPage />} />
    <Route path="codex" element={<CodexPage />} />
  </>
);

export default function AppRouter() {
  return (
    <>
      <LocaleSync />
      <Routes>
        <Route path="/" element={<HubLayout />}>
          {hubChildRoutes}
        </Route>

        <Route path="/en" element={<HubLayout />}>
          {hubChildRoutes}
        </Route>

        {NON_DEFAULT_LOCALES.map((locale) => (
          <Route key={locale} path={`/${locale}`} element={<HubLayout />}>
            {hubChildRoutes}
          </Route>
        ))}

        <Route path="/play/:campaignId" element={<GameLayout />}>
          {gameChildRoutes}
        </Route>

        {NON_DEFAULT_LOCALES.map((locale) => (
          <Route key={`${locale}-play`} path={`/${locale}/play/:campaignId`} element={<GameLayout />}>
            {gameChildRoutes}
          </Route>
        ))}

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}
