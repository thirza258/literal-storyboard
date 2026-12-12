import type { ItemDef, LocationType } from "../domain/types";

/**
 * The item catalogue. Everything the engine can grant, sell, craft, equip, or
 * consume is registered here; AI proposals that reference an unknown item are
 * rejected during validation.
 */
export const ITEMS: ItemDef[] = [
  /* ------------------------------- Weapons ------------------------------- */
  {
    id: "rusty-sword",
    name: "Rusty Sword",
    description: "A chipped blade with more history than edge. It will do.",
    category: "weapon", rarity: "common", value: 8, weight: 2, stackLimit: 1,
    slot: "weapon", effects: { attack: 1, damage: 3 },
    soldAt: ["market", "village", "town"],
  },
  {
    id: "iron-sword",
    name: "Iron Sword",
    description: "A plain, well-balanced sword favoured by road wardens.",
    category: "weapon", rarity: "common", value: 35, weight: 3, stackLimit: 1,
    slot: "weapon", effects: { attack: 2, damage: 5 },
    soldAt: ["market", "town", "capital", "fortress"],
  },
  {
    id: "steel-sword",
    name: "Steel Sword",
    description: "Folded steel with a bright, dependable edge.",
    category: "weapon", rarity: "uncommon", value: 90, weight: 3, stackLimit: 1,
    slot: "weapon", effects: { attack: 3, damage: 8 },
    soldAt: ["market", "capital", "fortress"],
  },
  {
    id: "hunting-bow",
    name: "Hunting Bow",
    description: "A short yew bow, quiet enough for the deep woods.",
    category: "weapon", rarity: "common", value: 30, weight: 2, stackLimit: 1,
    slot: "weapon", effects: { attack: 2, damage: 4, skills: { archery: 1 } },
    soldAt: ["market", "village", "forest-camp"],
  },
  {
    id: "longbow",
    name: "Longbow",
    description: "Tall, patient, and capable of reaching across a clearing.",
    category: "weapon", rarity: "uncommon", value: 80, weight: 3, stackLimit: 1,
    slot: "weapon", effects: { attack: 3, damage: 7, skills: { archery: 1 } },
    soldAt: ["market", "capital", "forest-camp"],
  },
  {
    id: "dagger",
    name: "Dagger",
    description: "Small, concealable, and honest about its purpose.",
    category: "weapon", rarity: "common", value: 12, weight: 1, stackLimit: 1,
    slot: "weapon", effects: { attack: 1, damage: 2, skills: { stealth: 1 } },
    soldAt: ["market", "tavern", "village"],
  },
  {
    id: "mage-staff",
    name: "Mage's Staff",
    description: "A focus of pale wood, warm to the touch near old magic.",
    category: "weapon", rarity: "uncommon", value: 70, weight: 3, stackLimit: 1,
    slot: "weapon", effects: { attack: 1, damage: 4, skills: { spellcasting: 1, arcana: 1 } },
    soldAt: ["academy", "market", "capital"],
  },
  {
    id: "warhammer",
    name: "Warhammer",
    description: "A blunt argument for close quarters.",
    category: "weapon", rarity: "uncommon", value: 65, weight: 5, stackLimit: 1,
    slot: "weapon", effects: { attack: 2, damage: 9 },
    soldAt: ["market", "fortress", "capital"],
  },
  {
    id: "spear",
    name: "Spear",
    description: "Reach, discipline, and a leaf-shaped point.",
    category: "weapon", rarity: "common", value: 25, weight: 4, stackLimit: 1,
    slot: "weapon", effects: { attack: 2, damage: 4, skills: { athletics: 1 } },
    soldAt: ["market", "village", "fortress"],
  },
  {
    id: "oathblade",
    name: "Oathblade",
    description: "An old knight's sword. The name of its last bearer is worn smooth.",
    category: "weapon", rarity: "rare", value: 240, weight: 3, stackLimit: 1,
    slot: "weapon", effects: { attack: 4, damage: 10, maxHp: 4, skills: { swordsmanship: 2 } },
    tags: ["loot", "artifact"],
  },
  {
    id: "emberfang",
    name: "Emberfang",
    description: "A blade quenched in something that never quite stopped burning.",
    category: "weapon", rarity: "epic", value: 520, weight: 3, stackLimit: 1,
    slot: "weapon", effects: { attack: 5, damage: 14, skills: { swordsmanship: 2 } },
    tags: ["loot", "boss"],
  },

  /* -------------------------------- Armour ------------------------------- */
  {
    id: "traveler-cloak",
    name: "Traveller's Cloak",
    description: "Oilcloth and good stitching. It has seen worse weather than this.",
    category: "armor", rarity: "common", value: 15, weight: 1, stackLimit: 1,
    slot: "armor", effects: { defense: 1, maxHp: 2 },
    soldAt: ["market", "village", "tavern"],
  },
  {
    id: "leather-armor",
    name: "Leather Armor",
    description: "Supple boiled leather, reinforced at the seams.",
    category: "armor", rarity: "common", value: 40, weight: 4, stackLimit: 1,
    slot: "armor", effects: { defense: 2, maxHp: 4 },
    soldAt: ["market", "town", "forest-camp", "village"],
  },
  {
    id: "chainmail",
    name: "Chainmail",
    description: "Heavy rings that sing softly when you move.",
    category: "armor", rarity: "uncommon", value: 120, weight: 8, stackLimit: 1,
    slot: "armor", effects: { defense: 4, maxHp: 8 },
    soldAt: ["market", "capital", "fortress"],
  },
  {
    id: "scale-mail",
    name: "Scale Mail",
    description: "Overlapping plates like the hide of a patient iron beast.",
    category: "armor", rarity: "rare", value: 210, weight: 9, stackLimit: 1,
    slot: "armor", effects: { defense: 5, maxHp: 12 },
    soldAt: ["fortress", "capital"],
  },
  {
    id: "mage-robes",
    name: "Mage Robes",
    description: "Deep-dyed wool threaded with silver at the cuffs.",
    category: "armor", rarity: "uncommon", value: 75, weight: 2, stackLimit: 1,
    slot: "armor", effects: { defense: 1, maxHp: 4, skills: { spellcasting: 1 } },
    soldAt: ["academy", "market", "capital"],
  },
  {
    id: "wardens-cloak",
    name: "Warden's Cloak",
    description: "Forest-green, edged with a rank mark the player does not recognise.",
    category: "armor", rarity: "rare", value: 180, weight: 2, stackLimit: 1,
    slot: "armor", effects: { defense: 3, maxHp: 6, skills: { tracking: 1, stealth: 1 } },
    tags: ["loot"],
  },

  /* ------------------------------ Accessories ---------------------------- */
  {
    id: "silver-ring",
    name: "Silver Ring",
    description: "A plain band with a maker's mark worn nearly away.",
    category: "accessory", rarity: "uncommon", value: 60, weight: 0, stackLimit: 1,
    slot: "accessory", effects: { skills: { persuasion: 1 } },
    soldAt: ["market", "capital"],
  },
  {
    id: "charm-of-focus",
    name: "Charm of Focus",
    description: "A cool blue stone that sharpens the mind when held.",
    category: "accessory", rarity: "rare", value: 160, weight: 0, stackLimit: 1,
    slot: "accessory", effects: { attribute: { intelligence: 1 }, skills: { arcana: 1 } },
    soldAt: ["academy"],
  },
  {
    id: "hunter-pendant",
    name: "Hunter's Pendant",
    description: "A boar's tooth on a braided cord. It points a little too eagerly at the woods.",
    category: "accessory", rarity: "uncommon", value: 70, weight: 0, stackLimit: 1,
    slot: "accessory", effects: { skills: { tracking: 1, survival: 1 } },
    soldAt: ["forest-camp", "village"],
  },
  {
    id: "amulet-of-warding",
    name: "Amulet of Warding",
    description: "A small iron disc stamped with a closed eye.",
    category: "accessory", rarity: "rare", value: 190, weight: 0, stackLimit: 1,
    slot: "accessory", effects: { defense: 2, maxHp: 6 },
    soldAt: ["temple", "academy"],
  },
  {
    id: "signet-ring",
    name: "Sealed Signet Ring",
    description: "Its crest opens doors in one court and closes them in another.",
    category: "accessory", rarity: "epic", value: 300, weight: 0, stackLimit: 1,
    slot: "accessory", effects: { skills: { persuasion: 2, insight: 1 } },
    tags: ["quest", "loot"],
  },
  {
    id: "lucky-coin",
    name: "Lucky Coin",
    description: "The face is worn away. You have decided that is a good sign.",
    category: "accessory", rarity: "uncommon", value: 45, weight: 0, stackLimit: 1,
    slot: "trinket", effects: { initiative: 1, skills: { deception: 1 } },
    soldAt: ["tavern", "market"],
  },
  {
    id: "wayfinder-compass",
    name: "Wayfinder's Compass",
    description: "The needle drifts toward old roads rather than north.",
    category: "accessory", rarity: "rare", value: 140, weight: 1, stackLimit: 1,
    slot: "trinket", effects: { skills: { navigation: 2 } },
    soldAt: ["market", "port"],
  },
  {
    id: "old-locket",
    name: "Old Locket",
    description: "Inside is a portrait of someone the world has moved on from.",
    category: "accessory", rarity: "uncommon", value: 55, weight: 0, stackLimit: 1,
    slot: "trinket", effects: { skills: { insight: 1, persuasion: 1 } },
    tags: ["loot", "collectible"],
  },

  /* ------------------------------ Consumables ---------------------------- */
  {
    id: "healing-potion",
    name: "Healing Potion",
    description: "Bitter, red, and reliably effective.",
    category: "consumable", rarity: "common", value: 25, weight: 0.5, stackLimit: 20,
    effects: { heal: 18 }, soldAt: ["temple", "market", "village", "academy"],
  },
  {
    id: "greater-healing-potion",
    name: "Greater Healing Potion",
    description: "The taste lingers for an hour. The wound does not.",
    category: "consumable", rarity: "uncommon", value: 70, weight: 0.5, stackLimit: 20,
    effects: { heal: 45 }, soldAt: ["temple", "capital", "academy"],
  },
  {
    id: "antidote",
    name: "Antidote",
    description: "A chalky draft that clears the blood of common venoms.",
    category: "consumable", rarity: "common", value: 20, weight: 0.5, stackLimit: 20,
    effects: { heal: 8 }, soldAt: ["temple", "market", "forest-camp"],
  },
  {
    id: "stamina-tonic",
    name: "Stamina Tonic",
    description: "Sharp and green. Gets you one more mile when you needed two.",
    category: "consumable", rarity: "common", value: 18, weight: 0.5, stackLimit: 20,
    effects: { heal: 14 }, soldAt: ["tavern", "market"],
  },
  {
    id: "mana-tonic",
    name: "Mana Tonic",
    description: "Faintly luminous. The aftertaste is like touching cold metal.",
    category: "consumable", rarity: "uncommon", value: 35, weight: 0.5, stackLimit: 20,
    effects: { heal: 12 }, soldAt: ["academy", "temple"],
  },
  {
    id: "bread",
    name: "Hearth Bread",
    description: "Still warm if you are lucky. Restores a little resolve.",
    category: "consumable", rarity: "common", value: 2, weight: 0.2, stackLimit: 20,
    effects: { heal: 4 }, soldAt: ["tavern", "market", "village", "town"],
  },
  {
    id: "hearty-stew",
    name: "Hearty Stew",
    description: "Barley, root vegetables, and whatever the cook had on hand.",
    category: "consumable", rarity: "common", value: 8, weight: 0.5, stackLimit: 20,
    effects: { heal: 14 }, soldAt: ["tavern", "town"],
  },
  {
    id: "travel-rations",
    name: "Travel Rations",
    description: "Dried fruit, hard cheese, and bread that has seen a season.",
    category: "consumable", rarity: "common", value: 4, weight: 1, stackLimit: 10,
    effects: { heal: 6 }, soldAt: ["market", "village", "port", "tavern"],
  },
  {
    id: "waterskin",
    name: "Waterskin",
    description: "Full and tight. The road is always longer without it.",
    category: "consumable", rarity: "common", value: 3, weight: 1, stackLimit: 5,
    soldAt: ["market", "village", "port"],
  },

  /* -------------------------------- Materials ---------------------------- */
  { id: "iron-ore", name: "Iron Ore", description: "Heavy, dark, and useful.", category: "material", rarity: "common", value: 4, weight: 2, stackLimit: 50, soldAt: ["fortress", "market", "village"] },
  { id: "steel-ingot", name: "Steel Ingot", description: "A clean bar of worked steel.", category: "material", rarity: "uncommon", value: 18, weight: 2, stackLimit: 50, soldAt: ["market", "fortress", "capital"] },
  { id: "leather-scrap", name: "Leather Scrap", description: "Tanned hide, cut for repair work.", category: "material", rarity: "common", value: 3, weight: 1, stackLimit: 50, soldAt: ["market", "village", "forest-camp"] },
  { id: "oak-wood", name: "Oak Wood", description: "Dense hardwood with a straight grain.", category: "material", rarity: "common", value: 3, weight: 2, stackLimit: 50, soldAt: ["market", "forest-camp", "village"] },
  { id: "moonpetal", name: "Moonpetal", description: "A silver-white flower that opens only at night.", category: "material", rarity: "uncommon", value: 8, weight: 0, stackLimit: 50, soldAt: ["forest-camp", "temple", "village"] },
  { id: "glowcap", name: "Glowcap", description: "A mushroom that glows faintly in damp shade.", category: "material", rarity: "common", value: 5, weight: 0, stackLimit: 50, soldAt: ["forest-camp", "market", "cave"] },
  { id: "river-salt", name: "River Salt", description: "Coarse grey crystals from a dry riverbed.", category: "material", rarity: "common", value: 2, weight: 0, stackLimit: 50, soldAt: ["market", "port", "village"] },
  { id: "emberdust", name: "Emberdust", description: "Warm to the touch and reluctant to cool.", category: "material", rarity: "rare", value: 25, weight: 0, stackLimit: 50, tags: ["loot"] },
  { id: "silver-thread", name: "Silver Thread", description: "Fine wire spun for enchanting and jewellery.", category: "material", rarity: "uncommon", value: 20, weight: 0, stackLimit: 50, soldAt: ["academy", "market"] },
  { id: "enchanted-crystal", name: "Enchanted Crystal", description: "A palm-sized shard humming with stored intent.", category: "material", rarity: "rare", value: 55, weight: 1, stackLimit: 20, tags: ["loot"] },
  { id: "ancient-tablet", name: "Ancient Tablet", description: "A fragment of stone covered in a script that predates the realm.", category: "quest", rarity: "rare", value: 0, weight: 4, stackLimit: 1, tags: ["lore"] },
  { id: "sealed-letter", name: "Sealed Letter", description: "The wax seal is unbroken. The sender expected discretion.", category: "quest", rarity: "uncommon", value: 0, weight: 0, stackLimit: 1, tags: ["quest"] },
  { id: "faction-token", name: "Faction Token", description: "A small cast token that gains you an audience.", category: "quest", rarity: "uncommon", value: 0, weight: 0, stackLimit: 1, tags: ["faction"] },
  { id: "emerald-shard", name: "Emerald Shard", description: "A sliver of the lost crown. It is warmer than it should be.", category: "quest", rarity: "epic", value: 0, weight: 0, stackLimit: 5, tags: ["main-quest"] },
  { id: "crown-of-eldoria", name: "Emerald Crown", description: "The crown of Eldoria, recovered at last.", category: "artifact", rarity: "legendary", value: 0, weight: 2, stackLimit: 1, tags: ["main-quest", "artifact"] },
  { id: "eye-of-the-void", name: "Eye of the Void", description: "A dark glass sphere in which something seems to move.", category: "artifact", rarity: "epic", value: 400, weight: 1, stackLimit: 1, tags: ["loot", "boss"] },
  { id: "field-journal", name: "Field Journal", description: "A dead ranger's notes on trails that are no longer safe.", category: "book", rarity: "uncommon", value: 30, weight: 1, stackLimit: 1, effects: { skills: { tracking: 1 } }, tags: ["lore"] },
  { id: "codex-fragment", name: "Codex Fragment", description: "Loose pages from a larger history.", category: "book", rarity: "uncommon", value: 40, weight: 1, stackLimit: 1, tags: ["lore", "collectible"] },
  { id: "old-coin", name: "Old Coin", description: "The face belongs to a kingdom no one remembers.", category: "collectible", rarity: "common", value: 12, weight: 0, stackLimit: 20, soldAt: ["market", "port"] },
  { id: "quill-and-ink", name: "Quill and Ink", description: "A scholar's portable kit, wrapped in oilcloth.", category: "material", rarity: "common", value: 6, weight: 0.5, stackLimit: 1, soldAt: ["market", "academy", "town"], tags: ["tool"] },
  { id: "carved-idol", name: "Carved Idol", description: "A small figure with too many arms.", category: "collectible", rarity: "rare", value: 90, weight: 1, stackLimit: 1, tags: ["loot"] },
  { id: "pressed-flower", name: "Pressed Moonpetal", description: "Kept between the pages of someone's better days.", category: "collectible", rarity: "common", value: 5, weight: 0, stackLimit: 1, tags: ["loot"] },
];

