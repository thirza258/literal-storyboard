import type { Campaign, SkillCheckResult, SkillCheckSpec } from "../domain/types";
import { skillAttribute } from "../data/skills";
import { rollD20 } from "../random";

export function makeId(prefix: string): string {
  const cryptoObj = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
  if (cryptoObj?.randomUUID) return `${prefix}_${cryptoObj.randomUUID()}`;
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "entry";
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function attributeModifier(value: number): number {
  return Math.floor((value - 10) / 2);
}

export interface CheckActor {
  attributes: import("../domain/types").Attributes;
  skills: Record<string, number>;
  level?: number;
}

export interface SituationalContext {
  difficultyModifier?: number;
  /** Equipment bonuses from the player's equipped items. */
  equipmentSkillBonus?: number;
  equipmentAttributeBonus?: number;
  wounded?: boolean;
  inspired?: boolean;
}

export function computeCheckModifiers(
  actor: CheckActor,
  spec: SkillCheckSpec,
  context: SituationalContext = {}
) {
  const skillId = spec.skill;
  const resolvedAttribute =
    spec.attribute ??
    (skillId ? skillAttribute(skillId) : undefined) ??
    "wisdom";
  const attributeModifierValue =
    attributeModifier(actor.attributes[resolvedAttribute]) +
    (context.equipmentAttributeBonus ?? 0);
  const skillModifierValue = skillId ? (actor.skills[skillId] ?? 0) + (context.equipmentSkillBonus ?? 0) : 0;
  let situational = spec.modifier ?? 0;
  if (context.wounded) situational -= 2;
  if (context.inspired) situational += 1;
  return {
    attribute: resolvedAttribute,
    attributeModifier: attributeModifierValue,
    skillModifier: skillModifierValue,
    situationalModifier: situational,
  };
}

/** Performs a deterministic check and advances the campaign's rng counter. */
export function performSkillCheck(
  campaign: Campaign,
  actor: CheckActor,
  spec: SkillCheckSpec,
  salt: string,
  context: SituationalContext = {}
): SkillCheckResult {
  const roll = rollD20(campaign.seed, campaign.rngCounter, `${salt}:${spec.skill ?? spec.attribute}`);
  campaign.rngCounter += 1;
  const mods = computeCheckModifiers(actor, spec, context);
  const total = roll + mods.attributeModifier + mods.skillModifier + mods.situationalModifier;
  const criticalSuccess = roll === 20;
  const criticalFailure = roll === 1;
  const success = criticalSuccess || (!criticalFailure && total >= spec.difficulty);
  return {
    roll,
    attributeModifier: mods.attributeModifier,
    skillModifier: mods.skillModifier,
    situationalModifier: mods.situationalModifier,
    total,
    difficulty: spec.difficulty,
    success,
    criticalSuccess,
    criticalFailure,
    skill: spec.skill,
    attribute: mods.attribute,
  };
}

export function xpForLevel(level: number): number {
  // Cumulative XP required to *reach* this level.
  if (level <= 1) return 0;
  let total = 0;
  for (let current = 2; current <= level; current++) {
    total += 90 + (current - 2) * 65;
  }
  return total;
}

export function levelFromXp(xp: number): number {
  let level = 1;
  while (level < 20 && xp >= xpForLevel(level + 1)) level += 1;
  return level;
}

export function xpToNextLevel(xp: number): { next: number; required: number; current: number; percent: number } {
  const level = levelFromXp(xp);
  const floor = xpForLevel(level);
  const ceiling = xpForLevel(level + 1);
  const required = ceiling - floor;
  const current = xp - floor;
  return {
    next: level + 1,
    required,
    current,
    percent: required <= 0 ? 100 : clamp(Math.round((current / required) * 100), 0, 100),
  };
}

export function ordinal(value: number): string {
  const remainder10 = value % 10;
  const remainder100 = value % 100;
  if (remainder10 === 1 && remainder100 !== 11) return `${value}st`;
  if (remainder10 === 2 && remainder100 !== 12) return `${value}nd`;
  if (remainder10 === 3 && remainder100 !== 13) return `${value}rd`;
  return `${value}th`;
}

export function formatTime(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24;
  const h = Math.floor(normalized);
  const minutes = Math.round((normalized - h) * 60);
  const suffix = h >= 12 ? "PM" : "AM";
  const display = h % 12 === 0 ? 12 : h % 12;
  return `${display}:${minutes.toString().padStart(2, "0")} ${suffix}`;
}

export function timeOfDay(hour: number): "dawn" | "morning" | "afternoon" | "dusk" | "night" {
  if (hour < 5) return "night";
  if (hour < 8) return "dawn";
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  if (hour < 20) return "dusk";
  return "night";
}