import type {
  Campaign,
  ChoiceTone,
  CombatSetup,
  EncounterBlueprint,
  EncounterOption,
  GameEffect,
  NPC,
  Quest,
  SkillCheckSpec,
  WorldLocation,
} from "../domain/types";
import { DIFFICULTY_CONFIG } from "../data/characterOptions";
import { THEMES } from "../data/themes";
import { enemiesForBiome, getEnemy } from "../data/enemies";
import { abilitiesForClass } from "../data/abilities";
import { getItem } from "../data/items";
import { createRng, hashString, type Rng } from "../random";
import { clamp, makeId, timeOfDay } from "./core";
import {
  getPursuitObjective,
  questById,
} from "./quests";
import {
  activeCompanions,
  currentScheduleActivity,
  npcsAtLocation,
  recruitableNpcsAtLocation,
} from "./companions";

const STYLE = "painterly fantasy scene, cinematic lighting, wide establishing shot, no people, no text";

function difficultyDc(campaign: Campaign, base: number): number {
  return clamp(base + DIFFICULTY_CONFIG[campaign.difficulty].dcModifier, 5, 30);
}

function sceneRng(campaign: Campaign, salt: string): Rng {
  return createRng(hashString(`${campaign.seed}:${campaign.rngCounter}:${salt}`));
}

function locationOf(campaign: Campaign, id?: string): WorldLocation | undefined {
  return campaign.world.locations.find((location) => location.id === (id ?? campaign.world.currentLocationId));
}

function currentLocation(campaign: Campaign): WorldLocation {
  return locationOf(campaign) ?? campaign.world.locations[0];
}

function scenePrompt(campaign: Campaign, location: WorldLocation, detail = ""): string {
  const theme = THEMES[campaign.theme];
  return `${detail || location.name}, a ${location.type.replace(/-/g, " ")} in ${location.biome.replace(/-/g, " ")}, ${campaign.world.weather}, ${timeOfDay(campaign.world.hour)} light. ${theme.artStyle}. ${STYLE}.`;
}

function check(skill: string, dc: number, reason: string, modifier = 0): SkillCheckSpec {
  return { skill, difficulty: dc, reason, modifier };
}

function option(input: {
  id: string;
  label: string;
  tone: ChoiceTone;
  description?: string;
  requires?: EncounterOption["requires"];
  check?: SkillCheckSpec;
  success: {
    text: string;
    effects: GameEffect[];
  };
  failure?: {
    text: string;
    effects: GameEffect[];
  };
  next?: EncounterOption["next"];
  combat?: CombatSetup;
}): EncounterOption {
  return {
    id: input.id,
    label: input.label,
    tone: input.tone,
    description: input.description,
    requires: input.requires,
    check: input.check,
    successText: input.success.text,
    successEffects: input.success.effects,
    failureText: input.failure?.text ?? "The moment passes without giving you what you wanted.",
    failureEffects: input.failure?.effects ?? [],
    next: input.next,
    combat: input.combat,
  };
}

function chooseNpc(campaign: Campaign, location: WorldLocation, rng: Rng, roleFilter?: string[]): NPC | undefined {
  const candidates = npcsAtLocation(campaign, location.id).filter(
    (npc) => !roleFilter || roleFilter.includes(npc.role)
  );
  const pool = candidates.length > 0 ? candidates : npcsAtLocation(campaign, location.id);
  if (pool.length === 0) return undefined;

  // A quest that explicitly asks for a conversation takes priority.
  const talkTargets = new Set(
    campaign.quests
      .filter((quest) => quest.status === "active")
      .flatMap((quest) =>
        quest.objectives
          .filter((objective) => objective.type === "talk_npc" && objective.progress < objective.required)
          .map((objective) => objective.targetId)
      )
      .filter((id): id is string => Boolean(id))
  );
  const questNpc = pool.find((npc) => talkTargets.has(npc.id));
  if (questNpc) return questNpc;
  return pool[rng.int(0, pool.length - 1)];
}

function memoryEffect(campaign: Campaign, npc: NPC, summary: string, importance = 2): GameEffect {
  return {
    type: "memory",
    npcId: npc.id,
    summary: `${campaign.player.name}: ${summary}`,
    category: "interaction",
    importance,
    emotionalImpact: importance >= 4 ? 3 : 1,
  };
}

function questEvents(
  campaign: Campaign,
  objectiveType: Extract<GameEffect, { type: "quest_event" }>["objectiveType"],
  targetId: string | undefined,
  locationId?: string
): GameEffect[] {
  const effects: GameEffect[] = [];
  const seen = new Set<string>();
  for (const quest of campaign.quests) {
    if (quest.status !== "active") continue;
    for (const objective of quest.objectives) {
      if (objective.type !== objectiveType || objective.progress >= objective.required) continue;
      if (objective.targetId && targetId && objective.targetId !== targetId) continue;
      if (locationId && objective.targetLocationId && objective.targetLocationId !== locationId) continue;
      const key = `${objectiveType}:${objective.targetId ?? ""}`;
      if (seen.has(key)) continue;
      seen.add(key);
      effects.push({
        type: "quest_event",
        objectiveType,
        targetId: objective.targetId ?? targetId,
        amount: 1,
      });
    }
  }
  return effects;
}

function questTalkEffects(campaign: Campaign, npcId: string): GameEffect[] {
  return questEvents(campaign, "talk_npc", npcId);
}

function investigateQuestEffects(campaign: Campaign, locationId: string): GameEffect[] {
  return questEvents(campaign, "investigate_clue", locationId, locationId);
}

function loreEffect(
  location: WorldLocation,
  campaign: Campaign,
  title: string,
  body: string
): GameEffect {
  return {
    type: "codex",
    category: "lore",
    title,
    summary: body.slice(0, 300),
    body,
    relatedIds: [location.id, location.regionId, location.controllingFactionId].filter(
      (id): id is string => Boolean(id)
    ),
  };
}

function pickLoot(location: WorldLocation, rng: Rng): string {
  const lootByType: Partial<Record<WorldLocation["type"], string[]>> = {
    ruins: ["old-coin", "ancient-tablet", "codex-fragment", "old-locket"],
    dungeon: ["healing-potion", "emberdust", "enchanted-crystal", "steel-sword"],
    cave: ["glowcap", "iron-ore", "moonpetal", "enchanted-crystal"],
    landmark: ["ancient-tablet", "codex-fragment", "carved-idol"],
    "forest-camp": ["leather-scrap", "oak-wood", "moonpetal", "pressed-flower"],
    temple: ["silver-thread", "codex-fragment", "moonpetal"],
    academy: ["codex-fragment", "silver-thread", "enchanted-crystal"],
  };
  const pool = lootByType[location.type] ?? ["old-coin", "travel-rations", "codex-fragment"];
  return pool[rng.int(0, pool.length - 1)];
}

function enemySetup(campaign: Campaign, location: WorldLocation, rng: Rng, count = 1): CombatSetup {
  const candidates = enemiesForBiome(location.biome, location.dangerLevel);
  const archetype =
    candidates.length > 0
      ? candidates[rng.int(0, candidates.length - 1)]
      : getEnemy("bandit") ?? getEnemy("wolf")!;
  const level = Math.max(1, campaign.player.level + Math.floor(location.dangerLevel / 3));
  return {
    enemies: Array.from({ length: count }, () => ({
      archetypeId: archetype.id,
      level,
    })),
    environment: `${location.type.replace(/-/g, " ")}, ${campaign.world.weather}`,
    canRetreat: true,
  };
}

/* ------------------------------------------------------------------ */
/* Talk & social scenes                                                */
/* ------------------------------------------------------------------ */

