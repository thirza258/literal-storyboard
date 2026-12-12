import type {
  AppliedEffect,
  Campaign,
  GameEffect,
  GameEffectType,
  NpcActivity,
  RelationshipDimension,
} from "../domain/types";
import { ENDING_DEFINITIONS, makeCampaignEnding } from "../data/endings";
import { getItem } from "../data/items";
import { ABILITY_MAP } from "../data/abilities";
import { adjustCompanionLoyalty, adjustRelationship, recordMemory, recruitCompanion } from "./companions";
import { addChronicle, addCodexEntry } from "./chronicle";
import { clamp, makeId } from "./core";
import { addGold, addItem, clampPlayerHp, removeItem } from "./inventory";
import { grantAbility, grantXp } from "./progression";
import {
  acceptQuest,
  completeQuest,
  recordObjectiveProgress,
  syncInventoryObjectives,
  syncQuestCompletion,
} from "./quests";
import { validateEffect } from "./validation";

const RELATIONSHIP_DIMENSIONS: RelationshipDimension[] = [
  "trust", "affection", "respect", "loyalty", "fear", "rivalry",
];

const NPC_ACTIVITIES: NpcActivity[] = [
  "working", "resting", "traveling", "guarding", "socializing",
  "investigating", "fighting", "missing", "dead",
];

export const EFFECT_TYPES: GameEffectType[] = [
  "xp", "gold", "item", "remove_item", "heal", "damage", "relationship",
  "reputation", "flag", "discover", "quest_start", "quest_complete",
  "quest_objective", "world", "npc_activity", "chronicle", "unlock",
  "ending", "recruit", "companion_loyalty", "memory", "codex",
  "quest_event", "skill_point", "attribute_point", "ability", "classic", "reveal_secret",
];

function outcomeLabel(effect: GameEffect): AppliedEffect {
  switch (effect.type) {
    case "xp": return { effect: effect.type, label: `+${effect.amount} XP`, tone: effect.amount >= 0 ? "gain" : "loss" };
    case "gold": return { effect: effect.type, label: `${effect.amount >= 0 ? "+" : ""}${effect.amount} gold`, tone: effect.amount >= 0 ? "gain" : "loss" };
    case "item": return { effect: effect.type, label: `Received ${getItem(effect.itemId)?.name ?? effect.itemId}`, tone: "gain" };
    case "remove_item": return { effect: effect.type, label: `Lost ${getItem(effect.itemId)?.name ?? effect.itemId}`, tone: "loss" };
    case "heal": return { effect: effect.type, label: `Recovered ${effect.amount} HP`, tone: "gain" };
    case "damage": return { effect: effect.type, label: `Took ${effect.amount} damage`, tone: "loss" };
    case "relationship": return {
      effect: effect.type,
      label: `${effect.dimension} ${effect.delta >= 0 ? "+" : ""}${effect.delta}`,
      tone: effect.delta >= 0 ? "gain" : "loss",
    };
    case "reputation": return {
      effect: effect.type,
      label: `${effect.delta >= 0 ? "+" : ""}${effect.delta} faction reputation`,
      tone: effect.delta >= 0 ? "gain" : "loss",
    };
    case "flag": return { effect: effect.type, label: "The story shifts", tone: "neutral" };
    case "discover": return { effect: effect.type, label: "A new location is marked", tone: "gain" };
    case "quest_start": return { effect: effect.type, label: "A new quest begins", tone: "gain" };
    case "quest_complete": return { effect: effect.type, label: "A quest is resolved", tone: "gain" };
    case "quest_objective": return { effect: effect.type, label: "Quest progress updated", tone: "gain" };
    case "world": return { effect: effect.type, label: "The world changes", tone: "neutral" };
    case "npc_activity": return { effect: effect.type, label: "Someone changes their plans", tone: "neutral" };
    case "chronicle": return { effect: effect.type, label: "Recorded in the chronicle", tone: "neutral" };
    case "unlock": return { effect: effect.type, label: "Something new is available", tone: "gain" };
    case "ending": return { effect: effect.type, label: "The story reaches its ending", tone: "neutral" };
    case "recruit": return { effect: effect.type, label: "A companion joins", tone: "gain" };
    case "companion_loyalty": return { effect: effect.type, label: "Companion loyalty shifts", tone: effect.delta >= 0 ? "gain" : "loss" };
    case "memory": return { effect: effect.type, label: "They will remember that", tone: "neutral" };
    case "codex": return { effect: effect.type, label: `Codex updated: ${effect.title}`, tone: "gain" };
    case "quest_event": return { effect: effect.type, label: "The quest moves forward", tone: "gain" };
    case "skill_point": return { effect: effect.type, label: `+${effect.amount} skill point${effect.amount === 1 ? "" : "s"}`, tone: "gain" };
    case "attribute_point": return { effect: effect.type, label: `+${effect.amount} attribute point${effect.amount === 1 ? "" : "s"}`, tone: "gain" };
    case "ability": return { effect: effect.type, label: "A new ability is learned", tone: "gain" };
    case "classic": return {
      effect: effect.type,
      label: `${effect.field === "allies" ? "Allies" : "Enemies"} ${effect.amount >= 0 ? "+" : ""}${effect.amount}`,
      tone: effect.field === "allies" ? (effect.amount >= 0 ? "gain" : "loss") : effect.amount > 0 ? "loss" : "gain",
    };
    case "reveal_secret": return { effect: effect.type, label: "A secret is uncovered", tone: "gain" };
    default: return { effect: "flag", label: "An effect", tone: "neutral" };
  }
}

