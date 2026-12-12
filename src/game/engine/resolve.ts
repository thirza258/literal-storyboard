import type {
  AppliedEffect,
  Campaign,
  CombatState,
  EncounterBlueprint,
  EncounterOption,
  SceneResult,
  SkillCheckResult,
} from "../domain/types";
import { makeCampaignEnding } from "../data/endings";
import { startCombat } from "./combat";
import { addChronicle } from "./chronicle";
import { performSkillCheck } from "./core";
import { applyEffects } from "./effects";
import { equipmentBonuses } from "./inventory";
import { skillAttribute } from "../data/skills";
import { meetsAllRequirements } from "./requirements";
import { grantXp } from "./progression";
import { syncInventoryObjectives, syncQuestCompletion } from "./quests";

export interface SceneResolution {
  success: boolean;
  text: string;
  check?: SkillCheckResult;
  effects: AppliedEffect[];
  combat?: CombatState;
  ending?: Campaign["ending"];
  levelUp?: { from: number; to: number };
}

function classicOutcome(campaign: Campaign): Campaign["ending"] | undefined {
  if (!campaign.classic || campaign.ending) return undefined;
  const { allies, enemies, winMargin } = campaign.classic;
  if (allies >= enemies + winMargin || enemies >= allies + winMargin) {
    const ending = makeCampaignEnding(campaign);
    campaign.ending = ending;
    campaign.status = "completed";
    campaign.summary = ending.description;
    addChronicle(campaign, {
      category: "milestone",
      title: ending.title,
      description: ending.description,
      importance: 5,
    });
    return ending;
  }
  return undefined;
}

export function resolveEncounterOption(
  campaign: Campaign,
  blueprint: EncounterBlueprint,
  option: EncounterOption
): SceneResolution {
  const eligibility = meetsAllRequirements(campaign, option.requires);
  if (!eligibility.met) {
    return {
      success: false,
      text: `You cannot take that path: ${eligibility.unmet.map((item) => item.reason).join(", ")}.`,
      effects: [],
    };
  }

  const equipment = equipmentBonuses(campaign.inventory);
  const beforeLevel = campaign.player.level;
  let check: SkillCheckResult | undefined;
  let success = true;
  if (option.check) {
    const checkAttribute = option.check.attribute ?? (option.check.skill ? skillAttribute(option.check.skill) : undefined);
    check = performSkillCheck(
      campaign,
      {
        attributes: campaign.player.attributes,
        skills: campaign.player.skills,
        level: campaign.player.level,
      },
      option.check,
      `scene:${blueprint.id}:${option.id}`,
      {
        equipmentAttributeBonus: checkAttribute ? equipment.attributes[checkAttribute] ?? 0 : 0,
        equipmentSkillBonus: option.check.skill ? equipment.skills[option.check.skill] ?? 0 : 0,
        wounded: campaign.player.hp < campaign.player.maxHp * 0.3,
      }
    );
    success = check.success;
    grantXp(campaign, Math.max(2, Math.round((option.check.difficulty - 7) / 2)) + (success ? 4 : 1));
    if (check.criticalSuccess) grantXp(campaign, 6);
  }

  const effectsToApply = success ? option.successEffects : option.failureEffects;
  const applied = applyEffects(campaign, effectsToApply);
  syncInventoryObjectives(campaign);

  const text = success ? option.successText : option.failureText;
  const paragraphs = success ? [option.successText] : [option.failureText];
  if (check) {
    paragraphs.push(
      check.criticalSuccess
        ? "The dice come up perfectly. The moment turns in your favour."
        : check.criticalFailure
          ? "The attempt fails in a way you will be explaining for a while."
          : success
            ? "The attempt succeeds."
            : "The attempt falls short."
    );
  }

  let combat: CombatState | undefined;
  if (option.next === "combat" && option.combat && campaign.player.hp > 0) {
    combat = startCombat(campaign, option.combat);
    if (combat) {
      paragraphSafe(paragraphs).push("The fight begins.");
      addChronicle(campaign, {
        category: "battle",
        title: "A fight begins",
        description: option.label,
        importance: 2,
        locationId: campaign.world.currentLocationId,
      });
    }
  }

  syncQuestCompletion(campaign);
  const ending = classicOutcome(campaign) ?? campaign.ending;
  const levelUp = campaign.player.level > beforeLevel ? { from: beforeLevel, to: campaign.player.level } : undefined;

  // Compose a SceneResult-shaped object for the UI. Keeping it here means the
  // store never has to re-derive which branch was taken.
  const result: SceneResult = {
    title: success ? "It works" : "It does not go as planned",
    paragraphs,
    outcome: success ? "success" : "failure",
    check,
    effects: applied,
    combat,
    ended: Boolean(ending) || option.next === "end",
  };
  void result;
  void text;

  return {
    success,
    text,
    check,
    effects: applied,
    combat,
    ending,
    levelUp,
  };
}

function paragraphSafe(paragraphs: string[]): string[] {
  return paragraphs;
}