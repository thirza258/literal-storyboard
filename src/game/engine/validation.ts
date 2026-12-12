import type { Campaign, GameEffect, RelationshipDimension, ChronicleCategory, CodexCategory } from "../domain/types";
import { getItem } from "../data/items";
import { getEnemy } from "../data/enemies";
import { ABILITY_MAP } from "../data/abilities";
import { ENDING_DEFINITIONS } from "../data/endings";

export interface ValidationResult {
  valid: boolean;
  reason?: string;
}

const DIMENSIONS: RelationshipDimension[] = [
  "trust", "affection", "respect", "loyalty", "fear", "rivalry",
];

const CHRONICLE_CATEGORIES: ChronicleCategory[] = [
  "decision", "quest", "character", "faction", "discovery",
  "battle", "relationship", "milestone", "world",
];

const ACTIVITIES = [
  "working", "resting", "traveling", "guarding", "socializing",
  "investigating", "fighting", "missing", "dead",
];

const OBJECTIVE_TYPES = [
  "talk_npc", "discover_location", "collect_item", "deliver_item",
  "defeat_enemy", "investigate_clue", "make_decision", "reach_location",
  "recruit_companion", "faction_reputation", "complete_quest", "survive_event",
];

const CODEX_CATEGORIES: CodexCategory[] = [
  "characters", "companions", "factions", "regions", "locations",
  "creatures", "artifacts", "history", "lore", "quests",
];

function finite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function safeText(value: unknown, maxLength: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maxLength;
}

export function sanitizeText(value: string, maxLength: number): string {
  return Array.from(value)
    .filter((character) => {
      const code = character.charCodeAt(0);
      return !(code <= 8 || code === 11 || code === 12 || (code >= 14 && code <= 31));
    })
    .join("")
    .trim()
    .slice(0, maxLength);
}

/**
 * Validates an engine effect against the registered item, quest, faction, NPC,
 * and location IDs. AI proposals are rejected — not partially applied — when
 * this returns false.
 */