export function applyEffect(campaign: Campaign, effect: GameEffect): AppliedEffect {
  switch (effect.type) {
    case "xp":
      grantXp(campaign, effect.amount);
      break;
    case "gold":
      addGold(campaign, effect.amount);
      break;
    case "item": {
      const result = addItem(campaign, effect.itemId, effect.quantity);
      if (!result.added) {
        return { effect: "item", label: `Could not carry ${getItem(effect.itemId)?.name ?? effect.itemId}`, tone: "loss" };
      }
      syncInventoryObjectives(campaign);
      break;
    }
    case "remove_item":
      removeItem(campaign, effect.itemId, effect.quantity);
      break;
    case "heal":
      campaign.player.hp += effect.amount;
      clampPlayerHp(campaign);
      break;
    case "damage":
      campaign.player.hp -= effect.amount;
      clampPlayerHp(campaign);
      if (campaign.player.hp <= 0) {
        campaign.player.hp = 1;
        campaign.player.conditions = campaign.player.conditions.includes("Wounded")
          ? campaign.player.conditions
          : [...campaign.player.conditions, "Wounded"];
      }
      break;
    case "relationship": {
      if (!RELATIONSHIP_DIMENSIONS.includes(effect.dimension)) break;
      adjustRelationship(campaign, effect.npcId, effect.dimension, effect.delta);
      break;
    }
    case "reputation": {
      const faction = campaign.factions.find((item) => item.id === effect.factionId);
      if (!faction) break;
      faction.playerReputation = clamp(faction.playerReputation + effect.delta, -100, 100);
      faction.history.push(
        `${campaign.player.name} ${effect.delta >= 0 ? "improved" : "damaged"} their standing on day ${campaign.world.day}.`
      );
      break;
    }
    case "flag":
      campaign.flags[effect.flag] = effect.value;
      break;
    case "discover": {
      const location = campaign.world.locations.find((item) => item.id === effect.locationId);
      if (!location) break;
      const firstDiscovery = !location.discovered;
      location.discovered = true;
      location.rumored = true;
      if (firstDiscovery) {
        addChronicle(campaign, {
          category: "discovery",
          title: `Discovered ${location.name}`,
          description: location.description,
          importance: 2,
          locationId: location.id,
          relatedEntityIds: [location.id],
        });
        addCodexEntry(campaign, {
          category: "locations",
          title: location.name,
          summary: `${location.type} in ${campaign.world.regions.find((region) => region.id === location.regionId)?.name ?? "the realm"}.`,
          body: location.description,
          relatedIds: [location.id],
        });
      }
      break;
    }
    case "quest_start":
      acceptQuest(campaign, effect.questId);
      break;
    case "quest_complete":
      completeQuest(campaign, effect.questId);
      break;
    case "quest_objective": {
      const quest = campaign.quests.find((item) => item.id === effect.questId);
      const objective = quest?.objectives.find((item) => item.id === effect.objectiveId);
      if (objective && objective.progress < objective.required) {
        objective.progress = Math.min(objective.required, objective.progress + (effect.amount ?? 1));
        if (objective.progress >= objective.required) {
          quest?.journal.push(`Objective complete: ${objective.description}`);
        }
      }
      syncQuestCompletion(campaign);
      break;
    }
    case "world": {
      const location = effect.locationId
        ? campaign.world.locations.find((item) => item.id === effect.locationId)
        : undefined;
      if (effect.change === "control") {
        const factionId = typeof effect.value === "string" ? effect.value : undefined;
        if (location && factionId && campaign.factions.some((faction) => faction.id === factionId)) {
          location.controllingFactionId = factionId;
        }
      } else if (location) {
        if (effect.change === "danger" && typeof effect.value === "number") {
          location.dangerLevel = clamp(effect.value, 0, 10);
        } else if (effect.change === "prosperity" && typeof effect.value === "number") {
          location.prosperity = clamp(effect.value, 0, 100);
        } else if (effect.change === "accessible" && typeof effect.value === "boolean") {
          location.accessible = effect.value;
        }
      }
      break;
    }
    case "npc_activity": {
      const npc = campaign.npcs.find((item) => item.id === effect.npcId);
      if (npc && NPC_ACTIVITIES.includes(effect.activity)) {
        npc.activity = effect.activity;
        if (effect.activity === "dead") npc.alive = false;
      }
      break;
    }
    case "chronicle":
      addChronicle(campaign, {
        category: effect.category as import("../domain/types").ChronicleCategory,
        title: effect.summary.slice(0, 90),
        description: effect.summary,
        importance: clamp(effect.importance ?? 3, 1, 5),
      });
      break;
    case "unlock":
      campaign.flags[effect.unlockId] = true;
      break;
    case "ending": {
      const definition =
        ENDING_DEFINITIONS.find((ending) => ending.id === effect.endingId) ?? makeCampaignEnding(campaign);
      campaign.ending = {
        id: definition.id,
        title: definition.title,
        description: definition.description,
        kind: definition.kind,
        achievedAt: new Date().toISOString(),
      };
      campaign.status = "completed";
      break;
    }
    case "recruit":
      recruitCompanion(campaign, effect.npcId);
      break;
    case "companion_loyalty":
      adjustCompanionLoyalty(campaign, effect.npcId, effect.delta);
      break;
    case "memory":
      recordMemory(campaign, effect.npcId, {
        category: effect.category,
        summary: effect.summary,
        emotionalImpact: effect.emotionalImpact,
        importance: effect.importance,
        eventId: makeId("scene"),
      });
      break;
    case "codex":
      addCodexEntry(campaign, {
        category: effect.category,
        title: effect.title,
        summary: effect.summary,
        body: effect.body,
        relatedIds: effect.relatedIds,
      });
      break;
    case "quest_event":
      recordObjectiveProgress(
        campaign,
        effect.objectiveType,
        effect.targetId,
        effect.amount ?? 1
      );
      break;
    case "skill_point":
      campaign.player.progression.unspentSkillPoints += effect.amount;
      break;
    case "attribute_point":
      campaign.player.progression.unspentAttributePoints += effect.amount;
      break;
    case "ability":
      if (ABILITY_MAP[effect.abilityId]) grantAbility(campaign, effect.abilityId);
      break;
    case "classic": {
      if (campaign.classic) {
        if (effect.field === "allies") campaign.classic.allies += effect.amount;
        else campaign.classic.enemies += effect.amount;
      }
      break;
    }
    case "reveal_secret": {
      const npc = campaign.npcs.find((item) => item.id === effect.npcId);
      const secret = npc?.secrets[effect.secretIndex];
      if (npc && secret && !npc.revealedSecrets.includes(secret)) {
        npc.revealedSecrets.push(secret);
        addCodexEntry(campaign, {
          category: "characters",
          title: `${npc.name} — A Secret`,
          summary: secret,
          body: `${secret} (Revealed by ${campaign.player.name} on day ${campaign.world.day}.)`,
          relatedIds: [npc.id],
        });
        recordMemory(campaign, npc.id, {
          category: "secret",
          summary: `${campaign.player.name} learned one of ${npc.name}'s secrets.`,
          importance: 5,
          emotionalImpact: -2,
        });
      }
      break;
    }
    default:
      break;
  }
  return outcomeLabel(effect);
}

export function applyEffects(campaign: Campaign, effects: GameEffect[]): AppliedEffect[] {
  const applied: AppliedEffect[] = [];
  for (const effect of effects) {
    const validation = validateEffect(campaign, effect);
    if (!validation.valid) continue;
    applied.push(applyEffect(campaign, effect));
  }
  syncInventoryObjectives(campaign);
  return applied;
}