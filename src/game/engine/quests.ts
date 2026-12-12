import type {
  Campaign,
  GameEffect,
  ObjectiveType,
  Quest,
  QuestBranch,
  QuestObjective,
} from "../domain/types";
import { createRng, hashString } from "../random";
import { makeCampaignEnding } from "../data/endings";
import { getItem } from "../data/items";
import { getEnemy } from "../data/enemies";
import { addCodexEntry, addChronicle } from "./chronicle";
import { countItem } from "./inventory";
import { meetsAllRequirements } from "./requirements";
import { applyRewards } from "./rewards";
import { clamp, makeId } from "./core";

export const CHAPTER_TITLES = [
  "Chapter I — The Shattered Crown",
  "Chapter II — A Court of Knives",
  "Chapter III — The Last Shard",
] as const;

const MAIN_CHAPTER_TITLE = (chapter: number): string =>
  CHAPTER_TITLES[clamp(chapter - 1, 0, CHAPTER_TITLES.length - 1)];

interface QuestProgressUpdate {
  questId: string;
  questTitle: string;
  objectiveId: string;
  objective: string;
  progress: number;
  required: number;
  completed: boolean;
  questCompleted: boolean;
}

function objective(
  id: string,
  type: ObjectiveType,
  description: string,
  targetId?: string,
  targetLocationId?: string,
  required = 1
): QuestObjective {
  return { id, type, description, targetId, targetLocationId, required, progress: 0 };
}

function pickLocation(campaign: Campaign, types: string[], fallbackIndex = 0) {
  return (
    campaign.world.locations.find((location) => types.includes(location.type)) ??
    campaign.world.locations[fallbackIndex % Math.max(1, campaign.world.locations.length)]
  );
}

function mainDecisionBranches(campaign: Campaign, chapter: number, decisionObjectiveId: string): QuestBranch[] {
  const capital = pickLocation(campaign, ["capital", "castle", "town"]);
  const faction =
    campaign.factions.find((item) => item.id === capital?.controllingFactionId) ?? campaign.factions[0];
  const leader = campaign.npcs.find((npc) => npc.role === "faction-leader" && npc.factionId === faction?.id);
  const progressEffect: GameEffect = {
    type: "quest_objective",
    questId: `main_${chapter}`,
    objectiveId: decisionObjectiveId,
    amount: 1,
  };

  if (chapter >= 3) {
    return [
      {
        id: "restore-crown",
        label: "Restore the crown to a ruler you trust.",
        description: "The realm needs a centre. You choose hands you can live with.",
        effects: [
          { type: "flag", flag: "finalChoice", value: "crown" },
          progressEffect,
          { type: "chronicle", category: "decision", summary: "The Emerald Crown was restored to the throne.", importance: 5 },
        ],
      },
      {
        id: "take-shadow",
        label: "Take the shard's power into yourself.",
        description: "No throne. No council. Only the certainty that you will not be overruled.",
        effects: [
          { type: "flag", flag: "finalChoice", value: "shadow" },
          progressEffect,
          { type: "chronicle", category: "decision", summary: "The player claimed the crown's power for themselves.", importance: 5 },
        ],
      },
      {
        id: "hide-crown",
        label: "Hide the crown where no court can reach it.",
        description: "Let the realm learn to live without a single answer.",
        effects: [
          { type: "flag", flag: "finalChoice", value: "hidden" },
          progressEffect,
          { type: "chronicle", category: "decision", summary: "The crown was hidden away and the realm left to find its own balance.", importance: 5 },
        ],
      },
      {
        id: "break-crown",
        label: "Break the crown and end the line.",
        description: "If no one can wear it, no one can use it. There will be a price.",
        effects: [
          { type: "flag", flag: "finalChoice", value: "fracture" },
          progressEffect,
          { type: "chronicle", category: "decision", summary: "The crown was broken and the realm divided into new powers.", importance: 5 },
        ],
      },
    ];
  }

  return [
    {
      id: "back-crown",
      label: faction ? `Back ${faction.name}'s claim.` : "Back the old order.",
      description: "Stability has a shape, and you have seen it work before.",
      effects: [
        { type: "flag", flag: `chapter${chapter}Choice`, value: "crown" },
        ...(faction ? [{ type: "reputation", factionId: faction.id, delta: 8 } as GameEffect] : []),
        ...(leader ? [{ type: "relationship", npcId: leader.id, dimension: "trust", delta: 6 } as GameEffect] : []),
        progressEffect,
      ],
    },
    {
      id: "back-commons",
      label: "Back the people's council.",
      description: "The old houses have had their turn. Let the towns speak.",
      effects: [
        { type: "flag", flag: `chapter${chapter}Choice`, value: "commons" },
        ...(faction ? [{ type: "reputation", factionId: faction.id, delta: -4 } as GameEffect] : []),
        ...(leader ? [{ type: "relationship", npcId: leader.id, dimension: "trust", delta: -6 } as GameEffect] : []),
        progressEffect,
      ],
    },
    {
      id: "keep-shard",
      label: "Keep the shard's counsel to yourself.",
      description: "You do not trust either side with the whole truth.",
      effects: [
        { type: "flag", flag: `chapter${chapter}Choice`, value: "self" },
        progressEffect,
      ],
    },
  ];
}

