import type { Campaign, EncounterBlueprint, NPC, Quest } from "../game/domain/types";
import { NARRATIVE_STYLES, THEMES } from "../game/data/themes";
import { getItem } from "../game/data/items";
import { retrieveMemories } from "../game/engine/companions";
import { getPursuitObjective } from "../game/engine/quests";

const MAX_CONTEXT_CHARS = 12_000;

function styleDirective(campaign: Campaign): string {
  const style = NARRATIVE_STYLES.find((item) => item.id === campaign.narrativeStyle);
  return `${style?.label ?? "Cinematic"}: ${style?.description ?? "Clear, vivid, consequence-aware prose."}`;
}

function playerBlock(campaign: Campaign): string {
  const player = campaign.player;
  return [
    `Player: ${player.name}, level ${player.level} ${player.classId}, ${player.ancestry}, ${player.background}.`,
    `HP ${player.hp}/${player.maxHp}. Traits: ${player.personalityTraits.join(", ")}.`,
    `Inventory highlights: ${campaign.inventory.entries
      .slice(0, 8)
      .map((entry) => `${getItem(entry.itemId)?.name ?? entry.itemId} ×${entry.quantity}`)
      .join(", ") || "nothing of note"}. Gold: ${campaign.inventory.gold}.`,
  ].join(" ");
}

function factionBlock(campaign: Campaign): string {
  const discovered = campaign.factions.filter((faction) => faction.discovered);
  if (discovered.length === 0) return "Known factions: none yet.";
  return `Known factions: ${discovered
    .map((faction) => `${faction.name} (${faction.type}; player reputation ${faction.playerReputation})`)
    .join("; ")}.`;
}

function questBlock(campaign: Campaign): string {
  const active = campaign.quests.filter((quest) => quest.status === "active");
  if (active.length === 0) return "Active quests: none.";
  return active
    .slice(0, 5)
    .map((quest) => {
      const objective = getPursuitObjective(quest);
      return `Quest "${quest.title}": ${quest.description.slice(0, 160)}${
        objective ? ` Next objective: ${objective.description}` : ""
      }`;
    })
    .join("\n");
}

