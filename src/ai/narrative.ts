import type {
  Campaign,
  EncounterBlueprint,
  NPC,
  Quest,
  SkillCheckResult,
} from "../game/domain/types";
import { questFromProposal, type QuestProposal } from "../game/engine/questGenerator";
import { sanitizeText, safeText } from "../game/engine/validation";
import { buildInterpretContext, buildLoreContext, buildOutcomeContext, buildQuestProposalContext, buildSceneContext, buildSummaryContext, type ContextOptions } from "./context";
import { generateStructured } from "./gateway";
import {
  interpretSystem,
  loreSystem,
  narrationSystem,
  outcomeSystem,
  questSystem,
  summarySystem,
} from "./prompts";
import {
  INTERPRET_SCHEMA,
  LORE_SCHEMA,
  NARRATION_SCHEMA,
  OUTCOME_SCHEMA,
  QUEST_SCHEMA,
  SUMMARY_SCHEMA,
} from "./schemas";

export interface EncounterNarration {
  title: string;
  paragraphs: string[];
  npcDialogue: string;
  scenePrompt: string;
  choiceFlavor: { optionId: string; label: string }[];
  continuityNotes: string[];
}

export interface NarrationOptions extends ContextOptions {
  signal?: AbortSignal;
}

function record(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function stringList(value: unknown, limit: number, maxLength: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => sanitizeText(item, maxLength))
    .filter((item) => item.length > 0)
    .slice(0, limit);
}

export function parseNarration(
  value: unknown,
  blueprint: EncounterBlueprint
): EncounterNarration | undefined {
  const data = record(value);
  if (!data) return undefined;
  const title = safeText(data.title, 120) ? sanitizeText(data.title, 120) : undefined;
  const paragraphs = stringList(data.paragraphs, 5, 700);
  const scenePrompt = safeText(data.scenePrompt, 800)
    ? sanitizeText(data.scenePrompt, 800)
    : undefined;
  if (!title || paragraphs.length === 0 || !scenePrompt) return undefined;
  const validOptionIds = new Set(blueprint.options.map((option) => option.id));
  const choiceFlavor: EncounterNarration["choiceFlavor"] = [];
  if (Array.isArray(data.choiceFlavor)) {
    for (const entry of data.choiceFlavor.slice(0, 6)) {
      const item = record(entry);
      if (!item) continue;
      const optionId = typeof item.optionId === "string" ? item.optionId : "";
      if (!validOptionIds.has(optionId)) continue;
      if (!safeText(item.label, 170)) continue;
      if (choiceFlavor.some((flavour) => flavour.optionId === optionId)) continue;
      choiceFlavor.push({ optionId, label: sanitizeText(item.label, 170) });
    }
  }
  const npcDialogue =
    typeof data.npcDialogue === "string" ? sanitizeText(data.npcDialogue, 700) : "";
  return {
    title,
    paragraphs,
    npcDialogue,
    scenePrompt,
    choiceFlavor,
    continuityNotes: stringList(data.continuityNotes, 4, 240),
  };
}

/** AI narrates the scene but cannot change its mechanical options. */
export function mergeNarration(
  blueprint: EncounterBlueprint,
  narration: EncounterNarration
): EncounterBlueprint {
  const labels = new Map(narration.choiceFlavor.map((entry) => [entry.optionId, entry.label]));
  return {
    ...blueprint,
    title: narration.title,
    paragraphs: narration.paragraphs,
    npcDialogue: narration.npcDialogue || blueprint.npcDialogue,
    scenePrompt: narration.scenePrompt,
    source: "ai",
    options: blueprint.options.map((option) => ({
      ...option,
      label: labels.get(option.id) ?? option.label,
    })),
  };
}

const recentNarrationSignatures = new Map<string, Set<string>>();

function isRepetitiveNarration(campaign: Campaign, narration: EncounterNarration): boolean {
  const signature = `${narration.title}::${narration.paragraphs[0]?.slice(0, 140) ?? ""}`.toLowerCase();
  const seen = recentNarrationSignatures.get(campaign.id) ?? new Set<string>();
  if (seen.has(signature)) return true;
  seen.add(signature);
  while (seen.size > 30) {
    const first = seen.values().next().value;
    if (first) seen.delete(first);
  }
  recentNarrationSignatures.set(campaign.id, seen);
  return false;
}

