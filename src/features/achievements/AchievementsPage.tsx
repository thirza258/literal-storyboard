import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import SEO from "../../components/SEO";
import { useLocalizedPath } from "../../i18n/useLocalizedNavigation";
import Panel from "../../components/ui/Panel";
import { ACHIEVEMENTS, evaluateAchievements } from "../../game/data/achievements";
import { useGameStore } from "../../game/state/gameStore";
import { cn } from "../../lib/format";

export default function AchievementsPage() {
  const { t } = useTranslation();
  const toLocalized = useLocalizedPath();
  const campaign = useGameStore((state) => state.campaign);
  const library = useGameStore((state) => state.library);
  const summaries = library.map((entry) => entry.summary);
  const unlocked = new Set(
    campaign
      ? [
          ...campaign.achievements,
          ...evaluateAchievements({ campaign, library: summaries }),
        ]
      : []
  );
  const completed = ACHIEVEMENTS.filter((achievement) => unlocked.has(achievement.id)).length;

  return (
    <div className="space-y-6 ls-fade-in">
      <SEO
        title={t("pagesMeta.achievements.title")}
        description={t("pagesMeta.achievements.description")}
      />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-amber-400">Milestones</p>
          <h1 className="mt-1 font-cinzel text-3xl font-bold text-slate-100 sm:text-4xl">Achievements</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            {campaign
              ? `${completed} of ${ACHIEVEMENTS.length} unlocked in “${campaign.name}”.`
              : "Load or start a campaign to unlock achievements. They are tracked per campaign."}
          </p>
        </div>
        {campaign ? (
          <span className="rounded-xl border border-amber-500/25 bg-amber-500/5 px-3 py-2 text-xs text-amber-200">
            {Math.round((completed / ACHIEVEMENTS.length) * 100)}% complete
          </span>
        ) : (
          <Link
            to={toLocalized("/campaigns")}
            className="rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 hover:border-amber-500/50"
          >
            Open My Campaigns →
          </Link>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ACHIEVEMENTS.map((achievement) => {
          const isUnlocked = unlocked.has(achievement.id);
          return (
            <Panel
              key={achievement.id}
              className={cn(
                "h-full transition-colors",
                isUnlocked ? "border-amber-500/40 bg-amber-500/5" : "opacity-70"
              )}
            >
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-xl",
                    isUnlocked
                      ? "border-amber-400/60 bg-amber-400/15 text-amber-200"
                      : "border-slate-700 bg-slate-900 text-slate-600 grayscale"
                  )}
                  aria-hidden="true"
                >
                  {achievement.icon}
                </span>
                <div className="min-w-0">
                  <p className={cn("font-cinzel text-sm font-bold", isUnlocked ? "text-amber-200" : "text-slate-300")}>
                    {achievement.title}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{achievement.description}</p>
                  <p className={cn("mt-2 text-[10px] font-bold uppercase tracking-wider", isUnlocked ? "text-emerald-300" : "text-slate-600")}>
                    {isUnlocked ? "✓ Unlocked" : "Locked"}
                  </p>
                </div>
              </div>
            </Panel>
          );
        })}
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <Panel title="How achievements work">
          <p className="text-[11px] leading-relaxed text-slate-400">
            Achievements are evaluated deterministically from campaign state after every commit: locations visited,
            relationships, codex entries, chronicle events, possessions, companions, and endings. The AI does not
            award them.
          </p>
        </Panel>
        <Panel title="This campaign">
          <p className="text-[11px] leading-relaxed text-slate-400">
            {campaign
              ? `Level ${campaign.player.level}, ${campaign.world.day} in-world days, ${campaign.chronicle.length} chronicle entries, ${campaign.codex.filter((entry) => !entry.hidden).length} codex entries.`
              : "No campaign loaded."}
          </p>
        </Panel>
        <Panel title="Across your library">
          <p className="text-[11px] leading-relaxed text-slate-400">
            {summaries.length} campaign{summaries.length === 1 ? "" : "s"} in this browser,{" "}
            {summaries.filter((summary) => summary.status === "completed").length} ended. Achievements are stored on
            each campaign snapshot rather than in a central account.
          </p>
        </Panel>
      </div>
    </div>
  );
}