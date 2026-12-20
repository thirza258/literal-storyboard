import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import SEO from "../../components/SEO";
import { useLocalizedPath } from "../../i18n/useLocalizedNavigation";
import Button from "../../components/ui/Button";
import Panel from "../../components/ui/Panel";
import ProgressBar from "../../components/ui/ProgressBar";
import { useGameStore } from "../../game/state/gameStore";
import { storageEstimate } from "../../game/state/persistence";
import { formatDate, formatDuration } from "../../lib/format";

export default function ProfilePage() {
  const { t } = useTranslation();
  const toLocalized = useLocalizedPath();
  const navigate = useNavigate();
  const settings = useGameStore((state) => state.settings);
  const updateSettings = useGameStore((state) => state.updateSettings);
  const library = useGameStore((state) => state.library);
  const campaign = useGameStore((state) => state.campaign);
  const continueLatest = useGameStore((state) => state.continueLatest);
  const [name, setName] = useState(settings.profileName);
  const [saved, setSaved] = useState(false);

  const summaries = library.map((entry) => entry.summary);
  const totalPlaytime = summaries.reduce((sum, summary) => sum + summary.playTimeSeconds, 0);
  const active = summaries.filter((summary) => summary.status === "active").length;
  const completed = summaries.filter((summary) => summary.status === "completed").length;
  const storage = storageEstimate();
  const latest = summaries[0];

  const saveName = () => {
    updateSettings({ profileName: name.trim() || "Traveller" });
    setName(name.trim() || "Traveller");
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  };

  const resume = () => {
    const loaded = continueLatest();
    if (loaded) navigate(`/play/${loaded}/world`);
    else navigate("/new");
  };

  return (
    <div className="space-y-6 ls-fade-in">
      <SEO
        title={t("pagesMeta.profile.title")}
        description={t("pagesMeta.profile.description")}
      />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border border-amber-500/50 bg-gradient-to-br from-amber-500/20 to-slate-950 font-cinzel text-xl font-bold text-amber-300">
            {settings.profileName.trim().slice(0, 2).toUpperCase() || "LS"}
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-amber-400">Local profile</p>
            <h1 className="font-cinzel text-3xl font-bold text-slate-100">{settings.profileName}</h1>
            <p className="text-xs text-slate-400">Stored only in this browser · no account, no cloud sync</p>
          </div>
        </div>
        <Button variant="gold" onClick={resume}>
          {latest ? "Continue latest campaign" : "Start a campaign"}
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-4">
          <Panel title="Profile name">
            <div className="flex flex-wrap items-end gap-2">
              <label className="min-w-[220px] flex-1">
                <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-amber-300">Display name</span>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value.slice(0, 60))}
                  maxLength={60}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                />
              </label>
              <Button variant="secondary" onClick={saveName}>
                Save profile
              </Button>
            </div>
            {saved && <p className="mt-2 text-[11px] text-emerald-300">Profile name saved locally.</p>}
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
              This name appears in the hub header. Campaigns use their own adventurer names and remain portable
              through export files.
            </p>
          </Panel>

          <Panel title="Campaign statistics">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3">
                <p className="text-[10px] uppercase text-slate-500">Campaigns</p>
                <p className="font-cinzel text-xl font-bold text-amber-200">{summaries.length}</p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3">
                <p className="text-[10px] uppercase text-slate-500">Active</p>
                <p className="font-cinzel text-xl font-bold text-emerald-300">{active}</p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3">
                <p className="text-[10px] uppercase text-slate-500">Endings</p>
                <p className="font-cinzel text-xl font-bold text-amber-200">{completed}</p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3">
                <p className="text-[10px] uppercase text-slate-500">Playtime</p>
                <p className="font-cinzel text-xl font-bold text-slate-100">{formatDuration(totalPlaytime)}</p>
              </div>
            </div>
            {summaries.length > 0 && (
              <div className="mt-3 space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Recent campaigns</p>
                {summaries.slice(0, 4).map((summary) => (
                  <div key={summary.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/40 p-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-200">{summary.name}</p>
                      <p className="text-[10px] text-slate-500">
                        {summary.worldName} · Chapter {summary.chapter} · {formatDate(summary.lastPlayedAt)}
                      </p>
                    </div>
                    <Link
                      to={`/campaigns`}
                      className="text-[10px] font-semibold text-amber-400 hover:text-amber-300"
                    >
                      Manage
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>

        <div className="space-y-4">
          {campaign && (
            <Panel title="Currently loaded" subtitle="This campaign is open in the session.">
              <p className="font-cinzel text-lg font-bold text-amber-200">{campaign.name}</p>
              <p className="mt-0.5 text-xs text-slate-400">
                {campaign.world.name} · {campaign.chapterTitle} · Level {campaign.player.level}
              </p>
              <div className="mt-3">
                <ProgressBar
                  value={campaign.player.xp}
                  max={Math.max(1, campaign.player.xp + 100)}
                  label="Experience"
                  valueLabel={`${campaign.player.xp} XP`}
                  height="sm"
                />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  to={`/play/${campaign.id}/journal`}
                  className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-amber-500/50"
                >
                  Journal
                </Link>
                <Link
                  to={`/play/${campaign.id}/codex`}
                  className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-amber-500/50"
                >
                  Codex
                </Link>
                <Link
                  to="/achievements"
                  className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-amber-500/50"
                >
                  Achievements
                </Link>
              </div>
            </Panel>
          )}

          <Panel title="Local data">
            <p className="text-[11px] leading-relaxed text-slate-400">
              Profile, settings, campaigns, and generated artwork are stored on this device. Clearing browser data
              removes them. Export campaigns from My Campaigns if you want a portable backup.
            </p>
            <div className="mt-2 space-y-1 text-[10px] text-slate-500">
              <p>LocalStorage used: {(storage.used / 1024 / 1024).toFixed(2)} MB</p>
              <p>Storage available: {storage.available ? "yes" : "no"}</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link
                to="/settings"
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-amber-500/50"
              >
                Settings
              </Link>
              <Link
                to="/achievements"
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-amber-500/50"
              >
                Achievements
              </Link>
            </div>
          </Panel>

          <Panel title="Privacy">
            <p className="text-[11px] leading-relaxed text-slate-400">
              No account is created. No campaign data is uploaded by this application. AI requests, when enabled,
              send only the current scene context to OpenRouter; API keys are supplied by you at build time. See the{" "}
              <Link
                to={toLocalized("/privacy")}
                className="text-amber-400 hover:text-amber-300"
              >
                privacy policy
              </Link>
              .
            </p>
          </Panel>
        </div>
      </div>
    </div>
  );
}