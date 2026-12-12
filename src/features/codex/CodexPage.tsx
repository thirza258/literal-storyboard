import { useMemo, useState } from "react";
import SEO from "../../components/SEO";
import Button from "../../components/ui/Button";
import Panel from "../../components/ui/Panel";
import { useGameStore } from "../../game/state/gameStore";
import { getItem } from "../../game/data/items";
import type { CodexCategory } from "../../game/domain/types";
import { cn, formatDate, titleCase } from "../../lib/format";

const CATEGORIES: { id: CodexCategory; label: string; icon: string }[] = [
  { id: "characters", label: "Characters", icon: "👤" },
  { id: "companions", label: "Companions", icon: "🛡️" },
  { id: "factions", label: "Factions", icon: "🏛️" },
  { id: "regions", label: "Regions", icon: "🗺️" },
  { id: "locations", label: "Locations", icon: "📍" },
  { id: "creatures", label: "Creatures", icon: "🐉" },
  { id: "artifacts", label: "Artifacts", icon: "✨" },
  { id: "history", label: "History", icon: "📜" },
  { id: "lore", label: "Lore", icon: "🕯️" },
  { id: "quests", label: "Quests", icon: "📖" },
];

export default function CodexPage() {
  const campaign = useGameStore((state) => state.campaign);
  const askWorldAgent = useGameStore((state) => state.askWorldAgent);
  const busy = useGameStore((state) => state.busy);
  const [category, setCategory] = useState<CodexCategory>("characters");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | undefined>();

  const visible = useMemo(
    () => (campaign ? campaign.codex.filter((entry) => !entry.hidden) : []),
    [campaign]
  );
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return visible
      .filter((entry) => entry.category === category)
      .filter(
        (entry) =>
          !query ||
          entry.title.toLowerCase().includes(query) ||
          entry.summary.toLowerCase().includes(query) ||
          entry.body.toLowerCase().includes(query)
      )
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [visible, category, search]);

  if (!campaign) return null;
  const activeId = filtered.some((entry) => entry.id === selectedId)
    ? selectedId
    : filtered[0]?.id;
  const selected = visible.find((entry) => entry.id === activeId);
  const totalVisible = visible.length;
  const totalEntries = campaign.codex.length;
  const hiddenCount = totalEntries - totalVisible;

  const relatedNames = (ids: string[]): string[] =>
    ids
      .map((id) => {
        const npc = campaign.npcs.find((item) => item.id === id);
        if (npc) return npc.name;
        const location = campaign.world.locations.find((item) => item.id === id);
        if (location) return location.name;
        const faction = campaign.factions.find((item) => item.id === id);
        if (faction) return faction.name;
        const quest = campaign.quests.find((item) => item.id === id);
        if (quest) return quest.title;
        const item = getItem(id);
        if (item) return item.name;
        const region = campaign.world.regions.find((item) => item.id === id);
        if (region) return region.name;
        return undefined;
      })
      .filter((name): name is string => Boolean(name));

  return (
    <div className="space-y-3 ls-fade-in">
      <SEO
        title={`Codex — ${campaign.name}`}
        description={`Living codex of characters, factions, locations, creatures, artifacts, history, and discovered lore in ${campaign.name}.`}
      />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-amber-400">Living codex</p>
          <h1 className="font-cinzel text-2xl font-bold text-slate-100 sm:text-3xl">What you know</h1>
          <p className="text-xs text-slate-400">
            {totalVisible} of {totalEntries} entries revealed · {hiddenCount} still hidden
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void askWorldAgent()} disabled={busy}>
          {busy ? "Researching…" : "🕯️ Ask the World Agent for a legend"}
        </Button>
      </div>

      <div className="grid gap-3 lg:grid-cols-[230px_minmax(0,1fr)]">
        <aside className="space-y-2">
          <Panel title="Sections" subtitle="Entries reveal progressively through discovery, dialogue, and research.">
            <div className="space-y-1">
              {CATEGORIES.map((item) => {
                const count = visible.filter((entry) => entry.category === item.id).length;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCategory(item.id)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400",
                      category === item.id
                        ? "bg-amber-400 text-slate-950"
                        : "text-slate-300 hover:bg-slate-800/70"
                    )}
                  >
                    <span>
                      <span className="mr-1.5" aria-hidden="true">{item.icon}</span>
                      {item.label}
                    </span>
                    <span className={cn("font-mono text-[10px]", category === item.id ? "text-slate-800" : "text-slate-500")}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </Panel>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-[10px] leading-relaxed text-slate-500">
            Secrets remain hidden until the engine confirms the player learned them. AI lore is validated against
            canonical entity references before it becomes a codex entry.
          </div>
        </aside>

        <div className="grid gap-3 xl:grid-cols-[300px_minmax(0,1fr)]">
          <Panel
            title={CATEGORIES.find((item) => item.id === category)?.label ?? "Codex"}
            actions={
              <label className="flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-1.5 py-1">
                <span className="text-[10px] text-slate-500" aria-hidden="true">🔎</span>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search…"
                  aria-label="Search codex"
                  className="w-24 bg-transparent text-[11px] text-slate-200 placeholder:text-slate-600 focus:outline-none"
                />
              </label>
            }
          >
            {filtered.length === 0 ? (
              <p className="rounded-lg border border-slate-800 bg-slate-900/40 p-3 text-xs text-slate-400">
                No revealed entries in this section yet. Explore, talk to people, investigate ruins, or ask the World Agent.
              </p>
            ) : (
              <ul className="max-h-[60vh] space-y-1 overflow-y-auto pr-1">
                {filtered.map((entry) => (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(entry.id)}
                      className={cn(
                        "w-full rounded-lg border p-2 text-left transition-colors",
                        activeId === entry.id
                          ? "border-amber-400/70 bg-amber-500/10"
                          : "border-slate-800 bg-slate-900/40 hover:border-slate-600"
                      )}
                    >
                      <p className="text-xs font-semibold text-slate-100">{entry.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-[10px] leading-relaxed text-slate-400">{entry.summary}</p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title={selected?.title ?? "Codex entry"} subtitle={selected ? `${titleCase(selected.category)} · discovered ${formatDate(selected.discoveredAt)}` : undefined}>
            {selected ? (
              <div className="space-y-3">
                <p className="text-sm leading-relaxed text-slate-300">{selected.body}</p>
                {selected.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {selected.tags.map((tag) => (
                      <span key={tag} className="rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[9px] text-slate-400">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                {relatedNames(selected.relatedIds).length > 0 && (
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Related entities</p>
                    <p className="mt-1 text-[11px] text-slate-400">{relatedNames(selected.relatedIds).join(" · ")}</p>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-400">Select an entry to read it.</p>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}