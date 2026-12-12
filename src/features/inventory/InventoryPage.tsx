import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import SEO from "../../components/SEO";
import Button from "../../components/ui/Button";
import Panel from "../../components/ui/Panel";
import ProgressBar from "../../components/ui/ProgressBar";
import { useGameStore } from "../../game/state/gameStore";
import { getItem, describeItemEffects, rarityColour, ITEMS } from "../../game/data/items";
import { RECIPES, STATION_LABEL } from "../../game/data/recipes";
import { canCraft, currentStations } from "../../game/engine/crafting";
import {
  carryingCapacity,
  countItem,
  effectiveMaxHp,
  inventoryWeight,
} from "../../game/engine/inventory";
import type { ItemCategory } from "../../game/domain/types";
import { cn, titleCase } from "../../lib/format";

const CATEGORIES: { id: ItemCategory | "all"; label: string; icon: string }[] = [
  { id: "all", label: "All", icon: "🎒" },
  { id: "weapon", label: "Weapons", icon: "⚔️" },
  { id: "armor", label: "Armour", icon: "🛡️" },
  { id: "accessory", label: "Accessories", icon: "💍" },
  { id: "consumable", label: "Consumables", icon: "🧪" },
  { id: "material", label: "Materials", icon: "🪵" },
  { id: "quest", label: "Quest items", icon: "🗝️" },
  { id: "book", label: "Books", icon: "📖" },
  { id: "artifact", label: "Artifacts", icon: "✨" },
  { id: "collectible", label: "Collectibles", icon: "🏺" },
];

function categoryIcon(category: ItemCategory): string {
  return CATEGORIES.find((item) => item.id === category)?.icon ?? "•";
}