function buildTalkEncounter(
  campaign: Campaign,
  location: WorldLocation,
  activityId: string,
  forcedNpc?: NPC
): EncounterBlueprint {
  const rng = sceneRng(campaign, `${activityId}:${location.id}`);
  const npc = forcedNpc ?? chooseNpc(campaign, location, rng);
  const activity = currentScheduleActivitySafe(npc, campaign);
  const baseTitle =
    activityId === "recruit"
      ? `A Place by the Fire — ${npc?.name ?? "A Stranger"}`
      : activityId === "sailors"
        ? "Salt and Rumour"
        : activityId === "garrison"
          ? "The Garrison Ledger"
          : `A Word with ${npc?.name ?? "the Locals"}`;

  if (!npc) {
    return buildAmbientEncounter(campaign, location, baseTitle, activityId);
  }

  const isRecruit = Boolean(npc.companion && !npc.companion.recruited);
  const recruited = Boolean(npc.companion?.recruited);
  const disposition = npc.disposition;
  const memories = npc.memories.slice(-2).map((memory) => memory.summary);
  const greeting = recruited
    ? `${npc.name} is ${activity}. They nod as you approach, the ease of long roads between you.`
    : `${npc.name} is ${activity}. ${npcsAtLocation(campaign, location.id).length > 1 ? "They glance up from their work." : "The two of you are the only ones here."}`;
  const opener =
    disposition < -25
      ? `"You again. Say what you came to say."`
      : npc.relationship.trust > 20
        ? `"Good to see you upright. What do you need?"`
        : `"A traveller. You'll want something — everyone does."`;

  const kindOption = option({
    id: "talk-kind",
    label: "Speak plainly and ask what they need.",
    tone: "kind",
    check: check("persuasion", difficultyDc(campaign, 10), "Earn a little trust"),
    success: {
      text: `${npc.name} turns the question over, then answers more honestly than they meant to. The conversation costs nothing and gives you something.`,
      effects: [
        { type: "relationship", npcId: npc.id, dimension: "trust", delta: 6 },
        { type: "relationship", npcId: npc.id, dimension: "affection", delta: 4 },
        { type: "xp", amount: 10 },
        memoryEffect(campaign, npc, "spoke plainly and listened.", 3),
        ...questTalkEffects(campaign, npc.id),
        ...(campaign.flags[`rumorShared_${npc.id}`]
          ? []
          : [
              {
                type: "flag" as const,
                flag: `rumorShared_${npc.id}`,
                value: true,
              },
            ]),
      ],
    },
    failure: {
      text: `${npc.name} answers politely and gives you nothing you can use.`,
      effects: [{ type: "relationship", npcId: npc.id, dimension: "trust", delta: 1 }],
    },
  });

  const insightOption = option({
    id: "talk-insight",
    label: "Read what they are not saying.",
    tone: "cunning",
    check: check("insight", difficultyDc(campaign, 12), "Read the room"),
    success: {
      text: `You catch the pause before their answer. There is something underneath this conversation, and now you know where to press.`,
      effects: [
        { type: "reveal_secret", npcId: npc.id, secretIndex: 0 },
        { type: "relationship", npcId: npc.id, dimension: "respect", delta: 3 },
        { type: "xp", amount: 14 },
        memoryEffect(campaign, npc, "saw more than they meant to show.", 3),
        ...questTalkEffects(campaign, npc.id),
      ],
    },
    failure: {
      text: `${npc.name} notices you studying them. The conversation closes like a door.`,
      effects: [{ type: "relationship", npcId: npc.id, dimension: "trust", delta: -2 }],
    },
  });

  const pressureOption = option({
    id: "talk-pressure",
    label: "Apply pressure.",
    tone: "hostile",
    check: check("intimidation", difficultyDc(campaign, 13), "Make them talk"),
    success: {
      text: `You let the silence do the work. ${npc.name} answers because the alternative feels worse.`,
      effects: [
        { type: "relationship", npcId: npc.id, dimension: "fear", delta: 8 },
        { type: "relationship", npcId: npc.id, dimension: "respect", delta: 4 },
        { type: "relationship", npcId: npc.id, dimension: "trust", delta: -4 },
        { type: "reveal_secret", npcId: npc.id, secretIndex: 0 },
        { type: "xp", amount: 12 },
        memoryEffect(campaign, npc, "pressed them for an answer.", 4),
        ...questTalkEffects(campaign, npc.id),
      ],
    },
    failure: {
      text: `${npc.name} does not flinch. "You are not the first to try that. You will not be the last."`,
      effects: [
        { type: "relationship", npcId: npc.id, dimension: "rivalry", delta: 6 },
        { type: "relationship", npcId: npc.id, dimension: "trust", delta: -4 },
      ],
    },
  });

  const options: EncounterOption[] = [kindOption, insightOption, pressureOption];

  if (isRecruit) {
    options.push(
      option({
        id: "talk-recruit",
        label: `Ask ${npc.name} to travel with you.`,
        tone: "neutral",
        description: `${npc.companion?.combatRole}. ${npc.title ?? ""}`,
        check: check("persuasion", difficultyDc(campaign, 12), "Make the offer"),
        success: {
          text: `${npc.name} looks at the road, then at you. "One road. If it stops making sense, I stop walking."`,
          effects: [
            { type: "recruit", npcId: npc.id },
            { type: "quest_event", objectiveType: "recruit_companion", targetId: npc.id, amount: 1 },
            { type: "xp", amount: 25 },
            { type: "relationship", npcId: npc.id, dimension: "loyalty", delta: 8 },
            memoryEffect(campaign, npc, "asked them to join the party.", 5),
          ],
        },
        failure: {
          text: `${npc.name} shakes their head. "Not yet. Ask me again when the road has given me a reason."`,
          effects: [{ type: "relationship", npcId: npc.id, dimension: "trust", delta: 2 }],
        },
      })
    );
  }

  if (npc.role === "faction-leader" && npc.factionId) {
    options.push(
      option({
        id: "talk-crown",
        label: "Ask about the crown and the court.",
        tone: "neutral",
        check: check("investigation", difficultyDc(campaign, 12), "Separate fact from position"),
        success: {
          text: `${npc.name} tells you more than the official version, if less than the whole truth. A faction's interest is now legible.`,
          effects: [
            { type: "reputation", factionId: npc.factionId, delta: 3 },
            { type: "relationship", npcId: npc.id, dimension: "trust", delta: 4 },
            { type: "xp", amount: 16 },
            ...questTalkEffects(campaign, npc.id),
            {
              type: "codex",
              category: "factions",
              title: `${npc.name} on the Crown`,
              summary: "A faction leader's account of the broken crown.",
              body: `${npc.name} believes the crown was broken deliberately, and that the fragments are being gathered by someone who wants the realm to stay divided.`,
              relatedIds: [npc.factionId, npc.id],
            },
          ],
        },
        failure: {
          text: `"The court's business is the court's business." The answer is smooth. Too smooth.`,
          effects: [],
        },
      })
    );
  }

  options.push(
    option({
      id: "talk-leave",
      label: "Take your leave.",
      tone: "neutral",
      success: { text: "You step back into the street and let the conversation end.", effects: [] },
    })
  );

  return {
    id: makeId("enc"),
    kind: "activity",
    title: baseTitle,
    locationId: location.id,
    npcId: npc.id,
    activityId,
    paragraphs: [
      `${location.description}`,
      greeting,
      memories.length > 0
        ? `You remember what passed between you before: ${memories.join(" ")}`
        : `${npc.name} has the particular watchfulness of someone who has learned to measure strangers.`,
      opener,
    ],
    scenePrompt: scenePrompt(campaign, location, `interior of a ${location.type} in ${location.name}, lamplight, ${npc.title ?? npc.role}`),
    npcDialogue: opener.replace(/^"|"$/g, ""),
    options,
    allowFreeText: true,
    source: "engine",
    tags: ["talk", activityId, location.type],
  };
}

function currentScheduleActivitySafe(npc: NPC | undefined, campaign: Campaign): string {
  if (!npc) return "working";
  return currentScheduleActivity(npc, campaign.world.hour).replace(/-/g, " ");
}

