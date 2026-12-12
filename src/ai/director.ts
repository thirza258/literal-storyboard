import type { Campaign, EncounterBlueprint, SkillCheckResult } from "../game/domain/types";
import {
  fallbackInterpretation,
  fallbackSummary,
  generateWorldLore,
  interpretFreeText,
  narrateEncounter,
  narrateOutcome,
  proposeQuestWithAI,
  summarizeCampaignWithAI,
} from "./narrative";
import type { NarrationOptions } from "./narrative";

/**
 * The Narrative Director is the single entry point for AI work. It chooses a
 * task, assembles tiered context, routes to the role's model, validates the
 * response, and leaves mechanics to the deterministic engine.
 */
export const narrativeDirector = {
  narrateScene(campaign: Campaign, blueprint: EncounterBlueprint, options?: NarrationOptions) {
    return narrateEncounter(campaign, blueprint, options);
  },
  narrateOutcome(
    campaign: Campaign,
    blueprint: EncounterBlueprint,
    optionLabel: string,
    success: boolean,
    check: SkillCheckResult | undefined,
    appliedLabels: string[],
    options?: NarrationOptions
  ) {
    return narrateOutcome(campaign, blueprint, optionLabel, success, check, appliedLabels, options);
  },
  interpret(campaign: Campaign, blueprint: EncounterBlueprint, input: string, options?: NarrationOptions) {
    return interpretFreeText(campaign, blueprint, input, options);
  },
  proposeQuest(campaign: Campaign, options?: NarrationOptions) {
    return proposeQuestWithAI(campaign, options);
  },
  generateLore(campaign: Campaign, locationId: string, options?: NarrationOptions) {
    return generateWorldLore(campaign, locationId, options);
  },
  summarize(campaign: Campaign, signal?: AbortSignal) {
    return summarizeCampaignWithAI(campaign, signal);
  },
  fallbackSummary,
  fallbackInterpretation,
};

export type NarrativeDirector = typeof narrativeDirector;

export const AI_PIPELINE = [
  "Validate the player's action against the engine",
  "Load the campaign snapshot",
  "Retrieve immediate, local, campaign, historical, and canonical context",
  "Decide whether generation is necessary",
  "Route to the task's model configuration",
  "Validate the structured response",
  "Validate lore and entity references",
  "Validate proposed effects against the rule registry",
  "Apply accepted effects through the deterministic engine",
  "Record the chronicle event",
  "Persist the campaign",
  "Return the narrative response",
] as const;