function npcBlock(campaign: Campaign, npc: NPC | undefined, terms: string[]): string {
  if (!npc) return "No specific NPC is present.";
  const memories = retrieveMemories(npc, terms, 4);
  return [
    `NPC: ${npc.name}, ${npc.title ?? npc.role}. ${npc.description}`,
    `Personality: ${npc.personalityTraits.join(", ")}. Motivations: ${npc.motivations.join("; ")}. Fears: ${npc.fears.join("; ")}. Beliefs: ${npc.beliefs.join("; ")}.`,
    `Relationship: trust ${npc.relationship.trust}, affection ${npc.relationship.affection}, respect ${npc.relationship.respect}, loyalty ${npc.relationship.loyalty}, fear ${npc.relationship.fear}, rivalry ${npc.relationship.rivalry}.`,
    `Current activity: ${npc.activity}.`,
    memories.length > 0
      ? `Relevant memories: ${memories.map((memory) => memory.summary).join(" | ")}`
      : "No significant shared memories yet.",
    npc.revealedSecrets.length > 0
      ? `Secrets the player already knows: ${npc.revealedSecrets.join(" | ")}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");
}

function recentHistory(campaign: Campaign): string {
  const entries = [...campaign.chronicle].slice(-6);
  if (entries.length === 0) return "Campaign history: just beginning.";
  return `Recent history:\n${entries
    .map((entry) => `- Day ${entry.day}: ${entry.title} — ${entry.description.slice(0, 180)}`)
    .join("\n")}`;
}

function localWorldBlock(campaign: Campaign): string {
  const location = campaign.world.locations.find((item) => item.id === campaign.world.currentLocationId);
  if (!location) return "Current location unknown.";
  const neighbours = location.connectedLocationIds
    .map((id) => campaign.world.locations.find((item) => item.id === id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item) && Boolean(item?.discovered))
    .slice(0, 5);
  const region = campaign.world.regions.find((item) => item.id === location.regionId);
  return [
    `Current location: ${location.name}, a ${location.type.replace(/-/g, " ")} in ${region?.name ?? "an unknown region"}.`,
    location.description,
    `Danger ${location.dangerLevel}/10, prosperity ${location.prosperity}/100, time ${campaign.world.day} ${campaign.world.hour}:00, weather: ${campaign.world.weather}.`,
    neighbours.length > 0
      ? `Known nearby roads: ${neighbours.map((item) => `${item.name} (${item.type})`).join(", ")}.`
      : "",
  ]
    .filter(Boolean)
    .join("\n");
}

function dialogueHistory(campaign: Campaign): string {
  const turns = campaign.dialogueHistory.slice(-6);
  if (turns.length === 0) return "Conversation history: none.";
  return `Recent conversation:\n${turns
    .map((turn) => `${turn.speaker}: ${turn.text.slice(0, 220)}`)
    .join("\n")}`;
}

function boundaries(campaign: Campaign, extra?: string): string {
  return [
    campaign.restrictions.trim(),
    extra?.trim(),
    "Do not invent named characters, factions, locations, items, or quests that are not listed in this context. Do not reveal secrets the player has not learned. Keep the established identities and current world state consistent.",
  ]
    .filter(Boolean)
    .join("\n");
}

function trimContext(text: string): string {
  return text.length <= MAX_CONTEXT_CHARS ? text : `${text.slice(0, MAX_CONTEXT_CHARS)}\n[Context truncated for budget]`;
}

export interface ContextOptions {
  contentBoundaries?: string;
}

/** Canonical context for scene narration and dialogue. */
export function buildSceneContext(
  campaign: Campaign,
  blueprint: EncounterBlueprint,
  options: ContextOptions = {}
): string {
  const npc = blueprint.npcId ? campaign.npcs.find((item) => item.id === blueprint.npcId) : undefined;
  const terms = [
    blueprint.title,
    blueprint.activityId ?? "",
    blueprint.questId ?? "",
    npc?.name ?? "",
    blueprint.tags.join(" "),
  ].filter(Boolean);
  const optionsBlock = blueprint.options
    .map(
      (option) =>
        `- [${option.id}] ${option.label} | tone: ${option.tone}${
          option.check ? ` | check: ${option.check.skill ?? option.check.attribute} DC ${option.check.difficulty}` : ""
        }`
    )
    .join("\n");
  const passage = blueprint.paragraphs.join("\n");

  return trimContext(
    [
      `CANONICAL WORLD: ${campaign.world.name}. Theme: ${THEMES[campaign.theme].label} — ${THEMES[campaign.theme].mood}.`,
      campaign.customLore.trim() ? `Player-authored lore: ${campaign.customLore.trim().slice(0, 1200)}` : "",
      `Chapter ${campaign.chapter}: ${campaign.chapterTitle}. Narrative style: ${styleDirective(campaign)}.`,
      `Campaign summary: ${campaign.summary}`,
      localWorldBlock(campaign),
      playerBlock(campaign),
      npcBlock(campaign, npc, terms),
      factionBlock(campaign),
      questBlock(campaign),
      recentHistory(campaign),
      dialogueHistory(campaign),
      `SCENE BLUEPRINT (the engine has already decided the mechanics; you write the prose and may only suggest replacement labels for these existing option ids):\n${optionsBlock}`,
      `Engine draft of the scene:\n${passage}`,
      `CONTENT BOUNDARIES:\n${boundaries(campaign, options.contentBoundaries)}`,
    ]
      .filter(Boolean)
      .join("\n\n")
  );
}

export function buildOutcomeContext(
  campaign: Campaign,
  blueprint: EncounterBlueprint,
  optionLabel: string,
  success: boolean,
  checkSummary: string | undefined,
  applied: string[],
  extraBoundaries?: string
): string {
  const npc = blueprint.npcId ? campaign.npcs.find((item) => item.id === blueprint.npcId) : undefined;
  return trimContext(
    [
      `CANONICAL WORLD: ${campaign.world.name}. ${THEMES[campaign.theme].label}. Style: ${styleDirective(campaign)}.`,
      localWorldBlock(campaign),
      playerBlock(campaign),
      `NPC: ${npc?.name ?? "none"} — ${npc?.personalityTraits.join(", ") ?? ""}. Relationship: ${
        npc ? JSON.stringify(npc.relationship) : "n/a"
      }.`,
      `The engine has resolved the player's action. Do not change the mechanics or invent additional consequences.`,
      `Scene: ${blueprint.title}. Player chose: "${optionLabel}". Resolved as: ${success ? "success" : "failure"}.`,
      checkSummary ? `Check: ${checkSummary}` : "",
      `Applied effects: ${applied.join("; ") || "none"}.`,
      `Write a short outcome beat (2–4 sentences) in the established style. End on a concrete image or consequence, not a question.`,
      `CONTENT BOUNDARIES:\n${boundaries(campaign, extraBoundaries)}`,
    ]
      .filter(Boolean)
      .join("\n\n")
  );
}