export async function narrateEncounter(
  campaign: Campaign,
  blueprint: EncounterBlueprint,
  options: NarrationOptions = {}
): Promise<EncounterNarration | undefined> {
  const result = await generateStructured({
    task: "narrative",
    system: narrationSystem(campaign),
    user: buildSceneContext(campaign, blueprint, options),
    schemaName: "scene_narration",
    schema: NARRATION_SCHEMA,
    signal: options.signal,
  });
  if (!result.data) return undefined;
  const parsed = parseNarration(result.data, blueprint);
  if (!parsed) return undefined;
  if (isRepetitiveNarration(campaign, parsed)) return undefined;
  return parsed;
}

export async function narrateOutcome(
  campaign: Campaign,
  blueprint: EncounterBlueprint,
  optionLabel: string,
  success: boolean,
  check: SkillCheckResult | undefined,
  appliedLabels: string[],
  options: NarrationOptions = {}
): Promise<string | undefined> {
  const checkSummary = check
    ? `d20 ${check.roll} + attribute ${check.attributeModifier} + skill ${check.skillModifier} + situational ${check.situationalModifier} = ${check.total} against DC ${check.difficulty} (${success ? "success" : "failure"})`
    : undefined;
  const result = await generateStructured({
    task: "outcome",
    system: outcomeSystem(campaign),
    user: buildOutcomeContext(
      campaign,
      blueprint,
      optionLabel,
      success,
      checkSummary,
      appliedLabels,
      options.contentBoundaries
    ),
    schemaName: "outcome_narration",
    schema: OUTCOME_SCHEMA,
    signal: options.signal,
  });
  if (!result.data) return undefined;
  const data = record(result.data);
  if (!data || !safeText(data.text, 1200)) return undefined;
  return sanitizeText(data.text, 1200);
}

export interface FreeTextInterpretation {
  reply: string;
  optionId?: string;
}

export function fallbackInterpretation(
  campaign: Campaign,
  blueprint: EncounterBlueprint,
  input: string
): FreeTextInterpretation {
  const lower = input.toLowerCase();
  const npc = blueprint.npcId
    ? campaign.npcs.find((item) => item.id === blueprint.npcId)
    : undefined;
  const find = (test: (option: EncounterBlueprint["options"][number]) => boolean) =>
    blueprint.options.find((option) => test(option) && !option.requires);
  const option =
    (/\b(attack|fight|kill|strike|draw|steel)\b/.test(lower)
      ? find((item) => item.tone === "hostile" || /fight|draw|face|deeper/i.test(item.label))
      : undefined) ??
    (/\b(pay|buy|coin|gold)\b/.test(lower)
      ? find((item) => /pay|buy|round/i.test(item.label))
      : undefined) ??
    (/\b(leave|goodbye|farewell|go|back|withdraw)\b/.test(lower)
      ? find((item) => /leave|withdraw|move on|back/i.test(item.label))
      : undefined) ??
    (/\b(ask|talk|speak|tell|kind|help)\b/.test(lower)
      ? find((item) => item.tone === "kind")
      : undefined);

  const reply = npc
    ? `${npc.name} considers your words. "${
        option
          ? "That is one way to put it. If you mean it, say so plainly."
          : "I hear you. Whether I can do anything about it is another matter."
      }"`
    : "Your words land in the quiet. Nothing answers directly, but the moment has changed shape.";
  return {
    reply: reply.slice(0, 600),
    optionId: option?.id,
  };
}

export async function interpretFreeText(
  campaign: Campaign,
  blueprint: EncounterBlueprint,
  input: string,
  options: NarrationOptions = {}
): Promise<FreeTextInterpretation> {
  const result = await generateStructured({
    task: "interpret",
    system: interpretSystem(campaign),
    user: buildInterpretContext(campaign, blueprint, input, options.contentBoundaries),
    schemaName: "free_text_interpretation",
    schema: INTERPRET_SCHEMA,
    signal: options.signal,
  });
  if (!result.data) return fallbackInterpretation(campaign, blueprint, input);
  const data = record(result.data);
  if (!data || !safeText(data.reply, 700)) {
    return fallbackInterpretation(campaign, blueprint, input);
  }
  const optionId =
    typeof data.suggestedOptionId === "string" &&
    blueprint.options.some((option) => option.id === data.suggestedOptionId)
      ? data.suggestedOptionId
      : undefined;
  return {
    reply: sanitizeText(data.reply, 700),
    optionId,
  };
}