export function createMainQuest(campaign: Campaign, chapter: number): Quest {
  const existing = campaign.quests.find((quest) => quest.isMain && quest.chapter === chapter);
  if (existing) return existing;

  const capital = pickLocation(campaign, ["capital", "castle", "town"]);
  const ruins = pickLocation(campaign, ["ruins", "landmark", "dungeon", "cave", "hidden-settlement"]);
  const dungeon = pickLocation(campaign, ["dungeon", "cave", "ruins", "fortress"]);
  const leader = campaign.npcs.find((npc) => npc.role === "faction-leader") ?? campaign.npcs[0];
  const decisionObjectiveId = `main_${chapter}_decision`;
  const objectives: QuestObjective[] = [];

  objectives.push(
    objective(
      `main_${chapter}_ally`,
      "talk_npc",
      leader ? `Speak with ${leader.name} about the shard's movements.` : "Find someone who knows the shard's movements.",
      leader?.id,
      leader?.locationId ?? capital?.id
    )
  );

  if (chapter === 1) {
    objectives.push(
      objective(
        `main_1_travel`,
        "reach_location",
        `Travel to ${ruins?.name ?? "the old ruins"}.`,
        ruins?.id,
        ruins?.id
      ),
      objective(
        `main_1_clue`,
        "investigate_clue",
        `Search ${ruins?.name ?? "the ruins"} for traces of the crown.`,
        ruins?.id,
        ruins?.id,
        1
      )
    );
  } else if (chapter === 2) {
    const enemyId = getEnemy("shadow-hound") ? "shadow-hound" : "bandit";
    objectives.push(
      objective(
        `main_2_hunt`,
        "defeat_enemy",
        `Break the ${getEnemy(enemyId)?.name ?? "creature"} holding ${dungeon?.name ?? "the dungeon"}.`,
        enemyId,
        dungeon?.id
      ),
      objective(
        `main_2_clue`,
        "investigate_clue",
        `Examine the ritual site beneath ${dungeon?.name ?? "the dungeon"}.`,
        dungeon?.id,
        dungeon?.id
      )
    );
  } else {
    const bossId = campaign.theme === "dark-fantasy" || campaign.theme === "magical-academy" || campaign.theme === "mystery"
      ? "necromancer"
      : campaign.theme === "high-fantasy" || campaign.theme === "mythological"
        ? "dragon"
        : "warlord";
    const boss = getEnemy(bossId);
    objectives.push(
      objective(
        `main_3_reach`,
        "reach_location",
        `Reach ${ruins?.name ?? "the final redoubt"}.`,
        ruins?.id,
        ruins?.id
      ),
      objective(
        `main_3_boss`,
        "defeat_enemy",
        `Defeat ${boss?.name ?? "the power behind the crown"}.`,
        bossId,
        ruins?.id
      )
    );
  }

  objectives.push(
    objective(
      decisionObjectiveId,
      "make_decision",
      chapter >= 3 ? "Decide what happens to the Emerald Crown." : "Decide how to answer the court's demand.",
      `main_${chapter}_decision`,
      capital?.id
    )
  );

  const rewards = [
    { type: "xp" as const, amount: 120 * chapter },
    { type: "gold" as const, amount: 60 * chapter },
    ...(chapter < 3
      ? [{ type: "item" as const, itemId: "emerald-shard", amount: 1, description: "an Emerald Shard" }]
      : [{ type: "item" as const, itemId: "crown-of-eldoria", amount: 1, description: "the Emerald Crown" }]),
  ];

  const quest: Quest = {
    id: `main_${chapter}`,
    arcId: "emerald-arc",
    chapter,
    title:
      chapter === 1
        ? "The Shattered Crown"
        : chapter === 2
          ? "A Court of Knives"
          : "The Last Shard",
    description:
      chapter === 1
        ? "The Emerald Crown has been broken and its shards scattered. The first shard is close — close enough that someone has already started looking for it."
        : chapter === 2
          ? "Every faction in the realm has a different story about the crown. One of those stories is a lie, and the person telling it is already in the capital."
          : "The last shard is within reach. What the realm becomes next will be decided by what you do with it.",
    category: "main",
    giverNpcId: leader?.id,
    locationId: capital?.id,
    objectives,
    prerequisites: [],
    rewards,
    failureConditions: [],
    branches: mainDecisionBranches(campaign, chapter, decisionObjectiveId),
    status: "active",
    isMain: true,
    hints: [
      "Talk to people in the settlements you pass through. Conversation reveals quests.",
      "The world map shows discovered locations. Quest markers reveal where the next step lies.",
      "Skill checks are resolved by the engine: d20 + attribute + skill versus difficulty.",
    ],
    journal: [
      chapter === 1
        ? "The crown is broken. The realm needs someone to put the pieces in order."
        : chapter === 2
          ? "The court is moving. So is whatever is in the dark beneath it."
          : "The final shard is close. The choice will outlast the crown.",
    ],
    tracked: true,
    createdAt: new Date().toISOString(),
    targetLocationId: capital?.id,
  };

  campaign.quests.forEach((existingQuest) => {
    if (existingQuest.tracked && existingQuest.id !== quest.id) existingQuest.tracked = false;
  });
  campaign.quests.push(quest);
  campaign.chapter = chapter;
  campaign.chapterTitle = MAIN_CHAPTER_TITLE(chapter);

  addCodexEntry(campaign, {
    category: "quests",
    title: quest.title,
    summary: quest.description,
    body: quest.description,
    relatedIds: [quest.id],
    tags: ["main-quest"],
  });
  addChronicle(campaign, {
    category: "quest",
    title: `Quest begun: ${quest.title}`,
    description: quest.description,
    importance: 5,
    relatedEntityIds: [quest.id],
  });
  revealQuestTargets(campaign, quest);
  return quest;
}

