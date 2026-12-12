import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import SEO from "../../components/SEO";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import Panel from "../../components/ui/Panel";
import WorldMap from "../../components/map/WorldMap";
import { useGameStore } from "../../game/state/gameStore";
import { getLocationActivities } from "../../game/engine/activities";
import { findTravelPath } from "../../game/engine/travel";
import { npcsAtLocation, relationshipTone } from "../../game/engine/companions";
import { itemName } from "../../game/engine/quests";
import { sellPrice } from "../../game/engine/inventory";
import { canCraft, currentStations } from "../../game/engine/crafting";
import { RECIPES, STATION_LABEL } from "../../game/data/recipes";
import { THEMES } from "../../game/data/themes";
import { getItem, describeItemEffects, rarityColour } from "../../game/data/items";
import { formatTime, timeOfDay } from "../../game/engine/core";
import { cn, titleCase } from "../../lib/format";

const DICE = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];

function toneClasses(tone: "hostile" | "wary" | "neutral" | "friendly" | "loyal") {
  return {
    hostile: "border-rose-500/40 text-rose-300",
    wary: "border-amber-500/40 text-amber-300",
    neutral: "border-slate-600 text-slate-300",
    friendly: "border-emerald-500/40 text-emerald-300",
    loyal: "border-sky-500/40 text-sky-300",
  }[tone];
}

