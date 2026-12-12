import type { AttributeKey, Campaign, ChronicleEntry } from "../domain/types";
import { clamp, levelFromXp, makeId, xpToNextLevel } from "./core";
import { attributeModifier } from "./core";

export interface LevelUpResult {
  leveled: boolean;
  fromLevel: number;
  toLevel: number;
}

const ATTRIBUTE_LABEL: Record<AttributeKey, string> = {
  strength: "Strength",
  dexterity: "Dexterity",
  intelligence: "Intelligence",
  wisdom: "Wisdom",
  charisma: "Charisma",
  constitution: "Constitution",
  arcana: "Arcana",
};

export function grantXp(campaign: Campaign, amount: number): LevelUpResult {
  const fromLevel = campaign.player.level;
  const modifier = amount > 0 ? 1 : 0;
  campaign.player.xp = Math.max(0, campaign.player.xp + amount * modifier);
  const derivedLevel = levelFromXp(campaign.player.xp);
  if (derivedLevel <= campaign.player.level) {
    return { leveled: false, fromLevel, toLevel: campaign.player.level };
  }

  while (campaign.player.level < derivedLevel) {
    campaign.player.level += 1;
    const conModifier = attributeModifier(campaign.player.attributes.constitution);
    campaign.player.maxHp += 6 + Math.max(0, conModifier);
    campaign.player.hp = campaign.player.maxHp;
    campaign.player.progression.unspentAttributePoints += 1;
    campaign.player.progression.unspentSkillPoints += 1;
    campaign.player.progression.milestones.push(`Reached level ${campaign.player.level}`);
    campaign.chronicle.push(makeChronicle(campaign, {
      category: "milestone",
      title: `Level ${campaign.player.level}`,
      description: `${campaign.player.name} reaches level ${campaign.player.level}.`,
      importance: 4,
    }));
  }

  return { leveled: true, fromLevel, toLevel: campaign.player.level };
}

function makeChronicle(
  campaign: Campaign,
  input: Pick<ChronicleEntry, "category" | "title" | "description"> & {
    importance?: number;
    participants?: string[];
    locationId?: string;
    consequences?: string;
    relatedEntityIds?: string[];
  }
): ChronicleEntry {
  return {
    id: makeId("chron"),
    day: campaign.world.day,
    hour: campaign.world.hour,
    category: input.category,
    title: input.title,
    description: input.description,
    participants: input.participants ?? [campaign.player.name],
    locationId: input.locationId ?? campaign.world.currentLocationId,
    consequences: input.consequences,
    relatedEntityIds: input.relatedEntityIds ?? [],
    importance: input.importance ?? 2,
    createdAt: new Date().toISOString(),
  };
}

export function allocateAttribute(campaign: Campaign, attribute: AttributeKey): { success: boolean; message: string } {
  if (campaign.player.progression.unspentAttributePoints <= 0) {
    return { success: false, message: "No attribute points available." };
  }
  if (campaign.player.attributes[attribute] >= 20) {
    return { success: false, message: `${ATTRIBUTE_LABEL[attribute]} is already at its maximum.` };
  }
  campaign.player.attributes[attribute] += 1;
  campaign.player.progression.unspentAttributePoints -= 1;
  if (attribute === "constitution") {
    campaign.player.maxHp += 2;
    campaign.player.hp += 2;
  }
  return { success: true, message: `${ATTRIBUTE_LABEL[attribute]} increased.` };
}

export function allocateSkill(campaign: Campaign, skillId: string): { success: boolean; message: string } {
  if (campaign.player.progression.unspentSkillPoints <= 0) {
    return { success: false, message: "No skill points available." };
  }
  const current = campaign.player.skills[skillId] ?? 0;
  if (current >= 5) return { success: false, message: "That skill is already at its maximum." };
  campaign.player.skills[skillId] = current + 1;
  campaign.player.progression.unspentSkillPoints -= 1;
  return { success: true, message: "Skill improved." };
}

export function grantAbility(campaign: Campaign, abilityId: string): boolean {
  if (campaign.player.abilities.includes(abilityId)) return false;
  campaign.player.abilities.push(abilityId);
  return true;
}

export function awardCheckXp(success: boolean, difficulty: number, critical: boolean): number {
  const base = Math.max(4, difficulty - 8);
  const value = success ? base : Math.max(1, Math.floor(base / 3));
  return critical ? value * 2 : value;
}

export function xpProgress(campaign: Campaign) {
  return xpToNextLevel(campaign.player.xp);
}

export function clampXp(campaign: Campaign): void {
  campaign.player.xp = Math.max(0, campaign.player.xp);
  campaign.player.hp = clamp(campaign.player.hp, 0, campaign.player.maxHp);
}

export function describeProgression(campaign: Campaign): string {
  const progress = xpProgress(campaign);
  return `Level ${campaign.player.level} · ${progress.current}/${progress.required} XP`;
}