function buildAmbientEncounter(
  campaign: Campaign,
  location: WorldLocation,
  title: string,
  activityId: string
): EncounterBlueprint {
  const rng = sceneRng(campaign, `ambient:${activityId}:${location.id}`);
  const loot = pickLoot(location, rng);
  return {
    id: makeId("enc"),
    kind: "activity",
    title,
    locationId: location.id,
    activityId,
    paragraphs: [
      location.description,
      `There is no one here willing to speak plainly. The ${location.type.replace(/-/g, " ")} keeps its own company.`,
      `You could search the place, or move on.`,
    ],
    scenePrompt: scenePrompt(campaign, location),
    options: [
      option({
        id: "ambient-search",
        label: "Search carefully.",
        tone: "cunning",
        check: check("investigation", difficultyDc(campaign, 11), "Find something useful"),
        success: {
          text: `You find ${getItem(loot)?.name ?? "something useful"} tucked where it was meant to stay hidden.`,
          effects: [
            { type: "item", itemId: loot, quantity: 1 },
            { type: "xp", amount: 8 },
            ...investigateQuestEffects(campaign, location.id),
          ],
        },
        failure: { text: "You find dust, old marks, and nothing you can use.", effects: [] },
      }),
      option({
        id: "ambient-leave",
        label: "Move on.",
        tone: "neutral",
        success: { text: "You leave the place to its silence.", effects: [] },
      }),
    ],
    allowFreeText: false,
    source: "engine",
    tags: ["ambient", activityId],
  };
}

/* ------------------------------------------------------------------ */
/* Rumours                                                              */
/* ------------------------------------------------------------------ */

function buildRumorEncounter(campaign: Campaign, location: WorldLocation): EncounterBlueprint {
  const rng = sceneRng(campaign, `rumors:${location.id}`);
  const npc = chooseNpc(campaign, location, rng);
  const undiscovered = campaign.world.locations.filter(
    (candidate) =>
      !candidate.discovered &&
      (candidate.connectedLocationIds.some((id) => {
        const connected = locationOf(campaign, id);
        return connected?.discovered;
      }) ||
        candidate.regionId === location.regionId)
  );
  const target = undiscovered.length > 0 ? undiscovered[rng.int(0, undiscovered.length - 1)] : undefined;
  const rumorText = target
    ? `They mention ${target.name} — a ${target.type.replace(/-/g, " ")} not far from here. The road to it is not on every map.`
    : "The talk turns in circles: old roads, old grievances, and no one willing to name a destination.";

  return {
    id: makeId("enc"),
    kind: "activity",
    title: "What the Room Knows",
    locationId: location.id,
    npcId: npc?.id,
    activityId: "rumors",
    paragraphs: [
      location.description,
      npc
        ? `${npc.name} is ${currentScheduleActivitySafe(npc, campaign)}, and the room is loud enough for a quiet conversation to go unnoticed.`
        : "The room is loud enough for a quiet conversation to go unnoticed.",
      rumorText,
    ],
    scenePrompt: scenePrompt(campaign, location, `crowded ${location.type} interior, low firelight, murmuring patrons`),
    npcDialogue: target ? `"You did not hear this from me, but ${target.name} is worth a look."` : undefined,
    options: [
      option({
        id: "rumor-buy",
        label: "Buy a round and ask directly.",
        tone: "kind",
        description: "Costs 2 gold.",
        requires: [{ type: "gold", value: 2, description: "Costs 2 gold" }],
        check: check("investigation", difficultyDc(campaign, 10), "Loosen a tongue"),
        success: {
          text: "The drinks do their work. A name, a direction, and a warning you did not ask for.",
          effects: [
            { type: "gold", amount: -2 },
            ...(target ? [{ type: "discover" as const, locationId: target.id }] : []),
            { type: "xp", amount: 8 },
            ...(npc ? [{ type: "relationship" as const, npcId: npc.id, dimension: "trust" as const, delta: 2 }] : []),
            ...(npc ? [memoryEffect(campaign, npc, "shared a rumour over a drink.", 2)] : []),
          ],
        },
        failure: {
          text: "The conversation slides away from you. The coin is gone; the rumour is not.",
          effects: [{ type: "gold", amount: -2 }],
        },
      }),
      option({
        id: "rumor-listen",
        label: "Listen from the corner.",
        tone: "cunning",
        check: check("perception", difficultyDc(campaign, 12), "Catch the useful thread"),
        success: {
          text: "You let the room talk. Halfway through a complaint about the roads, a destination slips out.",
          effects: [
            ...(target ? [{ type: "discover" as const, locationId: target.id }] : []),
            { type: "xp", amount: 6 },
          ],
        },
        failure: { text: "The useful parts are drowned out by an argument about bread prices.", effects: [] },
      }),
      option({
        id: "rumor-quest",
        label: "Ask about the broken crown.",
        tone: "neutral",
        check: check("persuasion", difficultyDc(campaign, 13), "Find a lead"),
        success: {
          text: "Someone lowers their voice. The crown is not just a story here; it is a bill someone has not paid.",
          effects: [
            { type: "xp", amount: 10 },
            ...(target ? [{ type: "discover" as const, locationId: target.id }] : []),
            {
              type: "chronicle",
              category: "discovery",
              summary: "A tavern conversation pointed toward the crown's next shard.",
            },
          ],
        },
        failure: { text: "The question lands badly. The room decides you are either a spy or a fool.", effects: [] },
      }),
      option({
        id: "rumor-leave",
        label: "Leave the room to its business.",
        tone: "neutral",
        success: { text: "You step back outside. The night is colder than you expected.", effects: [] },
      }),
    ],
    allowFreeText: true,
    source: "engine",
    tags: ["rumors", location.type],
  };
}

/* ------------------------------------------------------------------ */
/* Exploration                                                          */
/* ------------------------------------------------------------------ */

function buildExploreEncounter(campaign: Campaign, location: WorldLocation, activityId: string): EncounterBlueprint {
  const rng = sceneRng(campaign, `explore:${activityId}:${location.id}`);
  const loot = pickLoot(location, rng);
  const setup = enemySetup(campaign, location, rng, location.dangerLevel >= 5 ? 2 : 1);
  const enemy = getEnemy(setup.enemies[0].archetypeId);
  const questInvestigate = investigateQuestEffects(campaign, location.id);
  const loreBody = [
    `${location.name} was not always like this. The surviving stones carry marks that predate the current borders.`,
    `Under the debris you find traces of a working: a circle, a set of names, a blank space where one name should be.`,
    `${campaign.factions[0]?.name ?? "One of the factions"} has been here recently enough to leave fresh boot prints.`,
  ].join("\n\n");

  return {
    id: makeId("enc"),
    kind: "activity",
    title: activityId === "treasure" ? "What the Dark Keeps" : "Into the Old Place",
    locationId: location.id,
    activityId,
    paragraphs: [
      location.description,
      `The entrance is ${rng.pick(["half-collapsed", "wet with runoff", "watched by nothing you can see", "quiet in a way that feels deliberate"])}. Your torch does not reach the back of the space.`,
      `There is a path that stays in the light, and another that does not.`,
    ],
    scenePrompt: scenePrompt(campaign, location, `torchlit interior of ancient ${location.type.replace(/-/g, " ")} ruins, dust, moss, deep shadows`),
    options: [
      option({
        id: "explore-search",
        label: "Search carefully.",
        tone: "cunning",
        check: check("investigation", difficultyDc(campaign, 12), "Search the old place"),
        success: {
          text: `You find ${getItem(loot)?.name ?? "something old"} and a wall of marks that were never meant to be read by outsiders.`,
          effects: [
            { type: "item", itemId: loot, quantity: 1 },
            { type: "xp", amount: 18 },
            ...questInvestigate,
            loreEffect(location, campaign, `The Marks Beneath ${location.name}`, loreBody),
            {
              type: "chronicle",
              category: "discovery",
              summary: `Found evidence of an old working beneath ${location.name}.`,
              importance: 3,
            },
          ],
        },
        failure: {
          text: "A stone shifts under your hand. You catch yourself, but the noise goes deeper into the dark than you did.",
          effects: [{ type: "damage", amount: 4 }, { type: "xp", amount: 4 }],
        },
      }),
      option({
        id: "explore-deeper",
        label: "Follow the dark path.",
        tone: "bold",
        description: enemy ? `Something is down there: ${enemy.name}.` : "Something is down there.",
        next: "combat",
        combat: setup,
        success: {
          text: `${enemy?.name ?? "Something"} comes out of the dark before you can decide whether to go in after it.`,
          effects: [...questInvestigate],
        },
      }),
      option({
        id: "explore-leave",
        label: "Back out while the way is clear.",
        tone: "neutral",
        success: { text: "You return to the entrance, carrying only the dust on your clothes.", effects: [] },
      }),
    ],
    allowFreeText: true,
    source: "engine",
    tags: ["explore", location.type, location.biome],
  };
}