export function createSideQuests(campaign: Campaign, count = 4): Quest[] {
  const rng = createRng(hashString(`side-quests:${campaign.seed}`));
  const givers = campaign.npcs.filter(
    (npc) =>
      npc.alive &&
      !npc.companion?.recruited &&
      ["innkeeper", "merchant", "warden", "archivist", "elder", "priest", "ranger", "scholar"].includes(npc.role)
  );
  const settlements = campaign.world.locations.filter((location) =>
    ["town", "village", "port", "capital", "hidden-settlement"].includes(location.type)
  );
  const wilds = campaign.world.locations.filter((location) =>
    ["ruins", "dungeon", "cave", "forest-camp", "landmark", "swamp"].includes(location.type as string)
  );
  const created: Quest[] = [];

  const templates = [
    () => {
      const giver = rng.pick(givers.length ? givers : campaign.npcs);
      const target = rng.pick(wilds.length ? wilds : campaign.world.locations);
      const quest: Quest = {
        id: makeId("quest"),
        title: `What the ${target?.name ?? "ruins"} Remember`,
        description: `${giver?.name ?? "Someone"} wants to know what happened at ${target?.name ?? "the old place"} — before someone else does.`,
        category: "investigation",
        giverNpcId: giver?.id,
        locationId: giver?.locationId,
        objectives: [
          objective("q_travel", "reach_location", `Travel to ${target?.name ?? "the site"}.`, target?.id, target?.id),
          objective("q_clue", "investigate_clue", "Investigate the site.", target?.id, target?.id),
        ],
        prerequisites: [{ type: "level", value: 1 }],
        rewards: [
          { type: "xp", amount: 80 },
          { type: "gold", amount: 45 },
          { type: "item", itemId: "healing-potion", amount: 1, description: "a Healing Potion" },
        ],
        failureConditions: [],
        branches: [],
        status: "available",
        isMain: false,
        hints: ["Investigate activities appear at ruins and old landmarks."],
        journal: [`${giver?.name ?? "The giver"} asked you to look into ${target?.name ?? "the site"}.`],
        tracked: false,
        createdAt: new Date().toISOString(),
        targetLocationId: target?.id,
      };
      return quest;
    },
    () => {
      const giver = rng.pick(givers.length ? givers : campaign.npcs);
      const target = rng.pick(wilds.length ? wilds : campaign.world.locations);
      const enemyId = rng.pick(["wolf", "bandit", "ghoul", "drowned-one"]);
      const enemy = getEnemy(enemyId);
      const quest: Quest = {
        id: makeId("quest"),
        title: `The ${enemy?.name ?? "Thing"} on the Road`,
        description: `Travellers are going missing near ${target?.name ?? "the road"}. ${giver?.name ?? "The locals"} will pay for a solution with fewer questions than the constabulary.`,
        category: "survival",
        giverNpcId: giver?.id,
        locationId: giver?.locationId,
        objectives: [
          objective("q_hunt", "defeat_enemy", `Defeat the ${enemy?.name ?? "threat"}.`, enemyId, target?.id),
        ],
        prerequisites: [],
        rewards: [{ type: "xp", amount: 90 }, { type: "gold", amount: 55 }],
        failureConditions: [],
        branches: [],
        status: "available",
        isMain: false,
        hints: ["Explore the wilds and choose the fight option when prompted."],
        journal: [`A ${enemy?.name ?? "threat"} is preying on the road to ${target?.name ?? "the wilds"}.`],
        tracked: false,
        createdAt: new Date().toISOString(),
        targetLocationId: target?.id,
      };
      return quest;
    },
    () => {
      const giver = rng.pick(givers.length ? givers : campaign.npcs);
      const target = campaign.world.locations.find((location) => location.type === "forest-camp") ?? rng.pick(campaign.world.locations);
      const quest: Quest = {
        id: makeId("quest"),
        title: "A Remedy for the Winter",
        description: `The healer needs moonpetal before the cold sets in. Two blooms will be enough.`,
        category: "collection",
        giverNpcId: giver?.id,
        locationId: giver?.locationId,
        objectives: [
          objective("q_collect", "collect_item", "Gather 2 Moonpetal.", "moonpetal", target?.id, 2),
        ],
        prerequisites: [],
        rewards: [{ type: "gold", amount: 70 }, { type: "xp", amount: 60 }, { type: "item", itemId: "greater-healing-potion", amount: 1, description: "a Greater Healing Potion" }],
        failureConditions: [],
        branches: [],
        status: "available",
        isMain: false,
        hints: ["Forage in forest camps and villages."],
        journal: [giver ? `${giver.name} needs moonpetal.` : "A healer needs moonpetal."],
        tracked: false,
        createdAt: new Date().toISOString(),
        targetLocationId: target?.id,
      };
      return quest;
    },
    () => {
      const giver = rng.pick(givers.length ? givers : campaign.npcs);
      const quest: Quest = {
        id: makeId("quest"),
        title: "A Friend in the Hall",
        description: `A minor courtier wants a word kept out of official records. Help them, and the favour will be returned.`,
        category: "faction",
        giverNpcId: giver?.id,
        locationId: giver?.locationId,
        objectives: [
          objective("q_talk", "talk_npc", `Hear ${giver?.name ?? "the courtier"} out.`, giver?.id, giver?.locationId),
        ],
        prerequisites: [],
        rewards: [
          { type: "xp", amount: 50 },
          { type: "gold", amount: 30 },
          ...(campaign.factions[0]
            ? [{ type: "reputation" as const, targetId: campaign.factions[0].id, amount: 6 }]
            : []),
        ],
        failureConditions: [],
        branches: [],
        status: "available",
        isMain: false,
        hints: ["Talk to people in towns and castles."],
        journal: ["A courtier is looking for a discreet ally."],
        tracked: false,
        createdAt: new Date().toISOString(),
        targetLocationId: giver?.locationId,
      };
      return quest;
    },
  ];

  for (let index = 0; index < count; index++) {
    const quest = templates[index % templates.length]();
    // Stable deduplication: do not offer the same title twice.
    if (campaign.quests.some((existing) => existing.title === quest.title)) continue;
    campaign.quests.push(quest);
    created.push(quest);
  }
  void settlements;
  return created;
}