export default function InventoryPage() {
  const navigate = useNavigate();
  const campaign = useGameStore((state) => state.campaign);
  const equip = useGameStore((state) => state.equip);
  const unequip = useGameStore((state) => state.unequip);
  const consumeInventoryItem = useGameStore((state) => state.consumeInventoryItem);
  const craftRecipe = useGameStore((state) => state.craftRecipe);
  const [category, setCategory] = useState<ItemCategory | "all">("all");
  const [search, setSearch] = useState("");
  const [selectedItemId, setSelectedItemId] = useState<string | undefined>();
  const [craftOpen, setCraftOpen] = useState(false);

  const sortedEntries = useMemo(() => {
    if (!campaign) return [];
    const query = search.trim().toLowerCase();
    return [...campaign.inventory.entries]
      .map((entry) => ({ entry, item: getItem(entry.itemId) }))
      .filter(({ item }) => {
        if (!item) return false;
        if (category !== "all" && item.category !== category) return false;
        return (
          !query ||
          item.name.toLowerCase().includes(query) ||
          item.description.toLowerCase().includes(query) ||
          item.category.includes(query)
        );
      })
      .sort((a, b) => {
        const order = CATEGORIES.findIndex((item) => item.id === a.item?.category);
        const otherOrder = CATEGORIES.findIndex((item) => item.id === b.item?.category);
        return order - otherOrder || (a.item?.name ?? "").localeCompare(b.item?.name ?? "");
      });
  }, [campaign, category, search]);

  if (!campaign) return null;
  const selectedEntry = campaign.inventory.entries.find((entry) => entry.itemId === selectedItemId);
  const selectedItem = selectedItemId ? getItem(selectedItemId) : undefined;
  const weight = inventoryWeight(campaign.inventory);
  const capacity = carryingCapacity(campaign);
  const stations = currentStations(campaign);
  const equippedIds = new Set(Object.values(campaign.inventory.equipment).filter(Boolean) as string[]);
  const shop = campaign.world.shops.find((item) => item.locationId === campaign.world.currentLocationId);
  const location = campaign.world.locations.find((item) => item.id === campaign.world.currentLocationId);
  const allVisibleItems = ITEMS.length;

  return (
    <div className="space-y-3 ls-fade-in">
      <SEO
        title={`Inventory — ${campaign.name}`}
        description={`Equipment, consumables, quest items, materials, and crafting for ${campaign.player.name}.`}
      />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-amber-400">Inventory & crafting</p>
          <h1 className="font-cinzel text-2xl font-bold text-slate-100 sm:text-3xl">Pack & equipment</h1>
          <p className="text-xs text-slate-400">
            {campaign.inventory.entries.length} stacks · {weight.toFixed(1)}/{capacity} weight · {campaign.inventory.gold} gold
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" size="sm" onClick={() => setCraftOpen((current) => !current)}>
            ⚒️ {craftOpen ? "Close crafting" : "Crafting"}
          </Button>
          {shop && (
            <Button variant="secondary" size="sm" onClick={() => navigate(`/play/${campaign.id}/world`)}>
              Trade in {location?.name ?? "town"}
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
          <p className="text-[10px] uppercase tracking-wider text-slate-500">Carrying capacity</p>
          <ProgressBar
            className="mt-1"
            value={weight}
            max={capacity}
            tone={weight / capacity > 0.9 ? "rose" : "emerald"}
            valueLabel={`${weight.toFixed(1)} / ${capacity}`}
            height="sm"
          />
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
          <p className="text-[10px] uppercase tracking-wider text-slate-500">Effective HP</p>
          <p className="mt-1 font-cinzel text-lg font-bold text-emerald-300">
            {campaign.player.hp}/{effectiveMaxHp(campaign)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
          <p className="text-[10px] uppercase tracking-wider text-slate-500">Workstations nearby</p>
          <p className="mt-1 text-xs font-semibold text-slate-200">
            {stations.length > 0 ? stations.map((station) => STATION_LABEL[station]).join(", ") : "None at this location"}
          </p>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-3">
          <Panel title="Equipment slots">
            <div className="grid gap-2 sm:grid-cols-2">
              {(["weapon", "armor", "accessory", "trinket"] as const).map((slot) => {
                const itemId = campaign.inventory.equipment[slot];
                const item = itemId ? getItem(itemId) : undefined;
                return (
                  <div key={slot} className="rounded-xl border border-slate-800 bg-slate-900/40 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">{slot}</p>
                        <p className={cn("mt-0.5 text-sm font-semibold", item ? rarityColour(item.rarity) : "text-slate-400")}>
                          {item?.name ?? "Empty"}
                        </p>
                        {item && <p className="mt-0.5 text-[10px] text-slate-500">{describeItemEffects(item).join(" · ")}</p>}
                      </div>
                      {item && (
                        <Button variant="ghost" size="sm" onClick={() => unequip(slot)}>
                          Unequip
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel
            title="Pack"
            subtitle={`${allVisibleItems} item definitions available in the world. Your carried stacks are listed below.`}
            actions={
              <label className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5">
                <span className="text-xs text-slate-500" aria-hidden="true">🔎</span>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search items…"
                  aria-label="Search inventory"
                  className="w-32 bg-transparent text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none sm:w-44"
                />
              </label>
            }
          >
            <div className="mb-3 flex gap-1 overflow-x-auto pb-1" role="tablist" aria-label="Item categories">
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
                  {item.icon} {item.label}
                </button>
              ))}
            </div>

            {sortedEntries.length === 0 ? (
              <p className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 text-sm text-slate-400">
                Nothing in this category. Explore, trade, craft, or finish a quest to find more.
              </p>
            ) : (
              <ul className="grid gap-1.5 sm:grid-cols-2">
                {sortedEntries.map(({ entry, item }) => {
                  if (!item) return null;
                  const equipped = equippedIds.has(item.id);
                  const selected = selectedItemId === item.id;
                  return (
                    <li key={entry.itemId}>
                      <button
                        type="button"
                        onClick={() => setSelectedItemId(selected ? undefined : item.id)}
                        className={cn(
                          "w-full rounded-xl border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400",
                          selected
                            ? "border-amber-400/70 bg-amber-500/10"
                            : "border-slate-800 bg-slate-900/40 hover:border-slate-600"
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className={cn("text-xs font-bold", rarityColour(item.rarity))}>
                            <span className="mr-1">{categoryIcon(item.category)}</span>
                            {item.name}
                          </p>
                          <span className="shrink-0 font-mono text-[10px] text-slate-400">×{entry.quantity}</span>
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-[10px] text-slate-500">{item.description}</p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          <span className="rounded bg-slate-800 px-1 py-0.5 text-[9px] uppercase text-slate-400">{item.rarity}</span>
                          {equipped && <span className="rounded bg-emerald-500/15 px-1 py-0.5 text-[9px] text-emerald-300">equipped</span>}
                          {countItem(campaign.inventory, item.id) > 1 && (
                            <span className="rounded bg-slate-800 px-1 py-0.5 text-[9px] text-slate-400">{item.category}</span>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          {craftOpen && (
            <Panel title="Crafting" subtitle={`Available stations: ${stations.map((station) => STATION_LABEL[station]).join(", ") || "none here"}.`}>
              <ul className="space-y-2">
                {RECIPES.map((recipe) => {
                  const status = canCraft(campaign, recipe);
                  const output = getItem(recipe.output.itemId);
                  return (
                    <li key={recipe.id} className="rounded-xl border border-slate-800 bg-slate-900/40 p-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-100">{recipe.name}</p>
                          <p className="mt-0.5 text-[11px] text-slate-400">{recipe.description}</p>
                          <p className="mt-1 text-[10px] text-slate-500">
                            {recipe.discipline} · {STATION_LABEL[recipe.station]} · DC {recipe.dc} · Skill {titleCase(recipe.skillId)}
                          </p>
                          <p className="mt-1 text-[10px] text-slate-400">
                            Ingredients:{" "}
                            {recipe.ingredients.map((ingredient) => {
                              const item = getItem(ingredient.itemId);
                              const owned = countItem(campaign.inventory, ingredient.itemId);
                              return `${item?.name ?? ingredient.itemId} ${owned}/${ingredient.quantity}`;
                            }).join(" · ")}
                          </p>
                          <p className="mt-0.5 text-[10px] text-emerald-300">
                            Output: {output?.name ?? recipe.output.itemId} ×{recipe.output.quantity}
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
            </Panel>
          )}
        </div>

        <aside className="space-y-3">
          {selectedItem && selectedEntry ? (
            <Panel title={selectedItem.name} subtitle={`${selectedItem.category} · ${selectedItem.rarity}`}>
              <p className="text-xs leading-relaxed text-slate-300">{selectedItem.description}</p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-2">
                  <p className="text-[9px] uppercase text-slate-500">Quantity</p>
                  <p className="font-bold text-slate-100">{selectedEntry.quantity}</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-2">
                  <p className="text-[9px] uppercase text-slate-500">Value</p>
                  <p className="font-bold text-amber-200">{selectedItem.value}g</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-2">
                  <p className="text-[9px] uppercase text-slate-500">Weight</p>
                  <p className="font-bold text-slate-100">{selectedItem.weight}</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-2">
                  <p className="text-[9px] uppercase text-slate-500">Stack limit</p>
                  <p className="font-bold text-slate-100">{selectedItem.stackLimit}</p>
                </div>
              </div>
              {describeItemEffects(selectedItem).length > 0 && (
                <ul className="mt-3 space-y-0.5 text-[11px] text-emerald-200">
                  {describeItemEffects(selectedItem).map((effect) => (
                    <li key={effect}>· {effect}</li>
                  ))}
                </ul>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                {selectedItem.slot && (
                  <Button variant="secondary" size="sm" onClick={() => equip(selectedItem.id)}>
                    Equip
                  </Button>
                )}
                {selectedItem.category === "consumable" && (
                  <Button variant="secondary" size="sm" onClick={() => consumeInventoryItem(selectedItem.id)}>
                    Use
                  </Button>
                )}
                {selectedItem.tags?.includes("lore") && (
                  <Button variant="ghost" size="sm" onClick={() => navigate(`/play/${campaign.id}/codex`)}>
                    Related codex
                  </Button>
                )}
              </div>
            </Panel>
          ) : (
            <Panel title="Item details">
              <p className="text-xs text-slate-400">
                Select an item in your pack to inspect its effects, value, weight, and available actions.
              </p>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                Equipment affects attack, defence, HP, skills, and combat abilities. Consumables can be used here or during battle. Quest items cannot be sold.
              </p>
            </Panel>
          )}

          <Panel title="Crafting notes">
            <p className="text-[11px] leading-relaxed text-slate-400">
              Crafting requires the right workstation, at least one rank in the relevant skill, and the listed materials. A failed craft consumes the materials but grants no item. The engine rolls the check, not the AI.
            </p>
            <div className="mt-2 flex flex-wrap gap-1">
              {stations.length > 0 ? (
                stations.map((station) => (
                  <span key={station} className="rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-slate-300">
                    {STATION_LABEL[station]}
                  </span>
                ))
              ) : (
                <span className="text-[10px] text-slate-500">No workstations at this location.</span>
              )}
            </div>
          </Panel>
        </aside>
      </div>
    </div>
  );
}