function buildGatherEncounter(campaign: Campaign, location: WorldLocation): EncounterBlueprint {
  const rng = sceneRng(campaign, `gather:${location.id}`);
  const item = rng.pick(["moonpetal", "glowcap", "oak-wood", "leather-scrap", "iron-ore"]);
  return {
    id: makeId("enc"),
    kind: "activity",
    title: "What Grows Here",
    locationId: location.id,
    activityId: "gather",
    paragraphs: [
      location.description,
      "The ground here is more generous than it looks, provided you know what you are looking at.",
      `A good patch of ${getItem(item)?.name.toLowerCase() ?? "reagents"} is close enough to reach before the light changes.`,
    ],
    scenePrompt: scenePrompt(campaign, location, `overgrown ${location.biome.replace(/-/g, " ")} near ${location.name}, close-up of herbs and roots`),
    options: [
      option({
        id: "gather-forage",
        label: "Forage with care.",
        tone: "kind",
        check: check("survival", difficultyDc(campaign, 10), "Find the good patch"),
        success: {
          text: `You collect ${getItem(item)?.name ?? "a useful reagent"} without taking more than the patch can spare.`,
          effects: [
            { type: "item", itemId: item, quantity: 2 },
            { type: "xp", amount: 8 },
            { type: "quest_event", objectiveType: "collect_item", targetId: "moonpetal", amount: 2 },
          ],
        },
        failure: { text: "You find mostly the wrong leaves and a lesson about patience.", effects: [] },
      }),
      option({
        id: "gather-herbalism",
        label: "Look for something rarer.",
        tone: "cunning",
        check: check("herbalism", difficultyDc(campaign, 13), "Identify a rare specimen"),
        success: {
          text: "You spot the pale underside you were looking for and take only enough to be useful.",
          effects: [
            { type: "item", itemId: "moonpetal", quantity: 2 },
            { type: "xp", amount: 14 },
            { type: "quest_event", objectiveType: "collect_item", targetId: "moonpetal", amount: 2 },
          ],
        },
        failure: { text: "The rarer plant is either not here or better at hiding than you are.", effects: [] },
      }),
      option({
        id: "gather-leave",
        label: "Leave the patch alone.",
        tone: "neutral",
        success: { text: "You leave the ground the way you found it.", effects: [] },
      }),
    ],
    allowFreeText: false,
    source: "engine",
    tags: ["gather", location.biome],
  };
}

function buildHuntEncounter(campaign: Campaign, location: WorldLocation): EncounterBlueprint {
  const rng = sceneRng(campaign, `hunt:${location.id}`);
  const setup = enemySetup(campaign, location, rng);
  const enemy = getEnemy(setup.enemies[0].archetypeId);
  return {
    id: makeId("enc"),
    kind: "activity",
    title: "The Trail",
    locationId: location.id,
    activityId: "hunt",
    paragraphs: [
      location.description,
      `Tracks lead away from the path: ${enemy?.name ?? "something"} has been through here recently, and it was not running.`,
      "You could follow quietly, or make enough noise to bring it to you.",
    ],
    scenePrompt: scenePrompt(campaign, location, `tracks through ${location.biome.replace(/-/g, " ")}, late light, hunting trail`),
    options: [
      option({
        id: "hunt-track",
        label: "Follow the trail.",
        tone: "cunning",
        check: check("tracking", difficultyDc(campaign, 11), "Follow the signs"),
        success: {
          text: `You find it before it finds you. ${enemy?.name ?? "The creature"} is close enough to matter.`,
          effects: [{ type: "xp", amount: 10 }],
        },
        failure: {
          text: "The trail doubles back. By the time you realise, it is already close.",
          effects: [{ type: "damage", amount: 5 }],
        },
        next: "combat",
        combat: setup,
      }),
      option({
        id: "hunt-strike",
        label: "Draw it out and fight.",
        tone: "bold",
        next: "combat",
        combat: setup,
        success: {
          text: `You make your challenge obvious. ${enemy?.name ?? "The creature"} answers.`,
          effects: [],
        },
      }),
      option({
        id: "hunt-leave",
        label: "Leave the trail.",
        tone: "neutral",
        success: { text: "You let the trail go cold and return to the road.", effects: [] },
      }),
    ],
    allowFreeText: false,
    source: "engine",
    tags: ["hunt", location.biome],
  };
}

/* ------------------------------------------------------------------ */
/* Temples, courts, research & training                                */
/* ------------------------------------------------------------------ */

function buildPrayEncounter(campaign: Campaign, location: WorldLocation): EncounterBlueprint {
  const faction = campaign.factions.find((item) => item.id === location.controllingFactionId);
  return {
    id: makeId("enc"),
    kind: "activity",
    title: "The Still Hour",
    locationId: location.id,
    activityId: "pray",
    paragraphs: [
      location.description,
      "The temple is quiet in a way that makes the noise in your own head easier to hear.",
      "A priest waits at the far end of the hall, giving you room to decide what you came for.",
    ],
    scenePrompt: scenePrompt(campaign, location, `temple interior, candles, rain-light through high windows, stone and incense`),
    options: [
      option({
        id: "pray-offer",
        label: "Make an offering and ask for strength.",
        tone: "kind",
        description: "Costs 10 gold.",
        requires: [{ type: "gold", value: 10, description: "Costs 10 gold" }],
        success: {
          text: "The priest accepts the offering without ceremony. The warmth that follows is either grace or the simple relief of a decision made.",
          effects: [
            { type: "gold", amount: -10 },
            { type: "heal", amount: 30 },
            { type: "xp", amount: 8 },
            ...(faction ? [{ type: "reputation" as const, factionId: faction.id, delta: 3 }] : []),
            {
              type: "chronicle",
              category: "character",
              summary: "Made an offering at the temple and recovered.",
            },
          ],
        },
      }),
      option({
        id: "pray-quiet",
        label: "Sit in silence for a while.",
        tone: "neutral",
        success: {
          text: "Nothing answers, which is not the same as nothing listening. You leave steadier than you arrived.",
          effects: [{ type: "heal", amount: 12 }, { type: "xp", amount: 4 }],
        },
      }),
      option({
        id: "pray-guidance",
        label: "Ask the priest what the temple knows.",
        tone: "cunning",
        check: check("insight", difficultyDc(campaign, 11), "Ask a useful question"),
        success: {
          text: "The priest speaks around the answer long enough for you to hear its shape.",
          effects: [
            { type: "xp", amount: 10 },
            {
              type: "codex",
              category: "lore",
              title: `The Temple's Account of ${location.name}`,
              summary: "A religious order's version of the crown's breaking.",
              body: "The temple keeps a record of the night the crown broke, but the page has been replaced at least twice. The current version blames a rival faction. The older stains on the binding suggest a different story.",
              relatedIds: [location.id],
            },
            ...(faction ? [{ type: "reputation" as const, factionId: faction.id, delta: 2 }] : []),
          ],
        },
        failure: { text: "The priest answers a different question, and does it kindly.", effects: [] },
      }),
      option({
        id: "pray-leave",
        label: "Leave the temple.",
        tone: "neutral",
        success: { text: "You step back into the weather.", effects: [] },
      }),
    ],
    allowFreeText: true,
    source: "engine",
    tags: ["temple", location.type],
  };
}