export function createCompanionQuest(campaign: Campaign, npcId: string): Quest | undefined {
  const npc = campaign.npcs.find((item) => item.id === npcId);
  if (!npc?.companion) return undefined;
  const existing = campaign.quests.find((quest) => quest.category === "companion" && quest.giverNpcId === npcId);
  if (existing) return existing;

  const rng = createRng(hashString(`companion-quest:${campaign.seed}:${npcId}`));
  const wild = rng.pick(
    campaign.world.locations.filter((location) =>
      ["ruins", "dungeon", "cave", "forest-camp", "landmark", "hidden-settlement"].includes(location.type)
    )
  ) ?? campaign.world.locations[0];
  const witness = rng.pick(
    campaign.npcs.filter((candidate) => candidate.id !== npcId && candidate.alive)
  );
  const title = npc.title?.replace(/^.*?(?=[A-Z])/, "") ?? "A Personal Matter";
  const quest: Quest = {
    id: makeId("quest"),
    title: `${npc.name}: ${title}`,
    description: npc.companion.personalObjectives.join(" ") || `${npc.name} has something unfinished.`,
    category: "companion",
    giverNpcId: npcId,
    locationId: npc.locationId,
    objectives: [
      ...(witness
        ? [objective("cq_talk", "talk_npc", `Find ${witness.name} and ask what they know.`, witness.id, witness.locationId)]
        : []),
      objective("cq_travel", "reach_location", `Travel with ${npc.name} to ${wild?.name ?? "the old place"}.`, wild?.id, wild?.id),
      objective("cq_clue", "investigate_clue", `See ${npc.name}'s business through.`, wild?.id, wild?.id),
    ],
    prerequisites: [],
    rewards: [
      { type: "xp", amount: 140 },
      { type: "relationship", targetId: npcId, amount: 15, description: `${npc.name}'s trust deepens` },
      ...(wild ? [{ type: "item" as const, itemId: "greater-healing-potion", amount: 1 }] : []),
    ],
    failureConditions: [],
    branches: [],
    status: "active",
    isMain: false,
    hints: [`Bring ${npc.name} along. Their past is not going to resolve itself.`],
    journal: [npc.companion.personalObjectives.join(" ") || `${npc.name} needs help.`],
    tracked: false,
    createdAt: new Date().toISOString(),
    targetLocationId: wild?.id,
  };
  campaign.quests.push(quest);
  npc.companion.personalQuestId = quest.id;
  revealQuestTargets(campaign, quest);
  addChronicle(campaign, {
    category: "quest",
    title: `Companion quest: ${quest.title}`,
    description: quest.description,
    importance: 3,
    relatedEntityIds: [quest.id, npcId],
  });
  return quest;
}