export default function WorldPage() {
  const navigate = useNavigate();
  const campaign = useGameStore((state) => state.campaign);
  const startActivity = useGameStore((state) => state.startActivity);
  const travel = useGameStore((state) => state.travel);
  const rest = useGameStore((state) => state.rest);
  const buyItem = useGameStore((state) => state.buyItem);
  const sellItem = useGameStore((state) => state.sellItem);
  const craftRecipe = useGameStore((state) => state.craftRecipe);
  const pursueQuest = useGameStore((state) => state.pursueQuest);
  const setLocationNote = useGameStore((state) => state.setLocationNote);
  const classicRoll = useGameStore((state) => state.classicRoll);

  const [selectedId, setSelectedId] = useState(campaign?.world.currentLocationId ?? "");
  const [shopOpen, setShopOpen] = useState(false);
  const [craftOpen, setCraftOpen] = useState(false);
  const [shopTab, setShopTab] = useState<"buy" | "sell">("buy");
  const [notesDraft, setNotesDraft] = useState<{ locationId: string; text: string } | null>(null);
  const [rolling, setRolling] = useState(false);
  const [diceFace, setDiceFace] = useState(1);
  const rollTimer = useRef<number | null>(null);

  const location = campaign?.world.locations.find((item) => item.id === campaign.world.currentLocationId);
  const selectedLocation = campaign?.world.locations.find((item) => item.id === selectedId);
  const selected = selectedLocation ?? location;
  const notes = notesDraft && notesDraft.locationId === selected?.id ? notesDraft.text : selected?.notes ?? "";

  useEffect(() => {
    return () => {
      if (rollTimer.current) window.clearInterval(rollTimer.current);
    };
  }, []);

  const activities = useMemo(() => {
    if (!campaign || !location || selected?.id !== location.id) return [];
    return getLocationActivities(campaign, location);
  }, [campaign, location, selected?.id]);

  const trackedQuest = campaign?.quests.find((quest) => quest.tracked && quest.status === "active");
  const trackedObjective = trackedQuest?.objectives.find((objective) => objective.progress < objective.required);
  const region = campaign?.world.regions.find((item) => item.id === selected?.regionId);
  const faction = campaign?.factions.find((item) => item.id === selected?.controllingFactionId);
  const shop = campaign?.world.shops.find((item) => item.locationId === campaign.world.currentLocationId);
  const npcs = campaign && location ? npcsAtLocation(campaign, location.id) : [];
  const theme = campaign ? THEMES[campaign.theme] : THEMES["high-fantasy"];
  const recent = campaign ? [...campaign.chronicle].slice(-4).reverse() : [];

  if (!campaign || !selected || !location) {
    return <p className="text-sm text-slate-400">This campaign could not be loaded.</p>;
  }

  const isCurrent = selected.id === campaign.world.currentLocationId;
  const route = isCurrent ? [location.id] : findTravelPath(campaign, selected.id);
  const directlyConnected = route?.length === 2;
  const hasRoute = Boolean(route && route.length > 1);
  const currentFaction = campaign.factions.find((item) => item.id === location.controllingFactionId);
  const currentShop = shop;

  const handleTravel = (fast = false) => {
    const arrived = travel(selected.id, fast);
    if (arrived) {
      setSelectedId(selected.id);
      setShopOpen(false);
      setCraftOpen(false);
      const state = useGameStore.getState();
      if (state.campaign?.activeScene) navigate(`/play/${campaign.id}/story`);
    }
  };

  const handleActivity = (activityId: string, kind: string) => {
    if (kind === "shop") {
      setShopTab("buy");
      setShopOpen(true);
      return;
    }
    if (kind === "craft") {
      setCraftOpen(true);
      return;
    }
    if (kind === "quests") {
      navigate(`/play/${campaign.id}/quests`);
      return;
    }
    if (kind === "rest") {
      rest();
      return;
    }
    if (kind === "travel") {
      setSelectedId(location.id);
      return;
    }
    if (kind === "training" || kind === "scene") {
      if (startActivity(activityId)) navigate(`/play/${campaign.id}/story`);
      return;
    }
  };

  const handleClassicRoll = () => {
    if (rolling || !campaign.classic) return;
    const steps = Math.floor(Math.random() * 6) + 1;
    setRolling(true);
    rollTimer.current = window.setInterval(() => {
      setDiceFace(Math.floor(Math.random() * 6) + 1);
    }, 70);
    window.setTimeout(() => {
      if (rollTimer.current) window.clearInterval(rollTimer.current);
      setDiceFace(steps);
      setRolling(false);
      const moved = classicRoll(steps);
      if (moved) navigate(`/play/${campaign.id}/story`);
    }, 520);
  };

  return (
    <div className="space-y-3 ls-fade-in">
      <SEO
        title={`${campaign.name} — World Map`}
        description={`Explore ${campaign.world.name} at ${location.name}. Day ${campaign.world.day}, ${campaign.world.weather}.`}
      />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-amber-400">The world map</p>
          <h1 className="font-cinzel text-xl font-bold text-slate-100 sm:text-2xl">{campaign.world.name}</h1>
          <p className="text-xs text-slate-400">
            Day {campaign.world.day}, {formatTime(campaign.world.hour)} · {campaign.world.weather} · {timeOfDay(campaign.world.hour)} ·{" "}
            {campaign.world.regions.filter((item) => item.discovered).length}/{campaign.world.regions.length} regions known
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="rounded-lg border border-slate-800 bg-slate-950/70 px-2 py-1 text-slate-400">
            {campaign.world.locations.filter((item) => item.discovered).length}/{campaign.world.locations.length} locations discovered
          </span>
          {currentFaction && (
            <span className="rounded-lg border border-slate-800 bg-slate-950/70 px-2 py-1 text-slate-400">
              Controlled by {currentFaction.name}
            </span>
          )}
        </div>
      </div>

      {campaign.activeScene && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-100">
          <span>
            A scene is waiting: <strong>{campaign.activeScene.blueprint.title}</strong>
          </span>
          <Button variant="gold" size="sm" onClick={() => navigate(`/play/${campaign.id}/story`)}>
            Resume scene →
          </Button>
        </div>
      )}

      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-3">
          <WorldMap campaign={campaign} selectedId={selected.id} onSelect={setSelectedId} />

          {campaign.mode === "classic" && campaign.classic && (
            <Panel title="Classic Journey" subtitle="Roll the old dice, travel the route, and let your answers decide who stands with you.">
              <div className="flex flex-wrap items-center gap-4">
                <div className={cn("text-5xl leading-none", rolling && "ls-dice-rolling")} aria-live="polite" aria-label={`Dice showing ${diceFace}`}>
                  {DICE[diceFace - 1]}
                </div>
                <Button variant="gold" onClick={handleClassicRoll} disabled={rolling}>
                  {rolling ? "Rolling…" : "🎲 Roll the dice"}
                </Button>
                <div className="flex gap-4 text-xs">
                  <span className="text-emerald-300">🤝 Allies: {campaign.classic.allies}</span>
                  <span className="text-rose-300">⚔️ Enemies: {campaign.classic.enemies}</span>
                  <span className="text-slate-400">Win margin ±{campaign.classic.winMargin}</span>
                </div>
              </div>
              <div className="mt-4 flex gap-1 overflow-x-auto pb-1">
                {campaign.classic.routeLocationIds.map((id, index) => {
                  const stop = campaign.world.locations.find((item) => item.id === id);
                  if (!stop) return null;
                  const isHere = index === campaign.classic?.position;
                  return (
                    <div key={id} className="flex shrink-0 items-center gap-1">
                      <span
                        className={cn(
                          "rounded-full border px-2 py-1 text-[10px]",
                          isHere
                            ? "border-yellow-300 bg-yellow-300 font-bold text-slate-950"
                            : stop.discovered
                              ? "border-slate-700 text-slate-300"
                              : "border-slate-800 text-slate-600"
                        )}
                        title={stop.discovered ? stop.name : "Undiscovered"}
                      >
                        {index + 1}. {stop.discovered ? stop.name : "???"}
                      </span>
                      {index < (campaign.classic?.routeLocationIds.length ?? 0) - 1 && <span className="text-slate-700">›</span>}
                    </div>
                  );
                })}
              </div>
            </Panel>
          )}

          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <p className="text-[10px] uppercase tracking-wider text-slate-500">Tracked quest</p>
              {trackedQuest ? (
                <>
                  <p className="mt-1 text-sm font-bold text-amber-200">{trackedQuest.title}</p>
                  <p className="mt-0.5 text-xs text-slate-400">{trackedObjective?.description ?? "Ready to resolve."}</p>
                  <div className="mt-2 flex gap-2">
                    <Button variant="ghost" size="sm" onClick={() => navigate(`/play/${campaign.id}/quests`)}>
                      Quest journal
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        if (pursueQuest(trackedQuest.id)) navigate(`/play/${campaign.id}/story`);
                      }}
                    >
                      Pursue
                    </Button>
                  </div>
                </>
              ) : (
                <p className="mt-1 text-xs text-slate-400">
                  No tracked quest. Open the quest journal to accept or track one.
                </p>
              )}
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
              <p className="text-[10px] uppercase tracking-wider text-slate-500">World condition</p>
              <p className="mt-1 text-sm font-bold text-slate-100">
                {campaign.world.worldFlags.warInTheRealm ? "Open conflict between factions" : "Uneasy peace"}
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                {campaign.world.weather}. {theme.tagline}.
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {campaign.factions
                  .filter((item) => item.discovered)
                  .slice(0, 4)
                  .map((item) => (
                    <span
                      key={item.id}
                      className={cn(
                        "rounded border px-1.5 py-0.5 text-[10px]",
                        item.playerReputation >= 20
                          ? "border-emerald-500/30 text-emerald-300"
                          : item.playerReputation <= -20
                            ? "border-rose-500/30 text-rose-300"
                            : "border-slate-700 text-slate-400"
                      )}
                      title={`${item.name} reputation: ${item.playerReputation}`}
                    >
                      {item.name} {item.playerReputation >= 0 ? "+" : ""}{item.playerReputation}
                    </span>
                  ))}
              </div>
            </div>
          </div>
        </div>

        <aside className="space-y-3">
          <Panel
            title={isCurrent ? location.name : selected.discovered ? selected.name : "Unconfirmed location"}
            subtitle={
              selected.discovered
                ? `${titleCase(selected.type)} · ${region?.name ?? "Unknown region"}${selected.rumored && !selected.visited ? " · rumoured" : ""}`
                : "You have heard of this place, but not found it."
            }
            actions={
              isCurrent ? (
                <span className="rounded-full border border-yellow-400/50 bg-yellow-400/15 px-2 py-0.5 text-[10px] font-bold uppercase text-yellow-200">
                  You are here
                </span>
              ) : undefined
            }
          >
            {selected.discovered ? (
              <>
                <p className="text-xs leading-relaxed text-slate-300">{selected.description}</p>
                <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-2">
                    <p className="text-[9px] uppercase text-slate-500">Danger</p>
                    <p className="font-semibold text-slate-200">{selected.dangerLevel}/10</p>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-2">
                    <p className="text-[9px] uppercase text-slate-500">Recommended level</p>
                    <p className="font-semibold text-slate-200">{selected.recommendedLevel}</p>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-2">
                    <p className="text-[9px] uppercase text-slate-500">Prosperity</p>
                    <p className="font-semibold text-slate-200">{selected.prosperity}/100</p>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-2">
                    <p className="text-[9px] uppercase text-slate-500">Controlled by</p>
                    <p className="truncate font-semibold text-slate-200">{faction?.name ?? "No faction"}</p>
                  </div>
                </div>

                {!isCurrent && (
                  <div className="mt-3 space-y-2">
                    {hasRoute ? (
                      <Button variant="gold" className="w-full" onClick={() => handleTravel(false)}>
                        🚶 {directlyConnected ? "Travel" : "Journey"} to {selected.name}
                        {!directlyConnected && route ? ` (${route.length - 1} stops)` : ""}
                      </Button>
                    ) : (
                      <p className="rounded-lg border border-slate-800 bg-slate-900/50 p-2 text-[11px] text-slate-400">
                        There is no known road from {location.name} to {selected.name} yet.
                      </p>
                    )}
                    {selected.visited && (
                      <Button variant="secondary" className="w-full" onClick={() => handleTravel(true)}>
                        ⚡ Fast travel (1 hour)
                      </Button>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-2 text-xs text-slate-400">
                <p>{selected.rumored ? "A rumour places something here. The exact site is still unconfirmed." : "You have not discovered this location."}</p>
                <p>Ask for rumours, follow quest leads, or travel the roads to reveal it.</p>
              </div>
            )}

            <label className="mt-3 block">
              <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Personal map note</span>
              <textarea
                value={notes}
                onChange={(event) => setNotesDraft({ locationId: selected.id, text: event.target.value })}
                onBlur={() => {
                  const draft = notesDraft;
                  if (draft?.locationId === selected.id) {
                    setLocationNote(selected.id, draft.text);
                    setNotesDraft(null);
                  }
                }}
                rows={2}
                maxLength={500}
                placeholder="A reminder, a suspicion, a name…"
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2 py-1.5 text-xs text-slate-200 placeholder:text-slate-600 focus:border-amber-400 focus:outline-none"
              />
            </label>
          </Panel>

          {isCurrent && (
            <>
              <Panel title="Activities" subtitle="What can you do here right now?">
                <div className="grid gap-1.5">
                  {activities.map((activity) => {
                    const locked = Boolean(activity.lockedReason);
                    return (
                      <button
                        key={activity.id}
                        type="button"
                        data-testid="activity"
                        data-activity-id={activity.id}
                        disabled={locked}
                        onClick={() => handleActivity(activity.id, activity.kind)}
                        className={cn(
                          "flex items-start gap-3 rounded-xl border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400",
                          locked
                            ? "cursor-not-allowed border-slate-800 bg-slate-900/30 opacity-60"
                            : "border-slate-800 bg-slate-900/50 hover:border-amber-500/50 hover:bg-slate-900"
                        )}
                        aria-label={`${activity.label}${locked ? ` — locked: ${activity.lockedReason}` : ""}`}
                      >
                        <span className="text-lg" aria-hidden="true">{activity.icon}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs font-bold text-slate-100">{activity.label}</span>
                          <span className="block text-[10px] leading-relaxed text-slate-400">
                            {activity.lockedReason ?? activity.description}
                          </span>
                        </span>
                        {locked && <span className="text-[10px] text-amber-400">🔒</span>}
                      </button>
                    );
                  })}
                </div>
              </Panel>

              {npcs.length > 0 && (
                <Panel title="People here" subtitle="Locals, travellers, and people with reasons to be careful.">
                  <ul className="space-y-1.5">
                    {npcs.slice(0, 6).map((npc) => (
                      <li key={npc.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/40 px-2.5 py-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-200">{npc.name}</p>
                          <p className="truncate text-[10px] text-slate-500">
                            {npc.title ?? npc.role} · {npc.activity}
                          </p>
                        </div>
                        <span className={cn("shrink-0 rounded-full border px-1.5 py-0.5 text-[9px] font-bold uppercase", toneClasses(relationshipTone(npc)))}>
                          {relationshipTone(npc)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-2 w-full"
                    onClick={() => {
                      if (startActivity("talk")) navigate(`/play/${campaign.id}/story`);
                    }}
                  >
                    💬 Start a conversation
                  </Button>
                </Panel>
              )}

              {currentShop && (
                <Panel title="The merchant" subtitle={currentShop.name}>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" size="sm" onClick={() => { setShopTab("buy"); setShopOpen(true); }}>
                      Browse stock
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => { setShopTab("sell"); setShopOpen(true); }}>
                      Sell items
                    </Button>
                  </div>
                </Panel>
              )}
            </>
          )}

          <Panel title="Recent events" subtitle="The latest additions to your chronicle.">
            {recent.length === 0 ? (
              <p className="text-xs text-slate-400">Nothing has been recorded yet.</p>
            ) : (
              <ul className="space-y-2">
                {recent.map((entry) => (
                  <li key={entry.id} className="border-l-2 border-amber-500/40 pl-2.5">
                    <p className="text-[10px] uppercase tracking-wider text-slate-500">Day {entry.day} · {entry.category}</p>
                    <p className="text-xs font-semibold text-slate-200">{entry.title}</p>
                    <p className="text-[10px] leading-relaxed text-slate-400">{entry.description}</p>
                  </li>
                ))}
              </ul>
            )}
            <Link to={`/play/${campaign.id}/journal`} className="mt-3 inline-block text-[11px] font-semibold text-amber-400 hover:text-amber-300">
              Open the full chronicle →
            </Link>
          </Panel>
        </aside>
      </div>

      <Modal
        open={shopOpen}
        onClose={() => setShopOpen(false)}
        title={currentShop?.name ?? "Merchant"}
        description={`Gold: ${campaign.inventory.gold}. Prices reflect your Charisma and local faction standing.`}
        wide
      >
        <div className="mb-3 flex gap-2" role="tablist" aria-label="Shop tabs">
          {(["buy", "sell"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={shopTab === tab}
              onClick={() => setShopTab(tab)}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-xs font-semibold",
                shopTab === tab
                  ? "border-amber-400 bg-amber-400/15 text-amber-200"
                  : "border-slate-700 text-slate-400 hover:border-slate-500"
              )}
            >
              {tab === "buy" ? "Buy" : "Sell"}
            </button>
          ))}
        </div>
        {shopTab === "buy" ? (
          currentShop && currentShop.stock.length > 0 ? (
            <ul className="max-h-[55vh] space-y-2 overflow-y-auto pr-1">
              {currentShop.stock.map((entry) => {
                const item = getItem(entry.itemId);
                if (!item) return null;
                const affordable = campaign.inventory.gold >= entry.price;
                return (
                  <li key={entry.itemId} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/50 p-3">
                    <div className="min-w-0">
                      <p className={cn("text-sm font-bold", rarityColour(item.rarity))}>
                        {item.name}
                        <span className="ml-2 text-[10px] font-normal uppercase text-slate-500">{item.rarity}</span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">{item.description}</p>
                      <p className="mt-1 text-[10px] text-slate-500">
                        {describeItemEffects(item).join(" · ") || (item.weight ? `${item.weight} weight` : "No mechanical effect")}
                        {" · "}Stock {entry.quantity}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-amber-200">{entry.price}g</span>
                      <Button
                        variant={affordable ? "secondary" : "ghost"}
                        size="sm"
                        disabled={!affordable || entry.quantity <= 0}
                        onClick={() => buyItem(currentShop.id, entry.itemId)}
                      >
                        Buy
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-slate-400">This merchant has nothing in stock.</p>
          )
        ) : (
          <ul className="max-h-[55vh] space-y-2 overflow-y-auto pr-1">
            {campaign.inventory.entries.length === 0 && <li className="text-sm text-slate-400">Your pack is empty.</li>}
            {campaign.inventory.entries.map((entry) => {
              const item = getItem(entry.itemId);
              if (!item) return null;
              const price = sellPrice(item, campaign);
              const equipped = Object.values(campaign.inventory.equipment).includes(item.id);
              return (
                <li key={entry.itemId} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/50 p-3">
                  <div>
                    <p className={cn("text-sm font-semibold", rarityColour(item.rarity))}>
                      {item.name} ×{entry.quantity}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {item.category} · {item.rarity}
                      {equipped ? " · equipped" : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-amber-200">{price}g</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={item.category === "quest" || item.category === "artifact"}
                      onClick={() => currentShop && sellItem(currentShop.id, item.id)}
                    >
                      Sell
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Modal>

      <Modal
        open={craftOpen}
        onClose={() => setCraftOpen(false)}
        title="Workstations"
        description={`Available stations here: ${currentStations(campaign).map((station) => STATION_LABEL[station]).join(", ") || "none"}.`}
        wide
      >
        <ul className="space-y-2">
          {RECIPES.map((recipe) => {
            const status = canCraft(campaign, recipe);
            const output = getItem(recipe.output.itemId);
            return (
              <li key={recipe.id} className="rounded-xl border border-slate-800 bg-slate-900/50 p-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-100">{recipe.name}</p>
                    <p className="text-[11px] text-slate-400">{recipe.description}</p>
                    <p className="mt-1 text-[10px] text-slate-500">
                      {recipe.discipline} · {STATION_LABEL[recipe.station]} · DC {recipe.dc} ·{" "}
                      {recipe.ingredients.map((ingredient) => `${itemName(ingredient.itemId)} ×${ingredient.quantity}`).join(", ")}
                      {output ? ` → ${output.name}` : ""}
                    </p>
                    {!status.ok && <p className="mt-1 text-[10px] text-amber-400">🔒 {status.reason}</p>}
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={!status.ok}
                    onClick={() => craftRecipe(recipe.id)}
                  >
                    Craft
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      </Modal>
    </div>
  );
}