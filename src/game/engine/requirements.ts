import type { AttributeKey, Campaign, Requirement } from "../domain/types";
import { getItem } from "../data/items";
import { SKILL_MAP } from "../data/skills";

export interface RequirementResult {
  met: boolean;
  reason: string;
  requirement: Requirement;
}

function labelFor(requirement: Requirement): string {
  switch (requirement.type) {
    case "level": return `Level ${requirement.value}`;
    case "gold": return `${requirement.value} gold`;
    case "item": {
      const item = requirement.targetId ? getItem(requirement.targetId) : undefined;
      return item?.name ?? requirement.targetId ?? "item";
    }
    case "skill": {
      const skill = requirement.targetId ? SKILL_MAP[requirement.targetId] : undefined;
      return `${skill?.name ?? requirement.targetId} rank ${requirement.value ?? 1}`;
    }
    case "attribute":
      return `${requirement.targetId ?? "attribute"} ${requirement.value ?? 10}`;
    case "reputation": return `reputation ${requirement.value ?? 0}`;
    case "quest": return `quest ${requirement.targetId}`;
    case "companion": return "a companion";
    case "flag": return "the right history";
    case "location": return "a discovered location";
    default: return requirement.description ?? requirement.type;
  }
}

export function meetsRequirement(campaign: Campaign, requirement: Requirement): RequirementResult {
  const value = requirement.value;
  const target = requirement.targetId;
  const base = { requirement, reason: requirement.description ?? labelFor(requirement) };

  switch (requirement.type) {
    case "level": {
      const required = typeof value === "number" ? value : 1;
      return { ...base, met: campaign.player.level >= required, reason: `Requires level ${required}` };
    }
    case "item": {
      const required = typeof value === "number" ? value : 1;
      const quantity = campaign.inventory.entries
        .filter((entry) => entry.itemId === target)
        .reduce((sum, entry) => sum + entry.quantity, 0);
      return { ...base, met: quantity >= required, reason: `Requires ${required} × ${labelFor(requirement)}` };
    }
    case "gold": {
      const required = typeof value === "number" ? value : 0;
      return { ...base, met: campaign.inventory.gold >= required, reason: `Requires ${required} gold` };
    }
    case "flag": {
      const current = target ? campaign.flags[target] : undefined;
      const expected = value === undefined ? true : value;
      return { ...base, met: current === expected, reason: requirement.description ?? "The story has not reached that point yet" };
    }
    case "reputation": {
      const faction = campaign.factions.find((item) => item.id === target);
      const required = typeof value === "number" ? value : 0;
      return {
        ...base,
        met: Boolean(faction && faction.playerReputation >= required),
        reason: `Requires ${required >= 0 ? "+" : ""}${required} reputation${faction ? ` with ${faction.name}` : ""}`,
      };
    }
    case "quest": {
      const quest = campaign.quests.find((item) => item.id === target);
      const expected = typeof value === "string" ? value : "completed";
      return {
        ...base,
        met: quest?.status === expected,
        reason: `Requires ${quest?.title ?? "another quest"} to be ${expected}`,
      };
    }
    case "skill": {
      const required = typeof value === "number" ? value : 1;
      const rank = target ? campaign.player.skills[target] ?? 0 : 0;
      return { ...base, met: rank >= required, reason: `Requires ${labelFor(requirement)}` };
    }
    case "companion": {
      const recruited = campaign.npcs.some(
        (npc) => npc.companion?.recruited && (!target || npc.id === target)
      );
      return { ...base, met: recruited, reason: "Requires a companion" };
    }
    case "location": {
      const location = campaign.world.locations.find((item) => item.id === target);
      return {
        ...base,
        met: Boolean(location?.discovered) || campaign.world.currentLocationId === target,
        reason: `Requires discovery of ${location?.name ?? "a location"}`,
      };
    }
    case "attribute": {
      const required = typeof value === "number" ? value : 10;
      const attribute = target as AttributeKey;
      return {
        ...base,
        met: (campaign.player.attributes[attribute] ?? 0) >= required,
        reason: `Requires ${attribute} ${required}`,
      };
    }
    default:
      return { ...base, met: false };
  }
}

export function meetsAllRequirements(
  campaign: Campaign,
  requirements: Requirement[] | undefined
): { met: boolean; unmet: RequirementResult[] } {
  if (!requirements || requirements.length === 0) return { met: true, unmet: [] };
  const results = requirements.map((requirement) => meetsRequirement(campaign, requirement));
  return { met: results.every((result) => result.met), unmet: results.filter((result) => !result.met) };
}

export function describeRequirement(requirement: Requirement): string {
  return requirement.description ?? labelFor(requirement);
}