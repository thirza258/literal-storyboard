import type {
  Campaign,
  CampaignCreationConfig,
  CampaignSummary,
  PlayerCharacter,
  WorldLocation,
} from "./domain/types";
import {
  ANCESTRIES,
  BACKGROUNDS,
  CLASSES,
  COMPANION_ARCHETYPES,
  DIFFICULTY_CONFIG,
  PERSONALITY_TRAITS,
  startingSkillRanks,
} from "./data/characterOptions";
import { THEMES } from "./data/themes";
import { getItem } from "./data/items";
import { createRng, seedFromString } from "./random";
import { addChronicle, addCodexEntry } from "./engine/chronicle";
import { discoverLocation } from "./engine/discovery";
import { addItem, effectiveMaxHp, equipItem } from "./engine/inventory";
import { recruitCompanion } from "./engine/companions";
import { seedInitialQuests } from "./engine/quests";
import { clamp, makeId } from "./engine/core";
import { generateWorld } from "./worldgen";

function resolveAncestry(id: string) {
  return ANCESTRIES.find((ancestry) => ancestry.id === id) ?? ANCESTRIES[0];
}

function resolveBackground(id: string) {
  return BACKGROUNDS.find((background) => background.id === id) ?? BACKGROUNDS[7];
}

function resolveClass(id: string) {
  return CLASSES.find((klass) => klass.id === id) ?? CLASSES[0];
}

function buildPlayer(config: CampaignCreationConfig): PlayerCharacter {
  const ancestry = resolveAncestry(config.player.ancestry);
  const background = resolveBackground(config.player.background);
  const klass = resolveClass(config.player.classId);
  const base = { ...config.player.attributes };
  for (const key of Object.keys(base) as (keyof typeof base)[]) {
    base[key] = clamp(base[key], 1, 20);
    base[key] += ancestry.bonuses[key] ?? 0;
    base[key] += background.bonuses[key] ?? 0;
    base[key] = clamp(base[key], 1, 20);
  }
  const conModifier = Math.floor((base.constitution - 10) / 2);
  const maxHp = Math.max(12, klass.hpBase + Math.max(0, conModifier) * 2);
  const traits = [...new Set(config.player.personalityTraits)]
    .filter((trait) => PERSONALITY_TRAITS.includes(trait))
    .slice(0, 4);

  return {
    id: "player",
    name: config.player.name.trim() || "The Wanderer",
    ancestry: ancestry.label,
    background: background.label,
    classId: klass.id,
    personalityTraits: traits.length > 0 ? traits : ["Curious", "Pragmatic"],
    history: config.player.history.trim() || background.history,
    attributes: base,
    skills: startingSkillRanks(klass.id, background.id),
    abilities: [...new Set(klass.abilities)],
    level: 1,
    xp: 0,
    hp: maxHp,
    maxHp,
    conditions: [],
    visual: {
      characterId: "player",
      visualDescription: `${ancestry.label} ${klass.label.toLowerCase()}, ${ancestry.visual}, carrying ${klass.combatRole.toLowerCase()}`,
      artStyle: THEMES[config.theme].artStyle,
      colorPalette: THEMES[config.theme].palette,
      clothing: `${klass.label.toLowerCase()} travelling gear with ${THEMES[config.theme].label.toLowerCase()} detailing`,
      physicalFeatures: ancestry.traits,
      accessories: ["belt pouch", "travel cloak"],
      expressions: ["determined", "wary", "kind", "tired"],
      generationMetadata: {
        ancestry: ancestry.id,
        background: background.id,
        classId: klass.id,
      },
    },
    progression: {
      unspentAttributePoints: 0,
      unspentSkillPoints: 0,
      milestones: ["Began the adventure"],
    },
  };
}

