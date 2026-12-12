import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import SEO from "../../components/SEO";
import Button from "../../components/ui/Button";
import Panel from "../../components/ui/Panel";
import ProgressBar from "../../components/ui/ProgressBar";
import { useGameStore } from "../../game/state/gameStore";
import {
  availableQuests,
  getPursuitObjective,
  getQuestTargetLocationId,
  lockedQuests,
  questProgress,
} from "../../game/engine/quests";
import { meetsAllRequirements } from "../../game/engine/requirements";
import { getItem } from "../../game/data/items";
import type { Quest, QuestCategory } from "../../game/domain/types";
import { cn, titleCase } from "../../lib/format";

type Tab = "active" | "available" | "completed" | "failed";

const CATEGORY_ICON: Record<QuestCategory, string> = {
  main: "👑",
  side: "📜",
  companion: "🛡️",
  faction: "🏛️",
  exploration: "🧭",
  investigation: "🔎",
  collection: "🎒",
  survival: "🔥",
  mystery: "🕯️",
  random: "🎲",
};

function rewardLabel(reward: Quest["rewards"][number]): string {
  switch (reward.type) {
    case "xp": return `${reward.amount ?? 0} XP`;
    case "gold": return `${reward.amount ?? 0} gold`;
    case "item": return reward.description ?? getItem(reward.itemId ?? "")?.name ?? "an item";
    case "reputation": return `${(reward.amount ?? 0) >= 0 ? "+" : ""}${reward.amount ?? 0} reputation`;
    case "relationship": return reward.description ?? "a relationship change";
    case "flag": return reward.description ?? "a story flag";
    case "unlock": return reward.description ?? "a new opportunity";
    case "heal": return `heal ${reward.amount ?? 0}`;
    default: return reward.type;
  }
}