export function validateEffect(campaign: Campaign, effect: GameEffect): ValidationResult {
  if (!effect || typeof effect !== "object" || typeof effect.type !== "string") {
    return { valid: false, reason: "Effect is not an object" };
  }
  switch (effect.type) {
    case "xp":
      return finite(effect.amount) && effect.amount >= -10_000 && effect.amount <= 10_000
        ? { valid: true }
        : { valid: false, reason: "XP amount out of range" };
    case "gold":
      return finite(effect.amount) && effect.amount >= -100_000 && effect.amount <= 100_000
        ? { valid: true }
        : { valid: false, reason: "Gold amount out of range" };
    case "item":
      return getItem(effect.itemId) && finite(effect.quantity) && effect.quantity > 0 && effect.quantity <= 50
        ? { valid: true }
        : { valid: false, reason: "Unknown item or invalid quantity" };
    case "remove_item":
      return getItem(effect.itemId) && finite(effect.quantity) && effect.quantity > 0 && effect.quantity <= 50
        ? { valid: true }
        : { valid: false, reason: "Unknown item or invalid quantity" };
    case "heal":
    case "damage":
      return finite(effect.amount) && effect.amount >= 0 && effect.amount <= 1_000
        ? { valid: true }
        : { valid: false, reason: "HP amount out of range" };
    case "relationship":
      return campaign.npcs.some((npc) => npc.id === effect.npcId) &&
        DIMENSIONS.includes(effect.dimension) &&
        finite(effect.delta) && Math.abs(effect.delta) <= 100
        ? { valid: true }
        : { valid: false, reason: "Unknown NPC or relationship delta out of range" };
    case "reputation":
      return campaign.factions.some((faction) => faction.id === effect.factionId) &&
        finite(effect.delta) && Math.abs(effect.delta) <= 100
        ? { valid: true }
        : { valid: false, reason: "Unknown faction or reputation delta out of range" };
    case "flag":
      return safeText(effect.flag, 80) && ["boolean", "number", "string"].includes(typeof effect.value)
        ? { valid: true }
        : { valid: false, reason: "Invalid flag" };
    case "discover":
      return campaign.world.locations.some((location) => location.id === effect.locationId)
        ? { valid: true }
        : { valid: false, reason: "Unknown location" };
    case "quest_start":
    case "quest_complete":
      return campaign.quests.some((quest) => quest.id === effect.questId)
        ? { valid: true }
        : { valid: false, reason: "Unknown quest" };
    case "quest_objective": {
      const quest = campaign.quests.find((item) => item.id === effect.questId);
      return quest?.objectives.some((objective) => objective.id === effect.objectiveId)
        ? { valid: true }
        : { valid: false, reason: "Unknown quest objective" };
    }
    case "world": {
      if (effect.locationId && !campaign.world.locations.some((location) => location.id === effect.locationId)) {
        return { valid: false, reason: "Unknown location" };
      }
      if (!["danger", "prosperity", "accessible", "control"].includes(effect.change)) {
        return { valid: false, reason: "Unknown world change" };
      }
      if (effect.change === "control" && !campaign.factions.some((faction) => faction.id === effect.value)) {
        return { valid: false, reason: "Unknown controlling faction" };
      }
      return { valid: true };
    }
    case "npc_activity":
      return campaign.npcs.some((npc) => npc.id === effect.npcId) && ACTIVITIES.includes(effect.activity)
        ? { valid: true }
        : { valid: false, reason: "Unknown NPC or activity" };
    case "chronicle":
      return safeText(effect.summary, 500) &&
        CHRONICLE_CATEGORIES.includes(effect.category as ChronicleCategory)
        ? { valid: true }
        : { valid: false, reason: "Invalid chronicle entry" };
    case "unlock":
      return safeText(effect.unlockId, 80) ? { valid: true } : { valid: false, reason: "Invalid unlock id" };
    case "ending":
      return ENDING_DEFINITIONS.some((ending) => ending.id === effect.endingId)
        ? { valid: true }
        : { valid: false, reason: "Unknown ending" };
    case "recruit":
      return campaign.npcs.some((npc) => npc.id === effect.npcId && npc.companion)
        ? { valid: true }
        : { valid: false, reason: "NPC cannot be recruited" };
    case "companion_loyalty":
      return campaign.npcs.some((npc) => npc.id === effect.npcId && npc.companion) &&
        finite(effect.delta) && Math.abs(effect.delta) <= 100
        ? { valid: true }
        : { valid: false, reason: "Invalid companion loyalty change" };
    case "memory":
      return campaign.npcs.some((npc) => npc.id === effect.npcId) &&
        safeText(effect.summary, 300) &&
        safeText(effect.category, 40)
        ? { valid: true }
        : { valid: false, reason: "Invalid memory" };
    case "codex":
      return CODEX_CATEGORIES.includes(effect.category) &&
        safeText(effect.title, 120) &&
        safeText(effect.summary, 500) &&
        safeText(effect.body, 5000)
        ? { valid: true }
        : { valid: false, reason: "Invalid codex entry" };
    case "quest_event": {
      if (!OBJECTIVE_TYPES.includes(effect.objectiveType)) {
        return { valid: false, reason: "Unknown objective type" };
      }
      if (effect.amount !== undefined && (!finite(effect.amount) || Math.abs(effect.amount) > 100)) {
        return { valid: false, reason: "Quest event amount out of range" };
      }
      const target = effect.targetId;
      if (!target) return { valid: true };
      switch (effect.objectiveType) {
        case "talk_npc":
        case "recruit_companion":
          return campaign.npcs.some((npc) => npc.id === target)
            ? { valid: true }
            : { valid: false, reason: "Unknown NPC target" };
        case "reach_location":
        case "discover_location":
        case "investigate_clue":
          return campaign.world.locations.some((location) => location.id === target)
            ? { valid: true }
            : { valid: false, reason: "Unknown location target" };
        case "collect_item":
        case "deliver_item":
          return getItem(target) ? { valid: true } : { valid: false, reason: "Unknown item target" };
        case "defeat_enemy":
          return getEnemy(target) ? { valid: true } : { valid: false, reason: "Unknown enemy target" };
        case "faction_reputation":
          return campaign.factions.some((faction) => faction.id === target)
            ? { valid: true }
            : { valid: false, reason: "Unknown faction target" };
        case "complete_quest":
          return campaign.quests.some((quest) => quest.id === target)
            ? { valid: true }
            : { valid: false, reason: "Unknown quest target" };
        default:
          return { valid: true };
      }
    }
    case "skill_point":
    case "attribute_point":
      return finite(effect.amount) && effect.amount > 0 && effect.amount <= 10
        ? { valid: true }
        : { valid: false, reason: "Invalid progression amount" };
    case "ability":
      return ABILITY_MAP[effect.abilityId]
        ? { valid: true }
        : { valid: false, reason: "Unknown ability" };
    case "classic":
      return (effect.field === "allies" || effect.field === "enemies") &&
        finite(effect.amount) && Math.abs(effect.amount) <= 10
        ? { valid: true }
        : { valid: false, reason: "Invalid Classic Journey effect" };
    case "reveal_secret": {
      const npc = campaign.npcs.find((item) => item.id === effect.npcId);
      return npc && Number.isInteger(effect.secretIndex) && effect.secretIndex >= 0 && effect.secretIndex < npc.secrets.length
        ? { valid: true }
        : { valid: false, reason: "Invalid secret reveal" };
    }
    default:
      return { valid: false, reason: "Unknown effect type" };
  }
}

export function validateEffects(campaign: Campaign, effects: unknown): { valid: boolean; effects: GameEffect[]; rejected: string[] } {
  if (!Array.isArray(effects)) return { valid: false, effects: [], rejected: ["effects must be an array"] };
  const accepted: GameEffect[] = [];
  const rejected: string[] = [];
  for (const effect of effects) {
    const result = validateEffect(campaign, effect as GameEffect);
    if (result.valid) accepted.push(effect as GameEffect);
    else rejected.push(result.reason ?? "invalid effect");
  }
  return { valid: rejected.length === 0, effects: accepted, rejected };
}

export function validateEntityReferences(campaign: Campaign, ids: string[]): { missing: string[] } {
  const known = new Set<string>([
    ...campaign.npcs.map((npc) => npc.id),
    ...campaign.world.locations.map((location) => location.id),
    ...campaign.factions.map((faction) => faction.id),
    ...campaign.quests.map((quest) => quest.id),
    ...campaign.codex.map((entry) => entry.id),
  ]);
  return { missing: [...new Set(ids)].filter((id) => !known.has(id)) };
}