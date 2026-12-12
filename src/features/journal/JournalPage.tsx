import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import SEO from "../../components/SEO";
import Button from "../../components/ui/Button";
import Panel from "../../components/ui/Panel";
import { useGameStore } from "../../game/state/gameStore";
import { getPursuitObjective } from "../../game/engine/quests";
import type { ChronicleCategory } from "../../game/domain/types";
import { cn, formatDate, formatDuration, titleCase } from "../../lib/format";

const CATEGORIES: { id: ChronicleCategory | "all"; label: string }[] = [
  { id: "all", label: "Everything" },
  { id: "decision", label: "Decisions" },
  { id: "quest", label: "Quests" },
  { id: "character", label: "Characters" },
  { id: "faction", label: "Factions" },
  { id: "discovery", label: "Discoveries" },
  { id: "battle", label: "Battles" },
  { id: "relationship", label: "Relationships" },
  { id: "milestone", label: "Milestones" },
  { id: "world", label: "World" },
];

export default function JournalPage() {
  const campaign = useGameStore((state) => state.campaign);
  const refreshSummary = useGameStore((state) => state.refreshSummary);
  const saveToSlot = useGameStore((state) => state.saveToSlot);
  const exportCampaignById = useGameStore((state) => state.exportCampaignById);
  const busy = useGameStore((state) => state.busy);
  const saveStatus = useGameStore((state) => state.saveStatus);
  const [category, setCategory] = useState<ChronicleCategory | "all">("all");
  const [search, setSearch] = useState("");
  const [saveMessage, setSaveMessage] = useState("");

  const entries = useMemo(() => {
    if (!campaign) return [];
    const query = search.trim().toLowerCase();
    return [...campaign.chronicle]
      .filter((entry) => category === "all" || entry.category === category)
      .filter(
        (entry) =>
          !query ||
          entry.title.toLowerCase().includes(query) ||
          entry.description.toLowerCase().includes(query) ||
          entry.participants.join(" ").toLowerCase().includes(query)
      )
      .sort((a, b) => b.day - a.day || b.hour - a.hour || b.createdAt.localeCompare(a.createdAt));
  }, [campaign, category, search]);

  if (!campaign) return null;
  const activeQuests = campaign.quests.filter((quest) => quest.status === "active");
  const companions = campaign.npcs.filter((npc) => npc.companion?.recruited);
  const notes = campaign.world.locations.filter((location) => location.notes.trim().length > 0);
  const mainQuest = campaign.quests.find((quest) => quest.isMain && quest.status === "active") ?? campaign.quests.find((quest) => quest.isMain);
  const mainObjective = mainQuest ? getPursuitObjective(mainQuest) : undefined;

  return (
    <div className="space-y-3 ls-fade-in">
      <SEO
        title={`Journal — ${campaign.name}`}
        description={`World chronicle, campaign summary, decisions, faction standings, and map notes for ${campaign.name}.`}
      />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-amber-400">World chronicle</p>
          <h1 className="font-cinzel text-2xl font-bold text-slate-100 sm:text-3xl">{campaign.name}</h1>
          <p className="text-xs text-slate-400">
            {campaign.chapterTitle} · Day {campaign.world.day} · {formatDuration(campaign.playTimeSeconds)} played · {campaign.chronicle.length} entries
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => void refreshSummary()} disabled={busy}>
            {busy ? "Writing…" : "✦ Refresh summary"}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              const result = saveToSlot("Journal save");
              setSaveMessage(result.message);
            }}
          >
            💾 Save now
          </Button>
          <Button variant="ghost" size="sm" onClick={() => exportCampaignById(campaign.id)}>
            Export
          </Button>
        </div>
      </div>

      {saveMessage && (
        <p className="rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-xs text-slate-300" role="status">
          {saveMessage} · Save state: {saveStatus}
        </p>
      )}

      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-3">
          <Panel title="Campaign summary" subtitle="Compact memory used to keep long campaigns coherent. You can ask the Narrative Director to rewrite it.">
            <p className="text-sm leading-relaxed text-slate-300">{campaign.summary}</p>
            {mainQuest && (
              <div className="mt-3 rounded-xl border border-amber-500/25 bg-amber-500/5 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Main objective</p>
                <p className="mt-0.5 text-sm font-semibold text-amber-100">{mainQuest.title}</p>
                <p className="text-xs text-slate-400">{mainObjective?.description ?? "The main story is resolved."}</p>
              </div>
            )}
            <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
              <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-2">
                <p className="text-[9px] uppercase text-slate-500">Level</p>
                <p className="font-bold text-slate-100">{campaign.player.level}</p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-2">
                <p className="text-[9px] uppercase text-slate-500">Active leads</p>
                <p className="font-bold text-slate-100">{activeQuests.length}</p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-2">
                <p className="text-[9px] uppercase text-slate-500">Companions</p>
                <p className="font-bold text-slate-100">{companions.length}</p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-2">
                <p className="text-[9px] uppercase text-slate-500">World</p>
                <p className="font-bold text-slate-100">{campaign.world.worldFlags.warInTheRealm ? "At war" : "Uneasy peace"}</p>
              </div>
            </div>
          </Panel>

          <Panel
            title="Chronicle"
            subtitle="Significant decisions, quests, battles, discoveries, and world changes. Newest first."
            actions={
              <label className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5">
                <span className="text-xs text-slate-500" aria-hidden="true">🔎</span>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search the chronicle…"
                  aria-label="Search chronicle"
                  className="w-36 bg-transparent text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none sm:w-48"
                />
              </label>
            }
          >
            <div className="mb-3 flex gap-1 overflow-x-auto pb-1" role="tablist" aria-label="Chronicle categories">
              {CATEGORIES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={category === item.id}
                  onClick={() => setCategory(item.id)}
                  className={cn(
                    "shrink-0 rounded-full border px-2 py-1 text-[10px] font-semibold",
                    category === item.id
                      ? "border-amber-400 bg-amber-400/15 text-amber-200"
                      : "border-slate-700 text-slate-400 hover:border-slate-500"
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {entries.length === 0 ? (
              <p className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 text-sm text-slate-400">
                No matching chronicle entries yet.
              </p>
            ) : (
              <ol className="space-y-2">
                {entries.map((entry) => (
                  <li key={entry.id} className="relative rounded-xl border border-slate-800 bg-slate-900/40 p-3 pl-4">
                    <span
                      className={cn(
                        "absolute inset-y-3 left-0 w-0.5 rounded",
                        entry.importance >= 4 ? "bg-amber-400" : "bg-slate-700"
                      )}
                      aria-hidden="true"
                    />
                    <div className="flex flex-wrap items-center gap-2 text-[10px]">
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 uppercase tracking-wider text-slate-400">
                        {titleCase(entry.category)}
                      </span>
                      <span className="text-slate-500">Day {entry.day}, {entry.hour}:00</span>
                      {entry.locationId && (
                        <span className="text-slate-500">
                          {campaign.world.locations.find((location) => location.id === entry.locationId)?.name}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-100">{entry.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{entry.description}</p>
                    {entry.consequences && <p className="mt-1 text-[10px] text-slate-500">{entry.consequences}</p>}
                    {entry.participants.length > 0 && (
                      <p className="mt-1 text-[10px] text-slate-500">Participants: {entry.participants.join(", ")}</p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </div>

        <aside className="space-y-3">
          <Panel title="World condition">
            <p className="text-sm text-slate-200">{campaign.world.worldFlags.warInTheRealm ? "Open conflict" : "Uneasy peace"}</p>
            <p className="mt-1 text-[11px] text-slate-400">
              {campaign.world.weather} in {campaign.world.name}. Season: {campaign.world.season}.
            </p>
            <div className="mt-3 space-y-1.5">
              {campaign.factions
                .filter((faction) => faction.discovered)
                .map((faction) => (
                  <div key={faction.id} className="rounded-lg border border-slate-800 bg-slate-900/40 p-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[11px] font-semibold text-slate-200">{faction.name}</p>
                      <span
                        className={cn(
                          "font-mono text-[10px]",
                          faction.playerReputation >= 20
                            ? "text-emerald-300"
                            : faction.playerReputation <= -20
                              ? "text-rose-300"
                              : "text-slate-400"
                        )}
                      >
                        {faction.playerReputation >= 0 ? "+" : ""}{faction.playerReputation}
                      </span>
                    </div>
                    <p className="text-[9px] text-slate-500">Power {faction.power}/100 · {faction.type.replace(/-/g, " ")}</p>
                  </div>
                ))}
            </div>
          </Panel>

          <Panel title="Open leads">
            {activeQuests.length === 0 ? (
              <p className="text-xs text-slate-400">No active quests.</p>
            ) : (
              <ul className="space-y-1.5">
                {activeQuests.map((quest) => (
                  <li key={quest.id} className="rounded-lg border border-slate-800 bg-slate-900/40 p-2">
                    <p className="text-[11px] font-semibold text-slate-200">{quest.title}</p>
                    <p className="text-[10px] text-slate-500">{getPursuitObjective(quest)?.description ?? "Resolved"}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Map notes">
            {notes.length === 0 ? (
              <p className="text-xs text-slate-400">No personal map notes yet. Add notes in a location panel.</p>
            ) : (
              <ul className="space-y-1.5">
                {notes.map((location) => (
                  <li key={location.id} className="rounded-lg border border-slate-800 bg-slate-900/40 p-2">
                    <p className="text-[11px] font-semibold text-slate-200">{location.name}</p>
                    <p className="text-[10px] leading-relaxed text-slate-400">{location.notes}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Save health">
            <p className="text-[11px] leading-relaxed text-slate-400">
              Autosave runs after every consequential action. The primary snapshot is backed up automatically, and a checkpoint is written every twelve commits. Manual slots live under My Campaigns.
            </p>
            <div className="mt-2 space-y-1 text-[10px] text-slate-500">
              <p>Save status: <span className="text-slate-300">{saveStatus}</span></p>
              <p>Last played: {formatDate(campaign.lastPlayedAt)}</p>
              <p>Revision: {campaign.revision}</p>
            </div>
            <Link to="/campaigns" className="mt-2 inline-block text-[11px] font-semibold text-amber-400 hover:text-amber-300">
              Manage save slots →
            </Link>
          </Panel>
        </aside>
      </div>
    </div>
  );
}