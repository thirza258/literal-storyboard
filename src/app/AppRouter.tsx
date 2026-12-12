import { Navigate, Route, Routes } from "react-router-dom";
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

export default function AppRouter() {
  return (
    <Routes>
      <Route element={<HubLayout />}>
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
      </Route>

      <Route path="play/:campaignId" element={<GameLayout />}>
        <Route index element={<Navigate to="world" replace />} />
        <Route path="world" element={<WorldPage />} />
        <Route path="story" element={<StoryPage />} />
        <Route path="character" element={<CharacterPage />} />
        <Route path="party" element={<PartyPage />} />
        <Route path="quests" element={<QuestsPage />} />
        <Route path="inventory" element={<InventoryPage />} />
        <Route path="journal" element={<JournalPage />} />
        <Route path="codex" element={<CodexPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}