export const ITEM_MAP: Record<string, ItemDef> = Object.fromEntries(
  ITEMS.map((item) => [item.id, item])
);

export function getItem(id: string): ItemDef | undefined {
  return ITEM_MAP[id];
}

export function itemsByCategory(category: ItemDef["category"]): ItemDef[] {
  return ITEMS.filter((item) => item.category === category);
}

export function itemsSoldAt(type: LocationType): ItemDef[] {
  return ITEMS.filter((item) => item.soldAt?.includes(type));
}

export function rarityColour(rarity: ItemDef["rarity"]): string {
  switch (rarity) {
    case "uncommon": return "text-emerald-300";
    case "rare": return "text-sky-300";
    case "epic": return "text-fuchsia-300";
    case "legendary": return "text-amber-300";
    default: return "text-slate-200";
  }
}

export function describeItemEffects(item: ItemDef): string[] {
  const effects = item.effects;
  if (!effects) return [];
  const out: string[] = [];
  if (effects.heal) out.push(`Restores ${effects.heal} HP`);
  if (effects.maxHp) out.push(`+${effects.maxHp} max HP`);
  if (effects.attack) out.push(`+${effects.attack} attack`);
  if (effects.defense) out.push(`+${effects.defense} defence`);
  if (effects.damage) out.push(`+${effects.damage} damage`);
  if (effects.initiative) out.push(`+${effects.initiative} initiative`);
  for (const [key, value] of Object.entries(effects.attribute ?? {})) {
    if (value) out.push(`+${value} ${key}`);
  }
  for (const [key, value] of Object.entries(effects.skills ?? {})) {
    if (value) out.push(`+${value} ${key}`);
  }
  return out;
}