function seedStartingCodex(campaign: Campaign, config: CampaignCreationConfig): void {
  const theme = THEMES[config.theme];
  addCodexEntry(campaign, {
    category: "lore",
    title: `The World of ${campaign.world.name}`,
    summary: `${theme.label}: ${theme.tagline}`,
    body: [
      theme.description,
      config.customLore.trim(),
      config.restrictions.trim() ? `Content boundaries: ${config.restrictions.trim()}` : "",
    ].filter(Boolean).join("\n\n"),
    relatedIds: [],
    tags: ["world", "canon"],
  });

  for (const region of campaign.world.regions) {
    addCodexEntry(campaign, {
      category: "regions",
      title: region.name,
      summary: `${region.name} — ${region.biome.replace(/-/g, " ")}`,
      body: region.description,
      relatedIds: [region.id, region.factionId].filter((id): id is string => Boolean(id)),
      hidden: !region.discovered,
    });
  }
  for (const faction of campaign.factions) {
    addCodexEntry(campaign, {
      category: "factions",
      title: faction.name,
      summary: faction.ideology,
      body: [
        faction.ideology,
        `Goals: ${faction.goals.join("; ")}.`,
        ...faction.history,
      ].join("\n\n"),
      relatedIds: [faction.id, faction.leaderNpcId].filter((id): id is string => Boolean(id)),
      hidden: !faction.discovered,
    });
  }
  for (const location of campaign.world.locations) {
    if (!location.discovered) continue;
    addCodexEntry(campaign, {
      category: "locations",
      title: location.name,
      summary: `${location.type.replace(/-/g, " ")} in ${campaign.world.regions.find((region) => region.id === location.regionId)?.name ?? "the realm"}.`,
      body: location.description,
      relatedIds: [location.id, location.regionId, location.controllingFactionId].filter(
        (id): id is string => Boolean(id)
      ),
    });
  }
  for (const history of campaign.world.history) {
    addCodexEntry(campaign, {
      category: "history",
      title: history.title,
      summary: history.text,
      body: history.text,
      relatedIds: [],
      tags: ["world-history"],
    });
  }
  addCodexEntry(campaign, {
    category: "artifacts",
    title: "The Emerald Crown",
    summary: "A crown of green stone, broken into shards.",
    body:
      "The Emerald Crown was the centre of Eldoria's peace. It is now in pieces, and every faction has an account of the night it broke. The engine tracks which pieces the player has actually found.",
    relatedIds: ["emerald-shard", "crown-of-eldoria"],
    hidden: true,
    tags: ["main-quest"],
  });
}

function seedStartingInventory(campaign: Campaign, config: CampaignCreationConfig): void {
  const background = resolveBackground(config.player.background);
  const klass = resolveClass(config.player.classId);
  const goldMultiplier = DIFFICULTY_CONFIG[config.difficulty].goldModifier;
  campaign.inventory.gold = Math.round(background.gold * goldMultiplier);

  const kit = [...background.items, ...klass.startingItems];
  const seen = new Set<string>();
  for (const itemId of kit) {
    if (seen.has(itemId)) continue;
    seen.add(itemId);
    if (!getItem(itemId)) continue;
    addItem(campaign, itemId, 1, { ignoreCapacity: true });
  }
  addItem(campaign, "travel-rations", 2, { ignoreCapacity: true });

  // Prefer the class kit when deciding what to wear, then fill gaps from the
  // background kit. A fighter should not start in a merchant's cloak.
  for (const itemId of [...klass.startingItems, ...background.items]) {
    const item = getItem(itemId);
    if (!item?.slot) continue;
    if (campaign.inventory.equipment[item.slot]) continue;
    if (!campaign.inventory.entries.some((entry) => entry.itemId === itemId)) continue;
    equipItem(campaign, itemId);
  }
}

export function summarizeCampaign(campaign: Campaign): CampaignSummary {
  const location = campaign.world.locations.find((item) => item.id === campaign.world.currentLocationId);
  const companions = campaign.npcs
    .filter((npc) => npc.companion?.recruited)
    .map((npc) => npc.name);
  return {
    id: campaign.id,
    name: campaign.name,
    worldName: campaign.world.name,
    mode: campaign.mode,
    theme: campaign.theme,
    status: campaign.status,
    chapter: campaign.chapter,
    level: campaign.player.level,
    locationName: location?.name ?? "the road",
    activeQuestCount: campaign.quests.filter((quest) => quest.status === "active").length,
    companionNames: companions,
    worldCondition: campaign.world.worldFlags.warInTheRealm ? "Open conflict" : "Uneasy peace",
    playTimeSeconds: campaign.playTimeSeconds,
    createdAt: campaign.createdAt,
    updatedAt: campaign.updatedAt,
    lastPlayedAt: campaign.lastPlayedAt,
    revision: campaign.revision,
    endingTitle: campaign.ending?.title,
  };
}