export function revealQuestTargets(campaign: Campaign, quest: Quest): void {
  const targets = new Set<string>();
  for (const objective of quest.objectives) {
    if (objective.targetLocationId) targets.add(objective.targetLocationId);
  }
  if (quest.locationId) targets.add(quest.locationId);
  const revealed: string[] = [];

  // Only the destination is revealed. The roads leading there stay under fog
  // of war; travelling a multi-leg journey discovers the waypoints en route.
  for (const targetId of targets) {
    const location = campaign.world.locations.find((item) => item.id === targetId);
    if (!location) continue;
    if (!location.discovered) {
      location.discovered = true;
      location.rumored = true;
      revealed.push(location.name);
    }
  }

  if (revealed.length > 0) {
    const targetName = campaign.world.locations.find((location) => targets.has(location.id))?.name ?? "the next lead";
    addChronicle(campaign, {
      category: "discovery",
      title: `Quest lead: ${targetName}`,
      description: `The quest "${quest.title}" reveals a destination: ${revealed.join(", ")}. The roads between are still unknown.`,
      importance: 2,
      relatedEntityIds: [quest.id, ...targets],
    });
  }
}

export function seedInitialQuests(campaign: Campaign): void {
  createMainQuest(campaign, 1);
  const sideQuests = createSideQuests(campaign, 4);
  if (sideQuests.length > 0) {
    campaign.summary = `${campaign.player.name} arrived in ${campaign.world.name}. The crown is broken; ${sideQuests.length} leads are already waiting.`;
  }
}

