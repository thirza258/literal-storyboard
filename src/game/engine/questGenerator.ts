import type { Campaign, Quest, QuestCategory, QuestObjective } from "../domain/types";
import { enemiesForBiome } from "../data/enemies";
import { getItem } from "../data/items";
import { createRng, hashString } from "../random";
import { addCodexEntry } from "./chronicle";
import { makeId } from "./core";
import { revealQuestTargets } from "./quests";

export interface QuestProposal {
  title: string;
  description: string;
  category: string;
  giverNpcId: string;
  locationId: string;
  objectiveTypes: string[];
  moralTone: string;
}

const ALLOWED_OBJECTIVES = new Set([
  "talk_npc",
  "collect_item",
  "defeat_enemy",
  "investigate_clue",
  "reach_location",
  "discover_location",
]);

const ALLOWED_CATEGORIES = new Set<QuestCategory>([
  "side", "investigation", "collection", "survival", "mystery", "exploration", "faction",
]);

/**
 * Converts an AI proposal into a real quest using only canonical entities. The
 * proposal supplies intent; the engine supplies targets, rewards, and state.
 */
export function questFromProposal(campaign: Campaign, proposal: QuestProposal): Quest | undefined {
  const giver = campaign.npcs.find((npc) => npc.id === proposal.giverNpcId && npc.alive);
  const location = campaign.world.locations.find((item) => item.id === proposal.locationId);
  if (!giver || !location) return undefined;

  const rawTypes = [...new Set(proposal.objectiveTypes)].filter((type) => ALLOWED_OBJECTIVES.has(type));
  if (rawTypes.length === 0) return undefined;

  const rng = createRng(hashString(`quest-proposal:${campaign.seed}:${proposal.title}:${campaign.rngCounter}`));
  const enemyPool = enemiesForBiome(location.biome, location.dangerLevel);
  const enemy = enemyPool.length > 0 ? enemyPool[rng.int(0, enemyPool.length - 1)] : undefined;
  const material = rng.pick(["moonpetal", "glowcap", "iron-ore", "leather-scrap", "oak-wood"]);
  const objectives: QuestObjective[] = rawTypes.map((type, index) => {
    const id = `proposal_${index}_${type}`;
    switch (type) {
      case "talk_npc":
        return {
          id,
          type: "talk_npc",
          description: `Speak with ${giver.name}.`,
          targetId: giver.id,
          targetLocationId: giver.locationId,
          required: 1,
          progress: 0,
        };
      case "collect_item": {
        const item = getItem(material);
        return {
          id,
          type: "collect_item",
          description: `Gather 2 × ${item?.name ?? material}.`,
          targetId: material,
          targetLocationId: location.id,
          required: 2,
          progress: 0,
        };
      }
      case "defeat_enemy":
        return {
          id,
          type: "defeat_enemy",
          description: `Defeat the ${enemy?.name ?? "threat"} near ${location.name}.`,
          targetId: enemy?.id ?? "bandit",
          targetLocationId: location.id,
          required: 1,
          progress: 0,
        };
      case "investigate_clue":
        return {
          id,
          type: "investigate_clue",
          description: `Investigate ${location.name}.`,
          targetId: location.id,
          targetLocationId: location.id,
          required: 1,
          progress: 0,
        };
      case "discover_location":
        return {
          id,
          type: "discover_location",
          description: `Find ${location.name}.`,
          targetId: location.id,
          targetLocationId: location.id,
          required: 1,
          progress: 0,
        };
      case "reach_location":
      default:
        return {
          id,
          type: "reach_location",
          description: `Travel to ${location.name}.`,
          targetId: location.id,
          targetLocationId: location.id,
          required: 1,
          progress: 0,
        };
    }
  });

  const category = ALLOWED_CATEGORIES.has(proposal.category as QuestCategory)
    ? (proposal.category as QuestCategory)
    : "side";
  let title = proposal.title.trim().slice(0, 90);
  if (campaign.quests.some((quest) => quest.title.toLowerCase() === title.toLowerCase())) {
    title = `${title} (${rng.int(2, 9)})`;
  }

  const quest: Quest = {
    id: makeId("quest"),
    title,
    description: proposal.description.trim().slice(0, 500),
    category,
    giverNpcId: giver.id,
    locationId: location.id,
    objectives,
    prerequisites: [{ type: "level", value: 1 }],
    rewards: [
      { type: "xp", amount: 60 + category.length },
      { type: "gold", amount: 35 + objectives.length * 15 },
      { type: "item", itemId: "healing-potion", amount: 1, description: "a Healing Potion" },
    ],
    failureConditions: [],
    branches: [],
    status: "available",
    isMain: false,
    hints: [
      `The quest is centred on ${location.name}.`,
      proposal.moralTone ? `Tone: ${proposal.moralTone}` : "The giver has their own reasons for asking.",
    ],
    journal: [proposal.moralTone ? `A matter of ${proposal.moralTone}.` : "A new lead."],
    tracked: false,
    createdAt: new Date().toISOString(),
    targetLocationId: location.id,
  };
  campaign.quests.push(quest);
  revealQuestTargets(campaign, quest);
  addCodexEntry(campaign, {
    category: "quests",
    title: quest.title,
    summary: quest.description,
    body: quest.hints.join("\n"),
    relatedIds: [quest.id, giver.id, location.id],
  });
  return quest;
}