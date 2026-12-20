import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink, Navigate, Outlet, useNavigate, useParams } from "react-router-dom";
import { useGameStore } from "../../game/state/gameStore";
import { effectiveMaxHp } from "../../game/engine/inventory";
import { formatTime } from "../../game/engine/core";
import { useLocalizedPath } from "../../i18n/useLocalizedNavigation";
import { cn, formatNumber } from "../../lib/format";
import Button from "../../components/ui/Button";

const TABS = [
  { path: "world", key: "world", icon: "🗺️" },
  { path: "story", key: "story", icon: "🎭" },
  { path: "character", key: "character", icon: "🧬" },
  { path: "party", key: "party", icon: "👥" },
  { path: "quests", key: "quests", icon: "📜" },
  { path: "inventory", key: "inventory", icon: "🎒" },
  { path: "journal", key: "journal", icon: "🪶" },
  { path: "codex", key: "codex", icon: "📖" },
] as const;

function tabClass({ isActive }: { isActive: boolean }) {
  return cn(
    "flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors",
    isActive
      ? "bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20"
      : "text-slate-300 hover:bg-slate-800/80 hover:text-amber-200"
  );
}

export default function GameLayout() {
  const { t } = useTranslation();
  const toLocalized = useLocalizedPath();
  const { campaignId } = useParams<{ campaignId: string }>();
  const navigate = useNavigate();
  const hydrated = useGameStore((state) => state.hydrated);
  const campaign = useGameStore((state) => state.campaign);
  const loadCampaignById = useGameStore((state) => state.loadCampaignById);
  const saveStatus = useGameStore((state) => state.saveStatus);
  const saveError = useGameStore((state) => state.saveError);
  const conflict = useGameStore((state) => state.conflict);
  const reloadFromDisk = useGameStore((state) => state.reloadFromDisk);
  const overwriteWithMine = useGameStore((state) => state.overwriteWithMine);
  const saveToSlot = useGameStore((state) => state.saveToSlot);
  const notify = useGameStore((state) => state.notify);

  useEffect(() => {
    if (!campaignId) return;
    if (!hydrated) return;
    if (campaign?.id === campaignId) return;
    const loaded = loadCampaignById(campaignId);
    if (!loaded) navigate(toLocalized("/campaigns"), { replace: true });
  }, [campaignId, campaign?.id, hydrated, loadCampaignById, navigate, toLocalized]);

  if (!campaignId) return <Navigate to={toLocalized("/campaigns")} replace />;
  if (!campaign || campaign.id !== campaignId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0a0a0f] p-6 text-slate-200">
        <div className="space-y-3 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
          <p className="font-cinzel text-sm text-amber-300">Opening your campaign…</p>
          <Link to={toLocalized("/campaigns")} className="text-xs text-slate-400 hover:text-amber-300">
            {t("common.myCampaigns")}
          </Link>
        </div>
      </div>
    );
  }

  const location = campaign.world.locations.find((item) => item.id === campaign.world.currentLocationId);
  const hpMax = effectiveMaxHp(campaign);
  const activeCompanions = campaign.party.activeIds.length;
  const activeQuests = campaign.quests.filter((quest) => quest.status === "active").length;
  const hasScene = Boolean(campaign.activeScene);

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-slate-100">
      <header className="fixed inset-x-0 top-0 z-40 border-b border-amber-500/25 bg-[#0a0a0f]/95 backdrop-blur-md">
        <div className="flex h-16 items-center gap-2 px-2 sm:gap-4 sm:px-4">
          <Link
            to={toLocalized("/")}
            className="flex shrink-0 items-center gap-2 rounded-lg px-2 py-1.5 text-slate-300 hover:bg-slate-800/70 hover:text-amber-300"
            aria-label={t("common.returnToHub")}
          >
            <span aria-hidden="true">⌂</span>
            <span className="hidden text-xs font-semibold sm:inline">{t("nav.hub")}</span>
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate font-cinzel text-sm font-bold text-slate-100 sm:text-base">{campaign.name}</p>
            <p className="truncate text-[10px] text-slate-500">
              {campaign.chapterTitle} · {location?.name ?? "the road"} · Day {campaign.world.day}, {formatTime(campaign.world.hour)}
            </p>
          </div>

          <div className="hidden items-center gap-1.5 md:flex" aria-label="Player resources">
            <div className="min-w-[110px] rounded-lg border border-slate-800 bg-slate-950/80 px-2 py-1.5">
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>HP</span>
                <span className="font-mono text-slate-300">{campaign.player.hp}/{hpMax}</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded bg-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-400"
                  style={{ width: `${Math.max(0, Math.min(100, (campaign.player.hp / Math.max(1, hpMax)) * 100))}%` }}
                />
              </div>
            </div>
            <div className="rounded-lg border border-amber-500/25 bg-amber-500/5 px-2 py-1.5 text-center">
              <p className="text-[9px] uppercase text-slate-500">Level</p>
              <p className="font-mono text-xs font-bold text-amber-200">{campaign.player.level}</p>
            </div>
            <div className="rounded-lg border border-amber-500/25 bg-amber-500/5 px-2 py-1.5 text-center">
              <p className="text-[9px] uppercase text-slate-500">Gold</p>
              <p className="font-mono text-xs font-bold text-amber-200">{formatNumber(campaign.inventory.gold)}</p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/80 px-2 py-1.5 text-center">
              <p className="text-[9px] uppercase text-slate-500">Party</p>
              <p className="font-mono text-xs font-bold text-slate-200">{activeCompanions + 1}/4</p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/80 px-2 py-1.5 text-center">
              <p className="text-[9px] uppercase text-slate-500">Leads</p>
              <p className="font-mono text-xs font-bold text-slate-200">{activeQuests}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                "hidden rounded-lg border px-2 py-1 text-[10px] font-semibold sm:inline-flex",
                saveStatus === "saved" && "border-emerald-500/30 text-emerald-300",
                saveStatus === "saving" && "border-sky-500/30 text-sky-300",
                saveStatus === "idle" && "border-slate-700 text-slate-500",
                (saveStatus === "error" || saveStatus === "conflict") && "border-rose-500/40 text-rose-300"
              )}
              title={saveError}
            >
              {saveStatus === "saved"
                ? "✓ Saved"
                : saveStatus === "saving"
                  ? "Saving…"
                  : saveStatus === "conflict"
                    ? "Save conflict"
                    : saveStatus === "error"
                      ? "Save error"
                      : "Autosave on"}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                const result = saveToSlot("Quick save");
                notify({
                  title: result.success ? "Quick save written" : "Save failed",
                  detail: result.message,
                  tone: result.success ? "success" : "danger",
                });
              }}
              title="Save to a new manual slot"
            >
              💾
            </Button>
            <Link
              to={toLocalized("/settings")}
              className="rounded-lg border border-slate-700 px-2.5 py-2 text-xs text-slate-300 hover:border-amber-500/50 hover:text-amber-200"
              aria-label={t("common.settings")}
            >
              ⚙️
            </Link>
          </div>
        </div>
        <div className="border-t border-slate-800/70 px-2 lg:hidden">
          <div className="flex gap-1 overflow-x-auto py-1.5" role="tablist" aria-label="Game sections">
            {TABS.map((tab) => (
              <NavLink
                key={tab.path}
                to={tab.path}
                className={({ isActive }) =>
                  cn(
                    "relative flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold",
                    isActive ? "bg-amber-400 text-slate-950" : "text-slate-300 hover:bg-slate-800"
                  )
                }
              >
                <span aria-hidden="true">{tab.icon}</span>
                {t(`game.${tab.key}`)}
                {tab.path === "story" && hasScene && (
                  <span className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-emerald-400" aria-label="Active scene" />
                )}
              </NavLink>
            ))}
          </div>
        </div>
      </header>

      <div className="flex pt-[6.6rem] lg:pt-16">
        <aside className="fixed bottom-0 top-16 z-30 hidden w-52 flex-col justify-between border-r border-amber-500/20 bg-slate-950/85 p-3 backdrop-blur-md lg:flex">
          <div>
            <p className="mb-2 px-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">Adventure</p>
            <nav aria-label="Game sections" className="space-y-1">
              {TABS.map((tab) => (
                <NavLink key={tab.path} to={tab.path} className={tabClass}>
                  <span aria-hidden="true">{tab.icon}</span>
                  <span className="flex-1">{t(`game.${tab.key}`)}</span>
                  {tab.path === "story" && hasScene && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />}
                  {tab.path === "quests" && activeQuests > 0 && (
                    <span className="rounded bg-black/20 px-1 text-[9px] font-bold">{activeQuests}</span>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="space-y-2 border-t border-slate-800 pt-3">
            <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5 text-[10px] leading-relaxed text-slate-400">
              <p className="font-semibold text-slate-300">{campaign.world.name}</p>
              <p>{campaign.world.weather} · {campaign.world.season}</p>
              <p className="mt-1">Autosaves after every consequential action.</p>
            </div>
            <Link
              to={toLocalized("/campaigns")}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-800 px-2 py-2 text-xs text-slate-400 hover:border-amber-500/40 hover:text-amber-200"
            >
              🏰 {t("common.myCampaigns")}
            </Link>
          </div>
        </aside>

        <main id="main-content" className="min-h-[calc(100vh-4rem)] w-full min-w-0 px-2 pb-10 pt-3 sm:px-4 lg:ml-52 lg:px-6 lg:pt-5">
          {conflict && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-950/60 p-3 text-xs text-rose-100">
              <div>
                <p className="font-bold">This campaign was saved in another tab.</p>
                <p className="opacity-80">
                  Your unsaved changes are still here. Reload the newer save or overwrite it with this version.
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => reloadFromDisk()}>
                  Load newer
                </Button>
                <Button variant="danger" size="sm" onClick={() => overwriteWithMine()}>
                  Keep mine
                </Button>
              </div>
            </div>
          )}
          {saveStatus === "error" && saveError && (
            <div className="mb-3 rounded-xl border border-rose-500/30 bg-rose-950/40 p-3 text-xs text-rose-200" role="alert">
              {saveError}
            </div>
          )}
          {campaign.status === "completed" && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-100">
              <span>
                This campaign has reached an ending{campaign.ending ? `: ${campaign.ending.title}` : ""}.
              </span>
              <Link to="story" className="font-bold text-amber-300 hover:text-amber-200">
                View the ending →
              </Link>
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}