export function questById(campaign: Campaign, id: string): Quest | undefined {
  return campaign.quests.find((quest) => quest.id === id);
}

export function availableQuests(campaign: Campaign): Quest[] {
  return campaign.quests.filter((quest) => {
    if (quest.status !== "available" && quest.status !== "locked") return false;
    return meetsAllRequirements(campaign, quest.prerequisites).met;
  });
}

export function lockedQuests(campaign: Campaign): Quest[] {
  return campaign.quests.filter(
    (quest) =>
      (quest.status === "available" || quest.status === "locked") &&
      !meetsAllRequirements(campaign, quest.prerequisites).met
  );
}

export function activeQuests(campaign: Campaign): Quest[] {
  return campaign.quests.filter((quest) => quest.status === "active");
}

export function trackedQuest(campaign: Campaign): Quest | undefined {
  return campaign.quests.find((quest) => quest.tracked && quest.status === "active");
}

export function acceptQuest(campaign: Campaign, questId: string): { success: boolean; message: string } {
  const quest = questById(campaign, questId);
  if (!quest) return { success: false, message: "That quest does not exist." };
  if (quest.status === "active") return { success: false, message: "That quest is already active." };
  if (quest.status === "completed" || quest.status === "failed") {
    return { success: false, message: "That quest is already resolved." };
  }
  const eligibility = meetsAllRequirements(campaign, quest.prerequisites);
  if (!eligibility.met) {
    return { success: false, message: eligibility.unmet.map((item) => item.reason).join(", ") };
  }
  quest.status = "active";
  quest.journal.push("Quest accepted.");
  revealQuestTargets(campaign, quest);
  if (!trackedQuest(campaign)) trackQuest(campaign, quest.id);
  addChronicle(campaign, {
    category: "quest",
    title: `Quest accepted: ${quest.title}`,
    description: quest.description,
    importance: 3,
    relatedEntityIds: [quest.id],
  });
  addCodexEntry(campaign, {
    category: "quests",
    title: quest.title,
    summary: quest.description,
    body: quest.hints.join("\n"),
    relatedIds: [quest.id],
  });
  return { success: true, message: `Quest accepted: ${quest.title}.` };
}

export function trackQuest(campaign: Campaign, questId: string): void {
  for (const quest of campaign.quests) quest.tracked = quest.id === questId && quest.status === "active";
}

