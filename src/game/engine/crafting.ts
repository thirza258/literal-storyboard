import type { Campaign, LocationType, SkillCheckResult } from "../domain/types";
import type { CraftingStation, Recipe } from "../data/recipes";
import { STATION_LABEL } from "../data/recipes";
import { getItem } from "../data/items";
import { performSkillCheck } from "./core";
import { effectiveSkill, equipmentBonuses, hasItem, addItem, removeItem } from "./inventory";
import { grantXp } from "./progression";
import { meetsAllRequirements } from "./requirements";
import { advanceTime } from "./travel";

const STATIONS_BY_LOCATION: Record<LocationType, CraftingStation[]> = {
  capital: ["forge", "alchemy-lab", "kitchen", "enchanting-table", "herbalist-bench"],
  town: ["forge", "alchemy-lab", "kitchen", "herbalist-bench"],
  village: ["forge", "kitchen", "herbalist-bench"],
  castle: ["forge", "kitchen", "enchanting-table"],
  fortress: ["forge", "alchemy-lab"],
  tavern: ["kitchen"],
  market: ["alchemy-lab", "herbalist-bench"],
  temple: ["alchemy-lab", "herbalist-bench", "enchanting-table"],
  ruins: [],
  dungeon: [],
  cave: [],
  "forest-camp": ["herbalist-bench", "kitchen"],
  port: ["forge", "kitchen"],
  academy: ["alchemy-lab", "enchanting-table"],
  "hidden-settlement": ["herbalist-bench", "kitchen"],
  landmark: [],
};

export function stationsAtLocation(type: LocationType): CraftingStation[] {
  return STATIONS_BY_LOCATION[type] ?? [];
}

export function currentStations(campaign: Campaign): CraftingStation[] {
  const location = campaign.world.locations.find((item) => item.id === campaign.world.currentLocationId);
  return location ? stationsAtLocation(location.type) : [];
}

export function stationAvailable(campaign: Campaign, station: CraftingStation): boolean {
  if (station === "any") return true;
  return currentStations(campaign).includes(station);
}

export interface CraftResult {
  success: boolean;
  message: string;
  check?: SkillCheckResult;
  itemId?: string;
}

export function canCraft(campaign: Campaign, recipe: Recipe): { ok: boolean; reason?: string } {
  if (!stationAvailable(campaign, recipe.station)) {
    return { ok: false, reason: `Requires a ${STATION_LABEL[recipe.station].toLowerCase()}.` };
  }
  const skillRank = effectiveSkill(campaign, recipe.skillId);
  if (skillRank < 1) {
    return { ok: false, reason: `Requires at least one rank in ${recipe.skillId}.` };
  }
  for (const ingredient of recipe.ingredients) {
    if (!hasItem(campaign.inventory, ingredient.itemId, ingredient.quantity)) {
      return { ok: false, reason: `Missing ${ingredient.quantity} × ${getItem(ingredient.itemId)?.name ?? ingredient.itemId}.` };
    }
  }
  return { ok: true };
}

export function craft(campaign: Campaign, recipe: Recipe): CraftResult {
  const availability = canCraft(campaign, recipe);
  if (!availability.ok) return { success: false, message: availability.reason ?? "You cannot craft that here." };

  const requirements = meetsAllRequirements(campaign, getItem(recipe.output.itemId)?.requirements);
  if (!requirements.met) {
    return { success: false, message: requirements.unmet.map((item) => item.reason).join(", ") };
  }

  // Consume ingredients only once all validation has passed.
  for (const ingredient of recipe.ingredients) removeItem(campaign, ingredient.itemId, ingredient.quantity);

  const location = campaign.world.locations.find((item) => item.id === campaign.world.currentLocationId);
  const equipment = equipmentBonuses(campaign.inventory);
  const check = performSkillCheck(
    campaign,
    {
      attributes: campaign.player.attributes,
      skills: campaign.player.skills,
      level: campaign.player.level,
    },
    { skill: recipe.skillId, difficulty: recipe.dc, modifier: location?.prosperity ? 1 : 0 },
    `craft:${recipe.id}:${campaign.world.day}`,
    {
      equipmentSkillBonus: equipment.skills[recipe.skillId] ?? 0,
      wounded: campaign.player.hp < campaign.player.maxHp * 0.3,
    }
  );

  advanceTime(campaign, 1);
  if (check.success) {
    const added = addItem(campaign, recipe.output.itemId, recipe.output.quantity);
    if (!added.added) {
      // Materials are still spent; put the output into the world as a "lost" result.
      return {
        success: false,
        check,
        message: `You finish the work, but have nowhere to carry it (${added.reason}).`,
      };
    }
    campaign.flags.crafted = true;
    grantXp(campaign, 12 + Math.max(0, recipe.dc - 10) * 2);
    return {
      success: true,
      check,
      itemId: recipe.output.itemId,
      message: `Crafted ${getItem(recipe.output.itemId)?.name ?? recipe.output.itemId}.`,
    };
  }

  return {
    success: false,
    check,
    message: "The work fails. The materials are spent, but you learned something.",
  };
}