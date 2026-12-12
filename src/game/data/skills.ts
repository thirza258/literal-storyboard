import type { SkillCategory, SkillDefinition, SkillRanks } from "../domain/types";

export const SKILLS: SkillDefinition[] = [
  // Combat
  { id: "athletics", name: "Athletics", category: "combat", attribute: "strength", description: "Climbing, shoving, and feats of raw strength." },
  { id: "swordsmanship", name: "Swordsmanship", category: "combat", attribute: "strength", description: "Blade work, duelling, and reading an opponent's guard." },
  { id: "archery", name: "Archery", category: "combat", attribute: "dexterity", description: "Bows, thrown weapons, and steady aim under pressure." },
  { id: "brawling", name: "Brawling", category: "combat", attribute: "constitution", description: "Unarmed fighting, grappling, and taking a hit." },
  { id: "tactics", name: "Tactics", category: "combat", attribute: "intelligence", description: "Battlefield positioning, ambushes, and command." },
  // Diplomacy
  { id: "persuasion", name: "Persuasion", category: "diplomacy", attribute: "charisma", description: "Convincing others through reason and sincerity." },
  { id: "deception", name: "Deception", category: "diplomacy", attribute: "charisma", description: "Misdirection, disguise, and a convincing lie." },
  { id: "intimidation", name: "Intimidation", category: "diplomacy", attribute: "charisma", description: "Applying pressure without necessarily drawing steel." },
  { id: "insight", name: "Insight", category: "diplomacy", attribute: "wisdom", description: "Reading motives, lies, and things left unsaid." },
  { id: "leadership", name: "Leadership", category: "leadership", attribute: "charisma", description: "Inspiring a party and holding a coalition together." },
  { id: "performance", name: "Performance", category: "diplomacy", attribute: "charisma", description: "Song, story, and command of an audience." },
  // Exploration
  { id: "stealth", name: "Stealth", category: "exploration", attribute: "dexterity", description: "Moving unseen and unheard." },
  { id: "lockpicking", name: "Lockpicking", category: "exploration", attribute: "dexterity", description: "Locks, mechanisms, and delicate sabotage." },
  { id: "tracking", name: "Tracking", category: "exploration", attribute: "wisdom", description: "Following signs, spoor, and trails." },
  { id: "navigation", name: "Navigation", category: "exploration", attribute: "wisdom", description: "Reading terrain, stars, and old roads." },
  { id: "acrobatics", name: "Acrobatics", category: "exploration", attribute: "dexterity", description: "Balance, tumbling, and narrow escapes." },
  // Survival
  { id: "survival", name: "Survival", category: "survival", attribute: "wisdom", description: "Camp craft, foraging, and enduring the wild." },
  { id: "herbalism", name: "Herbalism", category: "survival", attribute: "wisdom", description: "Identifying plants and preparing simples." },
  { id: "animalHandling", name: "Animal Handling", category: "survival", attribute: "wisdom", description: "Calming, riding, and reading animals." },
  { id: "firstAid", name: "First Aid", category: "survival", attribute: "wisdom", description: "Binding wounds and stabilising the dying." },
  // Crafting
  { id: "blacksmithing", name: "Blacksmithing", category: "crafting", attribute: "strength", description: "Forge work, repairs, and weapon smithing." },
  { id: "alchemy", name: "Alchemy", category: "crafting", attribute: "intelligence", description: "Distilling reagents into potent compounds." },
  { id: "cooking", name: "Cooking", category: "crafting", attribute: "wisdom", description: "Turning modest supplies into something sustaining." },
  { id: "enchanting", name: "Enchanting", category: "crafting", attribute: "arcana", description: "Binding intent into objects." },
  // Magic
  { id: "spellcasting", name: "Spellcasting", category: "magic", attribute: "arcana", description: "Shaping raw magic without losing control of it." },
  { id: "arcana", name: "Arcana", category: "magic", attribute: "intelligence", description: "Understanding symbols, ley lines, and old workings." },
  // Investigation
  { id: "investigation", name: "Investigation", category: "investigation", attribute: "intelligence", description: "Deduction from evidence and contradictions." },
  { id: "history", name: "History", category: "investigation", attribute: "intelligence", description: "Recalling the deeds and mistakes of the past." },
  { id: "perception", name: "Perception", category: "investigation", attribute: "wisdom", description: "Noticing what is out of place." },
];

export const SKILL_MAP: Record<string, SkillDefinition> = Object.fromEntries(
  SKILLS.map((skill) => [skill.id, skill])
);

export const SKILL_CATEGORIES: { id: SkillCategory; label: string }[] = [
  { id: "combat", label: "Combat" },
  { id: "diplomacy", label: "Diplomacy" },
  { id: "exploration", label: "Exploration" },
  { id: "survival", label: "Survival" },
  { id: "crafting", label: "Crafting" },
  { id: "magic", label: "Magic" },
  { id: "investigation", label: "Investigation" },
  { id: "leadership", label: "Leadership" },
];

export function emptySkillRanks(): SkillRanks {
  return Object.fromEntries(SKILLS.map((skill) => [skill.id, 0]));
}

export function skillName(id: string): string {
  return SKILL_MAP[id]?.name ?? id;
}

export function skillAttribute(id: string): SkillDefinition["attribute"] | undefined {
  return SKILL_MAP[id]?.attribute;
}