function buildCourtEncounter(campaign: Campaign, location: WorldLocation, activityId: string): EncounterBlueprint {
  const rng = sceneRng(campaign, `court:${activityId}:${location.id}`);
  const faction =
    campaign.factions.find((item) => item.id === location.controllingFactionId) ?? campaign.factions[0];
  const leader =
    campaign.npcs.find((npc) => npc.id === faction?.leaderNpcId) ??
    chooseNpc(campaign, location, rng, ["faction-leader", "courtier", "steward"]);
  const title = activityId === "politics" ? "The Shape of the Room" : "A Seat at the Table";

  return {
    id: makeId("enc"),
    kind: "activity",
    title,
    locationId: location.id,
    npcId: leader?.id,
    activityId,
    paragraphs: [
      location.description,
      leader
        ? `${leader.name} is holding court in all but name. Every sentence in the room is aimed at someone else.`
        : "The hall is full of people pretending not to watch each other.",
      `The crown's shards make every alliance more expensive. You have something the room wants: a willingness to move.`,
    ],
    scenePrompt: scenePrompt(campaign, location, `great hall interior, banners of ${faction?.name ?? "a noble house"}, courtiers in shadow`),
    npcDialogue: leader ? `"You have the look of someone who has come to ask for something."` : undefined,
    options: [
      option({
        id: "court-negotiate",
        label: "Negotiate openly.",
        tone: "kind",
        check: check("persuasion", difficultyDc(campaign, 13), "Win the room's attention"),
        success: {
          text: "You make the case without flattery. The room does not applaud, but it listens.",
          effects: [
            { type: "xp", amount: 20 },
            ...(faction ? [{ type: "reputation" as const, factionId: faction.id, delta: 7 }] : []),
            ...(leader ? [{ type: "relationship" as const, npcId: leader.id, dimension: "respect" as const, delta: 6 }] : []),
            ...(leader ? questTalkEffects(campaign, leader.id) : []),
            {
              type: "chronicle",
              category: "decision",
              summary: "Made a case before the local court.",
              importance: 3,
            },
          ],
        },
        failure: {
          text: "Your case is heard and filed under 'later'. The room moves on without you.",
          effects: faction ? [{ type: "reputation", factionId: faction.id, delta: -2 }] : [],
        },
      }),
      option({
        id: "court-investigate",
        label: "Watch who speaks to whom.",
        tone: "cunning",
        check: check("investigation", difficultyDc(campaign, 12), "Map the room"),
        success: {
          text: "Two conversations matter more than the rest. You leave with names, and with the sense that one of them is already afraid of you.",
          effects: [
            { type: "xp", amount: 16 },
            ...(leader ? [{ type: "reveal_secret" as const, npcId: leader.id, secretIndex: 0 }] : []),
            {
              type: "codex",
              category: "factions",
              title: `${faction?.name ?? "The Court"}: Current Fault Lines`,
              summary: "Who in the hall is aligned with whom, and why.",
              body: "The public alliance is not the real one. A junior courtier is carrying messages between factions that publicly despise each other, and the lord's steward has been paid to look the other way.",
              relatedIds: faction ? [faction.id] : [],
            },
          ],
        },
        failure: { text: "You learn the shape of the room but not the people inside it.", effects: [] },
      }),
      option({
        id: "court-leave",
        label: "Withdraw before you become a piece.",
        tone: "neutral",
        success: { text: "You leave the hall still your own person. For now.", effects: [] },
      }),
    ],
    allowFreeText: true,
    source: "engine",
    tags: ["court", activityId, location.type],
  };
}

function buildResearchEncounter(campaign: Campaign, location: WorldLocation, activityId: string): EncounterBlueprint {
  const discovery = campaign.world.locations.find(
    (candidate) => !candidate.discovered && candidate.regionId === location.regionId
  );
  return {
    id: makeId("enc"),
    kind: "activity",
    title: activityId === "study" ? "The Weight of a Page" : "Footnotes and Locked Doors",
    locationId: location.id,
    activityId,
    paragraphs: [
      location.description,
      "The archive smells of dust, ink, and the particular patience of people who expect to be right eventually.",
      `A shelf on the crown's history has been reordered recently. The gap where a volume should be is more interesting than the books that remain.`,
    ],
    scenePrompt: scenePrompt(campaign, location, `ancient library interior, shelves and candlelight, open manuscripts, no people`),
    options: [
      option({
        id: "research-read",
        label: "Read the surviving accounts.",
        tone: "cunning",
        check: check("history", difficultyDc(campaign, 12), "Cross-reference the sources"),
        success: {
          text: "Two accounts contradict each other in a way that only makes sense if both authors were hiding the same thing.",
          effects: [
            { type: "xp", amount: 16 },
            {
              type: "codex",
              category: "lore",
              title: "The Crown's Missing Volume",
              summary: "The archive has been edited.",
              body: "The missing volume covered the night the crown broke. Its catalogue entry has been overwritten by a later hand, but the older ink is still legible under the right light: the crown was not stolen. It was divided.",
              relatedIds: [location.id],
            },
            ...(discovery ? [{ type: "discover" as const, locationId: discovery.id }] : []),
          ],
        },
        failure: { text: "The accounts are tedious, contradictory, and ultimately useless.", effects: [{ type: "xp", amount: 3 }] },
      }),
      option({
        id: "research-restricted",
        label: "Ask for the restricted section.",
        tone: "bold",
        check: check("persuasion", difficultyDc(campaign, 15), "Convince the archivist"),
        success: {
          text: "The archivist makes a show of reluctance, then unlocks a cabinet that should have been empty.",
          effects: [
            { type: "xp", amount: 24 },
            { type: "item", itemId: "ancient-tablet", quantity: 1 },
            {
              type: "codex",
              category: "history",
              title: "The Divider's Name",
              summary: "A name erased from the crown's history.",
              body: "The restricted papers name the person who first proposed breaking the crown. The name has been scraped from every public record, but the argument survives: a crown that can be worn can be captured.",
              relatedIds: [location.id],
            },
            ...(discovery ? [{ type: "discover" as const, locationId: discovery.id }] : []),
          ],
        },
        failure: { text: "The archivist refuses with impeccable politeness.", effects: [] },
      }),
      option({
        id: "research-leave",
        label: "Leave the archive.",
        tone: "neutral",
        success: { text: "You return the last book to its shelf and step outside.", effects: [] },
      }),
    ],
    allowFreeText: true,
    source: "engine",
    tags: ["research", activityId, location.type],
  };
}

function buildTrainingEncounter(campaign: Campaign, location: WorldLocation, activityId: string): EncounterBlueprint {
  const teacher = chooseNpc(campaign, location, sceneRng(campaign, "training"), [
    "professor", "archivist", "captain", "smith", "warden", "knight",
  ]);
  const lockedAbility = abilitiesForClass(campaign.player.classId).find(
    (ability) => !campaign.player.abilities.includes(ability.id)
  );
  return {
    id: makeId("enc"),
    kind: "activity",
    title: activityId === "study" ? "A Lesson Worth Paying For" : "Drills and Bruises",
    locationId: location.id,
    activityId,
    npcId: teacher?.id,
    paragraphs: [
      location.description,
      teacher
        ? `${teacher.name} agrees to teach, for a price and with no promise that you will enjoy it.`
        : "A retired instructor is willing to take your coin and correct your form.",
      "The work is repetitive, unglamorous, and — after enough of it — effective.",
    ],
    scenePrompt: scenePrompt(campaign, location, `training yard or study, focused light, tools of the discipline, no people`),
    options: [
      option({
        id: "train-skill",
        label: "Pay 40 gold for focused training.",
        tone: "neutral",
        description: "Gain 1 skill point.",
        requires: [{ type: "gold", value: 40, description: "Costs 40 gold" }],
        success: {
          text: "The lesson takes. You leave with a correction you will not forget.",
          effects: [
            { type: "gold", amount: -40 },
            { type: "skill_point", amount: 1 },
            { type: "xp", amount: 10 },
            ...(teacher ? [{ type: "relationship" as const, npcId: teacher.id, dimension: "respect" as const, delta: 3 }] : []),
            {
              type: "chronicle",
              category: "milestone",
              summary: "Paid for focused training and improved a skill.",
            },
          ],
        },
      }),
      option({
        id: "train-ability",
        label: lockedAbility ? `Pay 80 gold to learn ${lockedAbility.name}.` : "Pay 80 gold for advanced instruction.",
        tone: "bold",
        description: lockedAbility
          ? lockedAbility.description
          : "Sharpen the fundamentals and gain an attribute point.",
        requires: [{ type: "gold", value: 80, description: "Costs 80 gold" }],
        success: {
          text: lockedAbility
            ? `The lesson is less about technique and more about judgement. ${lockedAbility.name} clicks into place.`
            : "The advanced lesson is less about technique and more about judgement. Something clicks.",
          effects: [
            { type: "gold", amount: -80 },
            ...(lockedAbility
              ? [{ type: "ability" as const, abilityId: lockedAbility.id }]
              : [{ type: "attribute_point" as const, amount: 1 }]),
            { type: "xp", amount: 18 },
            {
              type: "chronicle",
              category: "milestone",
              summary: lockedAbility ? `Learned ${lockedAbility.name}.` : "Completed advanced instruction.",
            },
          ],
        },
      }),
      option({
        id: "train-leave",
        label: "Not today.",
        tone: "neutral",
        success: { text: "You keep your coin and your afternoon.", effects: [] },
      }),
    ],
    allowFreeText: false,
    source: "engine",
    tags: ["training", activityId, location.type],
  };
}