export function buildInterpretContext(
  campaign: Campaign,
  blueprint: EncounterBlueprint,
  playerText: string,
  extraBoundaries?: string
): string {
  const npc = blueprint.npcId ? campaign.npcs.find((item) => item.id === blueprint.npcId) : undefined;
  const options = blueprint.options
    .map((option) => `- ${option.id}: ${option.label} (${option.tone})`)
    .join("\n");
  return [
    `World: ${campaign.world.name}. Location: ${locationLabel(campaign)}. NPC: ${npc?.name ?? "none"}.`,
    `NPC personality: ${npc?.personalityTraits.join(", ") ?? "n/a"}. Relationship: ${npc?.relationship.trust ?? 0} trust.`,
    `The player typed: "${playerText.slice(0, 500)}"`,
    `Registered scene options:\n${options}`,
    "Your task: reply in character in 1–2 sentences. If the player's intent clearly matches one registered option, set suggestedOptionId to that id. If it does not match any option, leave suggestedOptionId empty and do not invent mechanical effects.",
    `Content boundaries: ${boundaries(campaign, extraBoundaries)}`,
  ].join("\n\n");
}

export function buildQuestProposalContext(campaign: Campaign, extraBoundaries?: string): string {
  const locations = campaign.world.locations
    .slice(0, 40)
    .map((location) => `${location.id}: ${location.name} (${location.type}, danger ${location.dangerLevel})`)
    .join("\n");
  const npcs = campaign.npcs
    .filter((npc) => npc.alive)
    .slice(0, 45)
    .map((npc) => `${npc.id}: ${npc.name}, ${npc.title ?? npc.role}, ${npc.locationId}`)
    .join("\n");
  const existing = campaign.quests.map((quest) => quest.title).slice(0, 25).join("; ");
  return [
    `World: ${campaign.world.name}. Theme: ${THEMES[campaign.theme].label}. Chapter: ${campaign.chapter}.`,
    `Campaign summary: ${campaign.summary}`,
    `Player: ${campaign.player.name}, level ${campaign.player.level}, ${campaign.player.classId}.`,
    `Existing quest titles: ${existing || "none"}.`,
    `Choose a giverNpcId and locationId from this registry only. Objective types must be one of: talk_npc, discover_location, collect_item, deliver_item, defeat_enemy, investigate_clue, make_decision, reach_location, recruit_companion, faction_reputation, complete_quest, survive_event.`,
    `LOCATIONS:\n${locations}`,
    `NPCS:\n${npcs}`,
    `Propose one side quest that fits the current world state. Keep the title under 90 characters. Do not contradict known history.`,
    `Content boundaries: ${boundaries(campaign, extraBoundaries)}`,
  ].join("\n\n");
}

export function buildLoreContext(campaign: Campaign, locationId: string, extraBoundaries?: string): string {
  const location = campaign.world.locations.find((item) => item.id === locationId);
  const region = campaign.world.regions.find((item) => item.id === location?.regionId);
  const faction = campaign.factions.find((item) => item.id === location?.controllingFactionId);
  const knownLore = campaign.codex
    .filter((entry) => entry.category === "lore" || entry.category === "history")
    .slice(-8)
    .map((entry) => entry.title)
    .join("; ");
  return [
    `World: ${campaign.world.name}. Theme: ${THEMES[campaign.theme].label} — ${THEMES[campaign.theme].mood}.`,
    `Location: ${location?.name ?? "unknown"} (${location?.type}), region ${region?.name ?? "unknown"}, controlled by ${faction?.name ?? "no one"}.`,
    location?.description ?? "",
    `Existing lore titles: ${knownLore || "none"}.`,
    `Player: ${campaign.player.name}. Chapter ${campaign.chapter}.`,
    `Write one local legend or discovery associated with this place. It must be consistent with the established world and must not name entities outside the registry.`,
    `Content boundaries: ${boundaries(campaign, extraBoundaries)}`,
  ].join("\n\n");
}

export function buildSummaryContext(campaign: Campaign): string {
  return [
    `World: ${campaign.world.name}. Theme: ${THEMES[campaign.theme].label}. Chapter ${campaign.chapter}: ${campaign.chapterTitle}.`,
    `Previous summary: ${campaign.summary}`,
    `Player: ${campaign.player.name}, level ${campaign.player.level}, at ${locationLabel(campaign)}.`,
    `Companions: ${campaign.npcs
      .filter((npc) => npc.companion?.recruited)
      .map((npc) => `${npc.name} (loyalty ${npc.companion?.loyalty ?? 0})`)
      .join(", ") || "none"}.`,
    questBlock(campaign),
    recentHistory(campaign),
    "Write a compact campaign summary of 2–3 sentences that preserves the most important decisions and current goal. Do not add new facts.",
  ].join("\n\n");
}

function locationLabel(campaign: Campaign): string {
  return (
    campaign.world.locations.find((item) => item.id === campaign.world.currentLocationId)?.name ?? "the road"
  );
}

export function buildChoiceHint(quest: Quest | undefined): string {
  if (!quest) return "";
  const objective = getPursuitObjective(quest);
  return objective ? `Tracked objective: ${objective.description}` : "";
}