export function abandonQuest(campaign: Campaign, questId: string): { success: boolean; message: string } {
  const quest = questById(campaign, questId);
  if (!quest || quest.status !== "active") return { success: false, message: "That quest is not active." };
  if (quest.isMain) return { success: false, message: "The main story cannot be abandoned." };
  quest.status = "failed";
  quest.journal.push("Quest abandoned.");
  addChronicle(campaign, {
    category: "quest",
    title: `Quest abandoned: ${quest.title}`,
    description: "The opportunity was left behind.",
    importance: 2,
    relatedEntityIds: [quest.id],
  });
  return { success: true, message: `Abandoned: ${quest.title}.` };
}

export function failQuest(campaign: Campaign, quest: Quest, reason: string): void {
  if (quest.status !== "active") return;
  quest.status = "failed";
  quest.journal.push(`Failed: ${reason}`);
  addChronicle(campaign, {
    category: "quest",
    title: `Quest failed: ${quest.title}`,
    description: reason,
    importance: quest.isMain ? 5 : 3,
    relatedEntityIds: [quest.id],
  });
}

export interface CompleteQuestResult {
  rewards: ReturnType<typeof applyRewards>;
  nextQuest?: Quest;
  ending?: boolean;
}

export function completeQuest(campaign: Campaign, questId: string): CompleteQuestResult {
  const quest = questById(campaign, questId);
  if (!quest || quest.status === "completed" || quest.status === "failed") return { rewards: [] };
  quest.status = "completed";
  quest.completedAt = new Date().toISOString();
  quest.tracked = false;
  quest.outcome = quest.outcome ?? "Resolved.";
  quest.journal.push("Quest completed.");
  const rewards = applyRewards(campaign, quest.rewards);
  const questLocation = quest.locationId
    ? campaign.world.locations.find((location) => location.id === quest.locationId)
    : undefined;
  if (questLocation) {
    questLocation.prosperity = clamp(questLocation.prosperity + (quest.isMain ? 8 : 4), 0, 100);
  }

  addChronicle(campaign, {
    category: "quest",
    title: `Quest completed: ${quest.title}`,
    description: quest.description,
    importance: quest.isMain ? 5 : 3,
    relatedEntityIds: [quest.id],
  });
  addCodexEntry(campaign, {
    category: "quests",
    title: quest.title,
    summary: quest.description,
    body: `Completed. ${quest.outcome ?? ""}`,
    relatedIds: [quest.id],
    tags: ["completed"],
  });

  if (quest.category === "companion" && quest.giverNpcId) {
    const npc = campaign.npcs.find((item) => item.id === quest.giverNpcId);
    if (npc?.companion) {
      npc.companion.loyalty = clamp(npc.companion.loyalty + 20, 0, 100);
      npc.relationship.trust = clamp(npc.relationship.trust + 15, -100, 100);
      npc.relationship.affection = clamp(npc.relationship.affection + 12, -100, 100);
    }
  }

  if (quest.isMain) {
    if ((quest.chapter ?? 1) >= 3) {
      finishCampaign(campaign);
      return { rewards, ending: true };
    }
    const nextChapter = (quest.chapter ?? 1) + 1;
    const next = createMainQuest(campaign, nextChapter);
    return { rewards, nextQuest: next };
  }
  return { rewards };
}

export function finishCampaign(campaign: Campaign): void {
  campaign.ending = makeCampaignEnding(campaign);
  campaign.status = "completed";
  campaign.summary = campaign.ending.description;
  addChronicle(campaign, {
    category: "milestone",
    title: campaign.ending.title,
    description: campaign.ending.description,
    importance: 5,
  });
  addCodexEntry(campaign, {
    category: "history",
    title: campaign.ending.title,
    summary: campaign.ending.description,
    body: campaign.ending.description,
    relatedIds: ["ending"],
    tags: ["ending"],
  });
}

export function questProgress(quest: Quest): number {
  const required = quest.objectives.filter((item) => !item.optional);
  if (required.length === 0) return 100;
  const total = required.reduce((sum, objective) => sum + objective.required, 0);
  const progress = required.reduce((sum, objective) => sum + Math.min(objective.progress, objective.required), 0);
  return Math.round((progress / Math.max(1, total)) * 100);
}