/* ------------------------------------------------------------------ */
/* Help / inspect                                                      */
/* ------------------------------------------------------------------ */

function buildHelpEncounter(campaign: Campaign, location: WorldLocation): EncounterBlueprint {
  const rng = sceneRng(campaign, `help:${location.id}`);
  const npc = chooseNpc(campaign, location, rng);
  const faction = campaign.factions.find((item) => item.id === location.controllingFactionId);
  const availableQuest = campaign.quests.find(
    (quest) => quest.status === "available" && quest.category !== "main"
  );
  return {
    id: makeId("enc"),
    kind: "activity",
    title: "The Work That Needs Doing",
    locationId: location.id,
    npcId: npc?.id,
    activityId: "help",
    paragraphs: [
      location.description,
      npc
        ? `${npc.name} is trying to solve three problems with one afternoon and no help.`
        : "Someone in the settlement is trying to solve three problems with one afternoon and no help.",
      "The work is not dramatic: a roof, a wound, an argument that has gone on too long. It is still the kind of thing people remember.",
    ],
    scenePrompt: scenePrompt(campaign, location, `village work and daily life, warm afternoon light, practical detail`),
    options: [
      option({
        id: "help-hands",
        label: "Lend a hand with the physical work.",
        tone: "kind",
        check: check("athletics", difficultyDc(campaign, 10), "Do the work properly"),
        success: {
          text: "By the end of the afternoon the roof is sound and someone is pressing bread into your hands.",
          effects: [
            { type: "xp", amount: 12 },
            { type: "gold", amount: 8 },
            ...(faction ? [{ type: "reputation" as const, factionId: faction.id, delta: 3 }] : []),
            ...(npc
              ? [
                  { type: "relationship" as const, npcId: npc.id, dimension: "trust" as const, delta: 5 },
                  memoryEffect(campaign, npc, "helped without being asked.", 3),
                ]
              : []),
            ...(availableQuest ? [{ type: "quest_start" as const, questId: availableQuest.id }] : []),
            {
              type: "chronicle",
              category: "character",
              summary: `Helped the people of ${location.name}.`,
            },
          ],
        },
        failure: { text: "You are more useful than nothing, but only just. Someone quietly fixes what you did.", effects: [{ type: "xp", amount: 3 }] },
      }),
      option({
        id: "help-heal",
        label: "Tend to the sick and injured.",
        tone: "kind",
        check: check("firstAid", difficultyDc(campaign, 11), "Treat the injured"),
        success: {
          text: "The wound is clean, the fever is not yet dangerous, and the fear in the room goes down a notch.",
          effects: [
            { type: "xp", amount: 14 },
            ...(faction ? [{ type: "reputation" as const, factionId: faction.id, delta: 4 }] : []),
            ...(npc
              ? [
                  { type: "relationship" as const, npcId: npc.id, dimension: "affection" as const, delta: 5 },
                  memoryEffect(campaign, npc, "helped treat the injured.", 3),
                ]
              : []),
            ...(availableQuest ? [{ type: "quest_start" as const, questId: availableQuest.id }] : []),
          ],
        },
        failure: { text: "You do what you can. It is not enough to be certain, but it is not nothing.", effects: [{ type: "xp", amount: 4 }] },
      }),
      option({
        id: "help-leave",
        label: "Leave them to it.",
        tone: "neutral",
        success: { text: "You walk on. The work continues without you.", effects: [] },
      }),
    ],
    allowFreeText: true,
    source: "engine",
    tags: ["help", location.type],
  };
}

function buildInspectEncounter(campaign: Campaign, location: WorldLocation): EncounterBlueprint {
  const rng = sceneRng(campaign, `inspect:${location.id}`);
  const item = rng.pick(["silver-thread", "old-locket", "sealed-letter", "ancient-tablet", "enchanted-crystal"]);
  const npc = chooseNpc(campaign, location, rng, ["merchant", "trader", "fence", "innkeeper"]);
  return {
    id: makeId("enc"),
    kind: "activity",
    title: "The Price of a Thing",
    locationId: location.id,
    npcId: npc?.id,
    activityId: "inspect",
    paragraphs: [
      location.description,
      "The market's real business happens under the displays. A price is a story about scarcity; a provenance is a story about people.",
      "One stall has a piece that does not belong with the rest of its stock.",
    ],
    scenePrompt: scenePrompt(campaign, location, `market stall close-up, old objects, brass and cloth, late afternoon`),
    options: [
      option({
        id: "inspect-examine",
        label: "Examine the piece closely.",
        tone: "cunning",
        check: check("investigation", difficultyDc(campaign, 12), "Read the object"),
        success: {
          text: `The ${getItem(item)?.name ?? "piece"} is real, and it was not acquired honestly. The seller knows you know.`,
          effects: [
            { type: "xp", amount: 14 },
            { type: "item", itemId: item, quantity: 1 },
            ...(npc
              ? [
                  { type: "relationship" as const, npcId: npc.id, dimension: "respect" as const, delta: 4 },
                  memoryEffect(campaign, npc, "recognised where the good stock came from.", 2),
                ]
              : []),
          ],
        },
        failure: { text: "It is old. Beyond that, the seller is better at this than you are.", effects: [] },
      }),
      option({
        id: "inspect-ask",
        label: "Ask where it came from.",
        tone: "kind",
        check: check("persuasion", difficultyDc(campaign, 12), "Get a straight answer"),
        success: {
          text: "The seller lowers their voice and gives you a name that has been busy in the shard trade.",
          effects: [
            { type: "xp", amount: 12 },
            {
              type: "codex",
              category: "lore",
              title: "The Shard Trade",
              summary: "Who is buying crown fragments in the open market.",
              body: "A middleman has been paying above the odds for anything with old stonework. They never carry the pieces themselves, and they pay in coin that predates the current mint.",
              relatedIds: [location.id],
            },
          ],
        },
        failure: { text: "The seller smiles, names a different town, and changes the subject.", effects: [] },
      }),
      option({
        id: "inspect-leave",
        label: "Browse and move on.",
        tone: "neutral",
        success: { text: "You leave the stalls to their careful negotiations.", effects: [] },
      }),
    ],
    allowFreeText: true,
    source: "engine",
    tags: ["inspect", location.type],
  };
}

/* ------------------------------------------------------------------ */
/* Quest scenes                                                        */
/* ------------------------------------------------------------------ */