export async function proposeQuestWithAI(
  campaign: Campaign,
  options: NarrationOptions = {}
): Promise<Quest | undefined> {
  const result = await generateStructured({
    task: "quest",
    system: questSystem(campaign),
    user: buildQuestProposalContext(campaign, options.contentBoundaries),
    schemaName: "quest_proposal",
    schema: QUEST_SCHEMA,
    signal: options.signal,
  });
  if (!result.data) return undefined;
  const data = record(result.data);
  if (!data) return undefined;
  if (
    !safeText(data.title, 120) ||
    !safeText(data.description, 700) ||
    !safeText(data.category, 40) ||
    !safeText(data.giverNpcId, 120) ||
    !safeText(data.locationId, 120) ||
    !Array.isArray(data.objectiveTypes)
  ) {
    return undefined;
  }
  const proposal: QuestProposal = {
    title: sanitizeText(data.title, 120),
    description: sanitizeText(data.description, 700),
    category: sanitizeText(data.category, 40),
    giverNpcId: sanitizeText(data.giverNpcId, 120),
    locationId: sanitizeText(data.locationId, 120),
    objectiveTypes: data.objectiveTypes
      .filter((item): item is string => typeof item === "string")
      .slice(0, 4),
    moralTone: typeof data.moralTone === "string" ? sanitizeText(data.moralTone, 120) : "",
  };
  return questFromProposal(campaign, proposal);
}

export interface WorldLore {
  title: string;
  summary: string;
  body: string;
}

export async function generateWorldLore(
  campaign: Campaign,
  locationId: string,
  options: NarrationOptions = {}
): Promise<WorldLore | undefined> {
  const result = await generateStructured({
    task: "world",
    system: loreSystem(campaign),
    user: buildLoreContext(campaign, locationId, options.contentBoundaries),
    schemaName: "world_lore",
    schema: LORE_SCHEMA,
    signal: options.signal,
  });
  if (!result.data) return undefined;
  const data = record(result.data);
  if (!data || !safeText(data.title, 120) || !safeText(data.summary, 320) || !safeText(data.body, 5000)) {
    return undefined;
  }
  return {
    title: sanitizeText(data.title, 120),
    summary: sanitizeText(data.summary, 320),
    body: sanitizeText(data.body, 5000),
  };
}

export async function summarizeCampaignWithAI(
  campaign: Campaign,
  signal?: AbortSignal
): Promise<string | undefined> {
  const result = await generateStructured({
    task: "summary",
    system: summarySystem(),
    user: buildSummaryContext(campaign),
    schemaName: "campaign_summary",
    schema: SUMMARY_SCHEMA,
    signal,
  });
  if (!result.data) return undefined;
  const data = record(result.data);
  if (!data || !safeText(data.summary, 900)) return undefined;
  return sanitizeText(data.summary, 900);
}

/** The cheapest offline summary; used when the model is unavailable. */
export function fallbackSummary(campaign: Campaign): string {
  const location =
    campaign.world.locations.find((item) => item.id === campaign.world.currentLocationId)?.name ?? "the road";
  const active = campaign.quests.filter((quest) => quest.status === "active");
  const main = active.find((quest) => quest.isMain);
  const companions = campaign.npcs.filter((npc) => npc.companion?.recruited).map((npc) => npc.name);
  return [
    `${campaign.player.name} is ${location} in ${campaign.world.name}`,
    `at level ${campaign.player.level}, chapter ${campaign.chapter}.`,
    main ? `The immediate goal is "${main.title}".` : "No main objective is active.",
    companions.length > 0 ? `Travelling with ${companions.join(", ")}.` : "Travelling alone.",
    active.length > 1 ? `${active.length} active leads remain.` : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export function sceneNpc(campaign: Campaign, blueprint: EncounterBlueprint): NPC | undefined {
  return blueprint.npcId ? campaign.npcs.find((npc) => npc.id === blueprint.npcId) : undefined;
}