export function getPursuitObjective(quest: Quest): QuestObjective | undefined {
  return quest.objectives.find(
    (objective) => !objective.optional && objective.progress < objective.required
  );
}

export function getQuestTargetLocationId(campaign: Campaign, quest: Quest): string | undefined {
  const objective = getPursuitObjective(quest);
  if (objective?.targetLocationId) return objective.targetLocationId;
  return quest.targetLocationId ?? quest.locationId;
}

/** Re-check collection objectives after inventory changes. */
export function syncInventoryObjectives(campaign: Campaign): string[] {
  const changed: string[] = [];
  for (const quest of campaign.quests) {
    if (quest.status !== "active") continue;
    for (const objective of quest.objectives) {
      if (objective.type !== "collect_item" || objective.progress >= objective.required) continue;
      const itemId = objective.targetId;
      if (!itemId) continue;
      const count = Math.min(objective.required, countItem(campaign.inventory, itemId));
      if (count > objective.progress) {
        objective.progress = count;
        changed.push(`${quest.title}: ${objective.description} (${objective.progress}/${objective.required})`);
      }
    }
  }
  return changed;
}

export function checkQuestFailures(campaign: Campaign): Quest[] {
  const failed: Quest[] = [];
  for (const quest of [...campaign.quests]) {
    if (quest.status !== "active" || quest.failureConditions.length === 0) continue;
    if (meetsAllRequirements(campaign, quest.failureConditions).met) {
      failQuest(campaign, quest, "The conditions of the quest were lost.");
      failed.push(quest);
    }
  }
  return failed;
}

export function syncQuestCompletion(campaign: Campaign): CompleteQuestResult[] {
  const results: CompleteQuestResult[] = [];
  for (const quest of [...campaign.quests]) {
    if (quest.status !== "active") continue;
    const required = quest.objectives.filter((objective) => !objective.optional);
    if (required.every((objective) => objective.progress >= objective.required)) {
      results.push(completeQuest(campaign, quest.id));
    }
  }
  return results;
}

/**
 * Records an engine-verified event and advances matching active quests.
 * Events are the only way quest progress moves: AI-generated prose cannot
 * increment an objective directly.
 */
export function recordObjectiveProgress(
  campaign: Campaign,
  type: ObjectiveType,
  targetId?: string,
  amount = 1
): QuestProgressUpdate[] {
  const updates: QuestProgressUpdate[] = [];
  for (const quest of campaign.quests) {
    if (quest.status !== "active") continue;
    for (const objective of quest.objectives) {
      if (objective.type !== type || objective.progress >= objective.required) continue;
      if (objective.targetId && targetId && objective.targetId !== targetId) continue;
      if (objective.targetId && !targetId) continue;

      if (type === "faction_reputation") {
        const faction = campaign.factions.find((item) => item.id === targetId);
        objective.progress = clamp(faction?.playerReputation ?? 0, 0, objective.required);
      } else if (type === "collect_item" || type === "deliver_item") {
        objective.progress = Math.min(
          objective.required,
          countItem(campaign.inventory, objective.targetId ?? targetId ?? "")
        );
      } else {
        objective.progress = Math.min(objective.required, objective.progress + amount);
      }

      const completed = objective.progress >= objective.required;
      if (completed) {
        quest.journal.push(`Objective complete: ${objective.description}`);
      }
      updates.push({
        questId: quest.id,
        questTitle: quest.title,
        objectiveId: objective.id,
        objective: objective.description,
        progress: objective.progress,
        required: objective.required,
        completed,
        questCompleted: false,
      });
    }
  }

  syncInventoryObjectives(campaign);
  syncQuestCompletion(campaign);
  for (const update of updates) {
    const quest = questById(campaign, update.questId);
    update.questCompleted = quest?.status === "completed";
  }
  return updates;
}

export function itemName(itemId: string): string {
  return getItem(itemId)?.name ?? itemId;
}