export function buildQuestEncounter(campaign: Campaign, questId: string): EncounterBlueprint | null {
  const quest = questById(campaign, questId);
  if (!quest || quest.status !== "active") return null;
  const objective = getPursuitObjective(quest);
  if (!objective) return null;
  const location = objective.targetLocationId ? locationOf(campaign, objective.targetLocationId) : currentLocation(campaign);
  const targetLocation = location ?? currentLocation(campaign);

  if (objective.type === "make_decision") {
    const branches = quest.branches;
    const options: EncounterOption[] = branches.map((branch, index) => ({
      id: `decision-${branch.id}`,
      label: branch.label,
      tone: (["kind", "neutral", "bold", "cunning", "hostile"] as ChoiceTone[])[index % 5],
      description: branch.description,
      requires: branch.requirement,
      successText:
        branch.outcome ??
        branch.description ??
        "The decision settles into the shape of the world around you.",
      successEffects: [
        ...(branch.effects ?? []),
        { type: "xp", amount: 30 },
      ],
      failureText: "The moment passes.",
      failureEffects: [],
    }));
    if (options.length === 0) {
      options.push({
        id: "decision-simple",
        label: "Make your decision.",
        tone: "neutral",
        successText: "You choose. The world adjusts.",
        successEffects: [{ type: "quest_event", objectiveType: "make_decision", targetId: objective.targetId, amount: 1 }],
        failureText: "",
        failureEffects: [],
      });
    }
    return {
      id: makeId("enc"),
      kind: "quest",
      title: quest.title,
      locationId: targetLocation.id,
      questId: quest.id,
      activityId: "quest-decision",
      paragraphs: [
        targetLocation.description,
        quest.description,
        objective.description,
        "The choice is not whether the realm will change. It is who gets to steer the change — and what you are willing to carry afterward.",
      ],
      scenePrompt: scenePrompt(campaign, targetLocation, `decisive moment in ${targetLocation.name}, symbolic, dramatic light, no people`),
      options,
      allowFreeText: true,
      source: "engine",
      tags: ["quest", "decision", quest.id],
    };
  }

  if (objective.type === "talk_npc") {
    const npc = campaign.npcs.find((item) => item.id === objective.targetId);
    if (npc) {
      const blueprint = buildTalkEncounter(campaign, targetLocation, "quest", npc);
      return {
        ...blueprint,
        kind: "quest",
        title: quest.title,
        questId: quest.id,
        tags: [...blueprint.tags, "quest", quest.id],
      };
    }
  }

  if (objective.type === "investigate_clue") {
    const blueprint = buildExploreEncounter(campaign, targetLocation, "quest");
    return {
      ...blueprint,
      kind: "quest",
      title: quest.title,
      questId: quest.id,
      paragraphs: [
        targetLocation.description,
        quest.description,
        objective.description,
        "Whatever is here, someone went to trouble to keep it from being found.",
      ],
      tags: ["quest", quest.id, "investigate"],
    };
  }

  if (objective.type === "defeat_enemy") {
    const archetype = getEnemy(objective.targetId ?? "bandit");
    const setup: CombatSetup = {
      enemies: [
        {
          archetypeId: archetype?.id ?? "bandit",
          level: Math.max(campaign.player.level, targetLocation.recommendedLevel),
          isBoss: archetype?.boss,
        },
      ],
      environment: `${targetLocation.type.replace(/-/g, " ")}, ${campaign.world.weather}`,
      canRetreat: true,
      questId: quest.id,
    };
    return {
      id: makeId("enc"),
      kind: "quest",
      title: quest.title,
      locationId: targetLocation.id,
      questId: quest.id,
      activityId: "quest-combat",
      paragraphs: [
        targetLocation.description,
        quest.description,
        objective.description,
        `${archetype?.name ?? "The creature"} is not waiting for a better moment.`,
      ],
      scenePrompt: scenePrompt(campaign, targetLocation, `confrontation outside ${targetLocation.name}, storm light, distant threat`),
      options: [
        {
          id: "quest-fight",
          label: "Face it.",
          tone: "bold",
          successText: "Steel answers steel.",
          successEffects: [],
          failureText: "",
          failureEffects: [],
          next: "combat",
          combat: setup,
        },
        {
          id: "quest-withdraw",
          label: "Withdraw and prepare.",
          tone: "neutral",
          successText: "You pull back to make a better plan.",
          successEffects: [],
          failureText: "",
          failureEffects: [],
        },
      ],
      allowFreeText: false,
      source: "engine",
      tags: ["quest", quest.id, "combat"],
    };
  }

  if (objective.type === "collect_item" || objective.type === "deliver_item") {
    const item = objective.targetId ? getItem(objective.targetId) : undefined;
    const quantity = campaign.inventory.entries
      .filter((entry) => entry.itemId === objective.targetId)
      .reduce((sum, entry) => sum + entry.quantity, 0);
    return {
      id: makeId("enc"),
      kind: "quest",
      title: quest.title,
      locationId: targetLocation.id,
      questId: quest.id,
      activityId: "quest-collect",
      paragraphs: [
        targetLocation.description,
        quest.description,
        objective.description,
        quantity >= objective.required
          ? `You have what is needed: ${quantity} × ${item?.name ?? objective.targetId}.`
          : `You still need ${objective.required - quantity} more ${item?.name ?? "of them"}. Forage, trade, or search the wilds.`,
      ],
      scenePrompt: scenePrompt(campaign, targetLocation, `preparation scene, satchel and supplies, practical detail`),
      options: [
        ...(quantity >= objective.required
          ? [
              {
                id: "quest-deliver",
                label: "Hand over what you have.",
                tone: "kind" as const,
                successText: `You hand over the ${item?.name ?? "goods"}.`,
                successEffects: [
                  { type: "quest_event" as const, objectiveType: objective.type, targetId: objective.targetId, amount: 1 },
                  { type: "xp" as const, amount: 15 },
                ],
                failureText: "",
                failureEffects: [],
              },
            ]
          : []),
        {
          id: "quest-search",
          label: "Search the area for more.",
          tone: "cunning",
          check: check("survival", difficultyDc(campaign, 10), "Find what you need"),
          successText: "You find enough to make the next step possible.",
          successEffects: [
            { type: "item", itemId: objective.targetId ?? "moonpetal", quantity: objective.required - quantity },
            { type: "quest_event", objectiveType: objective.type, targetId: objective.targetId, amount: 1 },
            { type: "xp", amount: 8 },
          ],
          failureText: "There is nothing here that will do.",
          failureEffects: [],
        },
        {
          id: "quest-leave",
          label: "Step away for now.",
          tone: "neutral",
          successText: "You leave the task for another hour.",
          successEffects: [],
          failureText: "",
          failureEffects: [],
        },
      ],
      allowFreeText: true,
      source: "engine",
      tags: ["quest", quest.id, "collection"],
    };
  }

  if (objective.type === "faction_reputation") {
    const faction = campaign.factions.find((item) => item.id === objective.targetId);
    const current = faction?.playerReputation ?? 0;
    return {
      id: makeId("enc"),
      kind: "quest",
      title: quest.title,
      locationId: targetLocation.id,
      questId: quest.id,
      activityId: "quest-reputation",
      paragraphs: [
        targetLocation.description,
        quest.description,
        objective.description,
        `${faction?.name ?? "The faction"} currently regards you with ${current >= 0 ? "some" : "open"} suspicion. ${current >= objective.required ? "That is enough to ask for their help." : "You will need to earn more standing first."}`,
      ],
      scenePrompt: scenePrompt(campaign, targetLocation, `formal hall or faction meeting, banners, guarded atmosphere`),
      options: [
        ...(current >= objective.required
          ? [
              {
                id: "quest-call-favour",
                label: "Call in the favour.",
                tone: "kind" as const,
                successText: "They honour the debt, though not warmly.",
                successEffects: [
                  { type: "quest_event" as const, objectiveType: "faction_reputation" as const, targetId: objective.targetId, amount: 1 },
                  { type: "xp" as const, amount: 15 },
                ],
                failureText: "",
                failureEffects: [],
              },
            ]
          : []),
        {
          id: "quest-reputation-leave",
          label: "Leave and build more standing.",
          tone: "neutral",
          successText: "You will need another way in.",
          successEffects: [],
          failureText: "",
          failureEffects: [],
        },
      ],
      allowFreeText: true,
      source: "engine",
      tags: ["quest", quest.id, "faction"],
    };
  }

  // Reach/discover objectives normally resolve through travel. Give the player
  // an actionable confirmation instead of a dead end.
  return {
    id: makeId("enc"),
    kind: "quest",
    title: quest.title,
    locationId: targetLocation.id,
    questId: quest.id,
    activityId: "quest-guidance",
    paragraphs: [
      quest.description,
      objective.description,
      objective.targetLocationId
        ? `The road leads to ${targetLocation.name}. Travel there when you are ready.`
        : "The next step is already in motion.",
    ],
    scenePrompt: scenePrompt(campaign, targetLocation, `road leading toward the horizon, destination in the distance`),
    options: [
      {
        id: "quest-guidance-leave",
        label: "Return to the map.",
        tone: "neutral",
        successText: "You check your route and set the next marker.",
        successEffects: [],
        failureText: "",
        failureEffects: [],
      },
    ],
    allowFreeText: false,
    source: "engine",
    tags: ["quest", quest.id, "guidance"],
  };
}

/* ------------------------------------------------------------------ */
/* Travel, Classic & activities dispatcher                             */
/* ------------------------------------------------------------------ */