export default function QuestsPage() {
  const navigate = useNavigate();
  const campaign = useGameStore((state) => state.campaign);
  const acceptQuest = useGameStore((state) => state.acceptQuest);
  const abandonQuest = useGameStore((state) => state.abandonQuest);
  const trackQuest = useGameStore((state) => state.trackQuest);
  const pursueQuest = useGameStore((state) => state.pursueQuest);
  const seekQuestLead = useGameStore((state) => state.seekQuestLead);
  const busy = useGameStore((state) => state.busy);
  const settings = useGameStore((state) => state.settings);
  const [tab, setTab] = useState<Tab>("active");
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);

  const groups = useMemo(() => {
    if (!campaign) return { active: [], available: [], locked: [], completed: [], failed: [] };
    return {
      active: campaign.quests.filter((quest) => quest.status === "active"),
      available: availableQuests(campaign),
      locked: lockedQuests(campaign),
      completed: campaign.quests.filter((quest) => quest.status === "completed"),
      failed: campaign.quests.filter((quest) => quest.status === "failed"),
    };
  }, [campaign]);

  if (!campaign) return null;
  const tracked = campaign.quests.find((quest) => quest.tracked && quest.status === "active");
  const fallbackQuest = tracked ?? groups.active[0] ?? groups.available[0] ?? groups.completed[0];
  const selected = campaign.quests.find((quest) => quest.id === selectedId) ?? fallbackQuest;
  const list =
    tab === "active"
      ? groups.active
      : tab === "available"
        ? [...groups.available, ...groups.locked]
        : tab === "completed"
          ? groups.completed
          : groups.failed;
  const targetLocation = selected ? campaign.world.locations.find((location) => location.id === getQuestTargetLocationId(campaign, selected)) : undefined;
  const selectedObjective = selected ? getPursuitObjective(selected) : undefined;
  const selectedEligibility = selected
    ? meetsAllRequirements(campaign, selected.prerequisites)
    : { met: true, unmet: [] };
  const mainQuest = campaign.quests.find((quest) => quest.isMain && quest.chapter === campaign.chapter);

  return (
    <div className="space-y-3 ls-fade-in">
      <SEO
        title={`Quests — ${campaign.name}`}
        description={`Active, available, completed, and failed quests for ${campaign.name}, including the main storyline and companion quests.`}
      />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-amber-400">Quest journal</p>
          <h1 className="font-cinzel text-2xl font-bold text-slate-100 sm:text-3xl">Leads & obligations</h1>
          <p className="text-xs text-slate-400">
            {groups.active.length} active · {groups.available.length} available · {groups.completed.length} completed · {groups.failed.length} failed
          </p>
        </div>
        <Button variant="gold" size="sm" onClick={() => void seekQuestLead()} disabled={busy}>
          {busy ? "Listening for leads…" : "✦ Seek a new lead"}
        </Button>
      </div>

      {mainQuest && (
        <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-slate-950 to-slate-950 p-3.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400">{campaign.chapterTitle}</p>
              <h2 className="mt-0.5 font-cinzel text-lg font-bold text-slate-100">{mainQuest.title}</h2>
              <p className="mt-1 max-w-2xl text-xs text-slate-400">{mainQuest.description}</p>
            </div>
            <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-300">
              {mainQuest.status}
            </span>
          </div>
          <ProgressBar className="mt-3" value={questProgress(mainQuest)} max={100} label="Main quest" valueLabel={`${questProgress(mainQuest)}%`} />
        </div>
      )}

      <div className="grid gap-3 lg:grid-cols-[340px_minmax(0,1fr)]">
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Quest status">
            {(
              [
                ["active", "Active", groups.active.length],
                ["available", "Available", groups.available.length + groups.locked.length],
                ["completed", "Completed", groups.completed.length],
                ["failed", "Failed", groups.failed.length],
              ] as [Tab, string, number][]
            ).map(([id, label, count]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[11px] font-semibold",
                  tab === id
                    ? "border-amber-400 bg-amber-400/15 text-amber-200"
                    : "border-slate-700 text-slate-400 hover:border-slate-500"
                )}
              >
                {label} <span className="opacity-70">{count}</span>
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            {list.length === 0 && (
              <Panel>
                <p className="text-xs text-slate-400">
                  {tab === "active"
                    ? "No active quests. Check available leads or seek a new one."
                    : tab === "available"
                      ? "No available quests right now. Talk to people and explore."
                      : `No ${tab} quests.`}
                </p>
              </Panel>
            )}
            {list.map((quest) => {
              const isLocked = quest.status === "locked" || (quest.status === "available" && !meetsAllRequirements(campaign, quest.prerequisites).met);
              return (
                <button
                  key={quest.id}
                  type="button"
                  data-testid="quest-item"
                  onClick={() => setSelectedId(quest.id)}
                  className={cn(
                    "w-full rounded-xl border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400",
                    selected?.id === quest.id
                      ? "border-amber-400/70 bg-amber-500/10"
                      : "border-slate-800 bg-slate-950/60 hover:border-slate-600",
                    isLocked && "opacity-65"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-slate-100">
                      <span className="mr-1">{CATEGORY_ICON[quest.category]}</span>
                      {quest.title}
                    </p>
                    {quest.tracked && <span className="text-[9px] font-bold uppercase text-emerald-300">Tracked</span>}
                  </div>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    {titleCase(quest.category)} · {quest.status} · {questProgress(quest)}%
                  </p>
                  <ProgressBar className="mt-1" value={questProgress(quest)} max={100} height="sm" tone={quest.isMain ? "amber" : "emerald"} />
                </button>
              );
            })}
          </div>
        </div>

        <div>
          {!selected ? (
            <Panel className="flex min-h-[260px] items-center justify-center">
              <p className="text-sm text-slate-400">Select a quest to see its objectives, rewards, and next step.</p>
            </Panel>
          ) : (
            <Panel
              title={
                <span>
                  {CATEGORY_ICON[selected.category]} {selected.title}
                </span>
              }
              subtitle={`${titleCase(selected.category)} · ${selected.status}${selected.chapter ? ` · Chapter ${selected.chapter}` : ""}`}
              actions={
                <div className="flex flex-wrap gap-1.5">
                  {selected.status === "active" && !selected.tracked && (
                    <Button variant="ghost" size="sm" onClick={() => trackQuest(selected.id)}>
                      Track
                    </Button>
                  )}
                  {selected.status === "active" && (
                    <Button
                      variant="gold"
                      size="sm"
                      onClick={() => {
                        if (pursueQuest(selected.id)) navigate(`/play/${campaign.id}/story`);
                      }}
                    >
                      Pursue
                    </Button>
                  )}
                  {selected.status === "available" && (
                    <Button
                      variant="gold"
                      size="sm"
                      disabled={!selectedEligibility.met}
                      title={selectedEligibility.unmet.map((item) => item.reason).join(" · ")}
                      onClick={() => acceptQuest(selected.id)}
                    >
                      Accept quest
                    </Button>
                  )}
                  {selected.status === "active" && !selected.isMain && (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        if (window.confirm(`Abandon “${selected.title}”? This will mark the quest as failed.`)) {
                          abandonQuest(selected.id);
                        }
                      }}
                    >
                      Abandon
                    </Button>
                  )}
                </div>
              }
            >
              <p className="text-sm leading-relaxed text-slate-300">{selected.description}</p>

              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-2.5">
                  <p className="text-[9px] uppercase text-slate-500">Giver</p>
                  <p className="truncate text-xs font-semibold text-slate-200">
                    {selected.giverNpcId
                      ? campaign.npcs.find((npc) => npc.id === selected.giverNpcId)?.name ?? "Unknown"
                      : "Unattributed"}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-2.5">
                  <p className="text-[9px] uppercase text-slate-500">Target location</p>
                  <p className="truncate text-xs font-semibold text-slate-200">
                    {targetLocation ? (targetLocation.discovered ? targetLocation.name : "Uncharted") : "Roaming"}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-2.5">
                  <p className="text-[9px] uppercase text-slate-500">Progress</p>
                  <p className="text-xs font-semibold text-slate-200">{questProgress(selected)}%</p>
                </div>
              </div>

              {selectedObjective && (
                <div className="mt-3 rounded-xl border border-amber-500/25 bg-amber-500/5 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Next step</p>
                  <p className="mt-0.5 text-sm font-semibold text-amber-100">{selectedObjective.description}</p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    {targetLocation
                      ? `${targetLocation.name} · danger ${targetLocation.dangerLevel}/10 · recommended level ${targetLocation.recommendedLevel}`
                      : "The next step will resolve through the world."}
                    {targetLocation && targetLocation.id !== campaign.world.currentLocationId && (
                      <>
                        {" · "}
                        <Link to={`/play/${campaign.id}/world`} className="font-semibold text-amber-400 hover:text-amber-300">
                          Travel there →
                        </Link>
                      </>
                    )}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        if (pursueQuest(selected.id)) navigate(`/play/${campaign.id}/story`);
                      }}
                    >
                      {targetLocation && targetLocation.id !== campaign.world.currentLocationId ? "Check route" : "Pursue objective"}
                    </Button>
                  </div>
                </div>
              )}

              <div className="mt-3">
                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">Objectives</p>
                <ul className="space-y-1.5">
                  {selected.objectives.map((objective) => {
                    const complete = objective.progress >= objective.required;
                    return (
                      <li key={objective.id} className="rounded-lg border border-slate-800 bg-slate-900/40 p-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <p className={cn("text-xs", complete ? "text-emerald-300 line-through" : "text-slate-200")}>
                            {complete ? "✓" : "○"} {objective.description}
                            {objective.optional ? " (optional)" : ""}
                          </p>
                          <span className="shrink-0 font-mono text-[10px] text-slate-500">
                            {Math.min(objective.progress, objective.required)}/{objective.required}
                          </span>
                        </div>
                        <ProgressBar className="mt-1" value={objective.progress} max={objective.required} height="sm" tone={complete ? "emerald" : "amber"} />
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Rewards</p>
                  <ul className="mt-1 space-y-0.5 text-[11px] text-slate-300">
                    {selected.rewards.map((reward, index) => (
                      <li key={index}>· {rewardLabel(reward)}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Prerequisites</p>
                  {selected.prerequisites.length === 0 ? (
                    <p className="mt-1 text-[11px] text-slate-400">None.</p>
                  ) : (
                    <ul className="mt-1 space-y-0.5 text-[11px] text-slate-300">
                      {selected.prerequisites.map((requirement, index) => (
                        <li key={index}>· {requirement.description ?? requirement.type}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {selected.branches.length > 0 && (
                <div className="mt-3 rounded-xl border border-slate-800 bg-slate-900/40 p-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Possible decisions</p>
                  <ul className="mt-1 space-y-1 text-[11px] text-slate-400">
                    {selected.branches.map((branch) => (
                      <li key={branch.id}>· {branch.label}{branch.description ? ` — ${branch.description}` : ""}</li>
                    ))}
                  </ul>
                </div>
              )}

              {settings.showHints && selected.hints.length > 0 && (
                <div className="mt-3 rounded-xl border border-sky-500/20 bg-sky-950/20 p-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-sky-400">Hints</p>
                  <ul className="mt-1 space-y-0.5 text-[11px] text-sky-100/80">
                    {selected.hints.map((hint) => (
                      <li key={hint}>· {hint}</li>
                    ))}
                  </ul>
                </div>
              )}

              {selected.journal.length > 0 && (
                <details className="mt-3 rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
                  <summary className="cursor-pointer text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Quest journal ({selected.journal.length})
                  </summary>
                  <ul className="mt-1 space-y-0.5 text-[11px] text-slate-400">
                    {selected.journal.map((entry, index) => (
                      <li key={index}>· {entry}</li>
                    ))}
                  </ul>
                </details>
              )}

              {selected.failureConditions.length > 0 && (
                <p className="mt-3 text-[10px] text-rose-300/80">
                  This quest can fail if its conditions are lost. Check the journal for details.
                </p>
              )}
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}