export function createCampaign(config: CampaignCreationConfig): Campaign {
  const generated = generateWorld(config);
  const now = new Date().toISOString();
  const player = buildPlayer(config);
  const seedText = config.seed?.trim() || `${config.name}:${config.worldName}`;

  const campaign: Campaign = {
    schemaVersion: 1,
    id: makeId("campaign"),
    name: config.name.trim() || `${config.worldName} Campaign`,
    worldName: generated.world.name,
    templateId: config.templateId,
    mode: config.mode,
    theme: config.theme,
    narrativeStyle: config.narrativeStyle,
    worldSize: config.worldSize,
    difficulty: config.difficulty,
    aiEnabled: config.aiEnabled,
    imageGenerationEnabled: config.imageGenerationEnabled,
    customLore: config.customLore,
    restrictions: config.restrictions,
    seed: generated.world.seed,
    seedText,
    createdAt: now,
    updatedAt: now,
    lastPlayedAt: now,
    revision: 0,
    playTimeSeconds: 0,
    rngCounter: 0,
    chapter: 1,
    chapterTitle: "Chapter I — The Shattered Crown",
    summary: `${player.name} arrived in ${generated.world.name}. The Emerald Crown is broken, and the roads are not safe.`,
    status: "active",
    player,
    party: { activeIds: [], reserveIds: [], maxActive: 3 },
    world: generated.world,
    factions: generated.factions,
    npcs: generated.npcs,
    quests: [],
    inventory: { entries: [], equipment: {}, gold: 0 },
    chronicle: [],
    codex: [],
    achievements: [],
    flags: {},
    dialogueHistory: [],
    assets: [],
    diagnostics: [],
    activeScene: null,
    combat: null,
  };

  seedStartingInventory(campaign, config);
  campaign.player.hp = effectiveMaxHp(campaign);
  seedStartingCodex(campaign, config);

  const startingLocation = campaign.world.locations.find(
    (location) => location.id === generated.startingLocationId
  );
  if (startingLocation) {
    discoverLocation(campaign, startingLocation.id, { visited: true, quiet: true });
    addChronicle(campaign, {
      category: "milestone",
      title: "The adventure begins",
      description: `${player.name} arrives at ${startingLocation.name} carrying ${player.background.toLowerCase()} experience and no clear answers.`,
      importance: 4,
      locationId: startingLocation.id,
      participants: [player.name],
    });
  }

  if (generated.startingCompanionNpcId) {
    recruitCompanion(campaign, generated.startingCompanionNpcId, { starting: true });
    const companion = campaign.npcs.find((npc) => npc.id === generated.startingCompanionNpcId);
    if (companion && companion.description) {
      campaign.summary = `${player.name} and ${companion.name} begin the search for the broken crown in ${generated.world.name}.`;
    }
  }

  if (config.mode === "classic") {
    const route = generated.world.classicRoute ?? [generated.startingLocationId];
    campaign.classic = {
      routeLocationIds: route,
      position: Math.max(0, route.indexOf(generated.startingLocationId)),
      allies: 0,
      enemies: 0,
      winMargin: 3,
    };
  }

  seedInitialQuests(campaign);

  // Keep the opening summary concrete but leave the story open.
  const activeMain = campaign.quests.find((quest) => quest.isMain && quest.status === "active");
  if (activeMain) {
    campaign.summary = `${player.name} arrived at ${startingLocation?.name ?? "the edge of the realm"}. ${activeMain.description}`;
  }

  campaign.updatedAt = new Date().toISOString();
  return campaign;
}

export function startingLocationFor(campaign: Campaign): WorldLocation | undefined {
  return campaign.world.locations.find((location) => location.id === campaign.world.currentLocationId);
}

export function companionArchetypeFor(id: string) {
  return COMPANION_ARCHETYPES.find((archetype) => archetype.id === id);
}

export function campaignSeedFrom(config: CampaignCreationConfig): number {
  return seedFromString(config.seed?.trim() || `${config.name}:${config.worldName}`);
}

/** Exposed for the character-creation preview. */
export function previewAttributes(config: CampaignCreationConfig) {
  const ancestry = resolveAncestry(config.player.ancestry);
  const background = resolveBackground(config.player.background);
  const result = { ...config.player.attributes };
  for (const key of Object.keys(result) as (keyof typeof result)[]) {
    result[key] = clamp(result[key] + (ancestry.bonuses[key] ?? 0) + (background.bonuses[key] ?? 0), 1, 20);
  }
  return result;
}

export function createSeededRngFor(campaign: Campaign) {
  return createRng(campaign.seed);
}