export function buildTravelEncounter(campaign: Campaign, destinationId: string): EncounterBlueprint | undefined {
  const location = locationOf(campaign, destinationId);
  if (!location) return undefined;
  const rng = sceneRng(campaign, `travel:${destinationId}:${campaign.world.day}:${campaign.world.hour}`);
  const candidates = enemiesForBiome(location.biome, location.dangerLevel);
  if (candidates.length === 0) return undefined;
  const enemy = candidates[rng.int(0, candidates.length - 1)];
  const count = location.dangerLevel >= 6 ? 2 : 1;
  const setup: CombatSetup = {
    enemies: Array.from({ length: count }, () => ({
      archetypeId: enemy.id,
      level: Math.max(1, campaign.player.level + Math.floor(location.dangerLevel / 4)),
    })),
    environment: `road to ${location.name}, ${campaign.world.weather}`,
    canRetreat: true,
  };
  const toll = 10 + location.dangerLevel * 3;

  return {
    id: makeId("enc"),
    kind: "travel",
    title: "The Road Interrupts",
    locationId: destinationId,
    activityId: "travel",
    paragraphs: [
      `The road to ${location.name} narrows between old trees and older stones.`,
      `${enemy.name} ${count > 1 ? "are" : "is"} waiting where the light is worst. They have clearly done this before.`,
      `"Easy now," one of them says. "There is a toll. It can be coin, or it can be blood."`,
    ],
    scenePrompt: scenePrompt(campaign, location, `road ambush at dusk, silhouettes at the treeline, tense composition`),
    options: [
      option({
        id: "travel-fight",
        label: "Draw steel.",
        tone: "bold",
        next: "combat",
        combat: setup,
        success: { text: "You answer with the only language the road understands.", effects: [] },
      }),
      option({
        id: "travel-talk",
        label: "Try to talk them down.",
        tone: "kind",
        check: check("persuasion", difficultyDc(campaign, 13), "Find the reasonable part of a robber"),
        success: {
          text: "The leader listens longer than expected. In the end, they step aside and take a smaller toll than they could have.",
          effects: [
            { type: "gold", amount: -Math.min(campaign.inventory.gold, toll) },
            { type: "xp", amount: 20 },
            { type: "chronicle", category: "decision", summary: "Talked a road ambush out of a fight." },
          ],
        },
        failure: { text: "The talking stops. The steel does not.", effects: [] },
        next: "combat",
        combat: setup,
      }),
      option({
        id: "travel-pay",
        label: `Pay the toll (${toll} gold).`,
        tone: "neutral",
        requires: [{ type: "gold", value: toll, description: `Requires ${toll} gold` }],
        success: {
          text: "Coin changes hands. The road opens. Somewhere behind you, someone laughs at how easy that was.",
          effects: [
            { type: "gold", amount: -toll },
            { type: "xp", amount: 4 },
          ],
        },
      }),
      option({
        id: "travel-slip",
        label: "Slip away through the trees.",
        tone: "cunning",
        check: check("stealth", difficultyDc(campaign, 12), "Leave without being followed"),
        success: {
          text: "You move quietly, take the long way around, and arrive with your purse intact.",
          effects: [{ type: "xp", amount: 16 }],
        },
        failure: {
          text: "A branch snaps. The ambush becomes a chase, and the chase becomes a fight.",
          effects: [{ type: "damage", amount: 4 }],
        },
        next: "combat",
        combat: setup,
      }),
    ],
    allowFreeText: true,
    source: "engine",
    tags: ["travel", "ambush", enemy.id],
  };
}

export function buildClassicEncounter(campaign: Campaign): EncounterBlueprint {
  const location = currentLocation(campaign);
  const rng = sceneRng(campaign, `classic:${location.id}:${campaign.world.day}`);
  const npc = chooseNpc(campaign, location, rng);
  const name = npc?.name ?? "A traveller";
  const cause = rng.pick([
    "The crown's shards have changed who people trust.",
    "A faction is demanding an answer the town cannot give.",
    "An old debt has come due at the worst possible time.",
    "The road is no longer safe, and everyone knows it.",
  ]);
  return {
    id: makeId("enc"),
    kind: "classic",
    title: `The Road at ${location.name}`,
    locationId: location.id,
    npcId: npc?.id,
    activityId: "classic",
    paragraphs: [
      location.description,
      `${name} looks you over and decides you are either part of the problem or part of the answer.`,
      cause,
      `"So tell me, traveller — what do you make of all this?"`,
    ],
    scenePrompt: scenePrompt(campaign, location, `classic fantasy encounter on the road at ${location.name}`),
    npcDialogue: `What do you make of all this, traveller?`,
    options: [
      {
        id: "classic-kind",
        label: "They deserve better than fear. I will help.",
        tone: "kind",
        successText: `${name} nods slowly. "Then you have at least one friend on this road."`,
        successEffects: [
          { type: "classic", field: "allies", amount: 1 },
          { type: "xp", amount: 12 },
          ...(npc
            ? [
                { type: "relationship" as const, npcId: npc.id, dimension: "trust" as const, delta: 5 },
                { type: "relationship" as const, npcId: npc.id, dimension: "affection" as const, delta: 3 },
              ]
            : []),
          { type: "chronicle", category: "relationship", summary: `Won an ally at ${location.name}.` },
        ],
        failureText: "",
        failureEffects: [],
      },
      {
        id: "classic-neutral",
        label: "I keep my own counsel until I see the cost.",
        tone: "neutral",
        successText: `${name} shrugs. "Careful. Careful people are the first ones everyone else stops counting on."`,
        successEffects: [
          { type: "xp", amount: 6 },
          ...(npc
            ? [
                { type: "relationship" as const, npcId: npc.id, dimension: "respect" as const, delta: 2 },
              ]
            : []),
        ],
        failureText: "",
        failureEffects: [],
      },
      {
        id: "classic-hostile",
        label: "That is not my problem. Get out of my way.",
        tone: "hostile",
        successText: `${name} steps back, expression closing. "No. I suppose it is not."`,
        successEffects: [
          { type: "classic", field: "enemies", amount: 1 },
          { type: "xp", amount: 6 },
          ...(npc
            ? [
                { type: "relationship" as const, npcId: npc.id, dimension: "trust" as const, delta: -6 },
                { type: "relationship" as const, npcId: npc.id, dimension: "rivalry" as const, delta: 5 },
              ]
            : []),
          { type: "chronicle", category: "relationship", summary: `Made an enemy at ${location.name}.` },
        ],
        failureText: "",
        failureEffects: [],
      },
    ],
    allowFreeText: true,
    source: "engine",
    tags: ["classic", location.type],
  };
}

export function buildActivityEncounter(campaign: Campaign, activityId: string): EncounterBlueprint | null {
  const location = currentLocation(campaign);
  switch (activityId) {
    case "talk":
    case "sailors":
    case "garrison":
      return buildTalkEncounter(campaign, location, activityId);
    case "recruit": {
      const candidate = recruitableNpcsAtLocation(campaign, location.id)[0];
      return buildTalkEncounter(campaign, location, activityId, candidate);
    }
    case "rumors":
      return buildRumorEncounter(campaign, location);
    case "court":
    case "politics":
      return buildCourtEncounter(campaign, location, activityId);
    case "help":
      return buildHelpEncounter(campaign, location);
    case "inspect":
      return buildInspectEncounter(campaign, location);
    case "explore":
    case "treasure":
      return buildExploreEncounter(campaign, location, activityId);
    case "gather":
      return buildGatherEncounter(campaign, location);
    case "hunt":
      return buildHuntEncounter(campaign, location);
    case "pray":
      return buildPrayEncounter(campaign, location);
    case "research":
    case "investigate":
      return buildResearchEncounter(campaign, location, activityId);
    case "study":
    case "train":
      return buildTrainingEncounter(campaign, location, activityId);
    default:
      return buildAmbientEncounter(campaign, location, "An Unfamiliar Place", activityId);
  }
}

export function questTargetNpc(campaign: Campaign, quest: Quest): NPC | undefined {
  const objective = getPursuitObjective(quest);
  if (objective?.type !== "talk_npc") return undefined;
  return campaign.npcs.find((npc) => npc.id === objective.targetId);
}

export function sceneEnemies(campaign: Campaign): string[] {
  return activeCompanions(campaign).map((npc) => npc.name);
}

export function recruitableAt(campaign: Campaign, locationId: string): NPC[] {
  return recruitableNpcsAtLocation(campaign, locationId);
}