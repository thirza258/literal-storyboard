import type {
  Campaign,
  CompanionRole,
  NPCMemory,
  NpcActivity,
  NPC,
  RelationshipDimension,
  ScheduleEntry,
} from "../domain/types";
import { addCodexEntry, addChronicle } from "./chronicle";
import { clamp, makeId } from "./core";
import { createCompanionQuest } from "./quests";

export const RELATIONSHIP_DIMENSIONS: {
  id: RelationshipDimension;
  label: string;
  description: string;
  colour: string;
}[] = [
  { id: "trust", label: "Trust", description: "Belief that you are reliable.", colour: "emerald" },
  { id: "affection", label: "Affection", description: "Emotional connection.", colour: "rose" },
  { id: "respect", label: "Respect", description: "Recognition of your capability.", colour: "sky" },
  { id: "loyalty", label: "Loyalty", description: "Willingness to stand with you.", colour: "amber" },
  { id: "fear", label: "Fear", description: "Intimidation and perceived threat.", colour: "violet" },
  { id: "rivalry", label: "Rivalry", description: "Competition or hostility.", colour: "orange" },
];

export function emptyRelationship() {
  return { trust: 0, affection: 0, respect: 0, loyalty: 0, fear: 0, rivalry: 0 };
}

export function updateDisposition(npc: NPC): void {
  const r = npc.relationship;
  npc.disposition = clamp(
    Math.round((r.trust + r.affection + r.respect + r.loyalty) / 4 - (r.fear + r.rivalry) / 3),
    -100,
    100
  );
}

export function adjustRelationship(
  campaign: Campaign,
  npcId: string,
  dimension: RelationshipDimension,
  delta: number
): { npc?: NPC; applied: number } {
  const npc = campaign.npcs.find((item) => item.id === npcId);
  if (!npc) return { applied: 0 };
  const before = npc.relationship[dimension];
  npc.relationship[dimension] = clamp(before + delta, -100, 100);
  updateDisposition(npc);
  const applied = npc.relationship[dimension] - before;

  if (Math.abs(applied) >= 8) {
    recordMemory(campaign, npcId, {
      category: "relationship",
      summary:
        applied > 0
          ? `${campaign.player.name} earned ${Math.abs(applied)} ${dimension}.`
          : `${campaign.player.name} damaged ${dimension} by ${Math.abs(applied)}.`,
      emotionalImpact: applied > 0 ? Math.min(10, Math.ceil(applied / 3)) : Math.max(-10, Math.floor(applied / 3)),
      importance: Math.min(8, Math.ceil(Math.abs(applied) / 2)),
    });
  }
  return { npc, applied };
}

export function adjustCompanionLoyalty(campaign: Campaign, npcId: string, delta: number): number {
  const npc = campaign.npcs.find((item) => item.id === npcId);
  if (!npc?.companion) return 0;
  const before = npc.companion.loyalty;
  npc.companion.loyalty = clamp(before + delta, 0, 100);
  npc.relationship.loyalty = clamp(npc.relationship.loyalty + delta, -100, 100);
  updateDisposition(npc);
  return npc.companion.loyalty - before;
}

export function recordMemory(
  campaign: Campaign,
  npcId: string,
  input: {
    category: string;
    summary: string;
    emotionalImpact?: number;
    importance?: number;
    eventId?: string;
  }
): NPCMemory | undefined {
  const npc = campaign.npcs.find((item) => item.id === npcId);
  if (!npc) return undefined;
  const memory: NPCMemory = {
    id: makeId("mem"),
    npcId,
    campaignId: campaign.id,
    eventId: input.eventId ?? makeId("event"),
    category: input.category,
    summary: input.summary,
    emotionalImpact: clamp(input.emotionalImpact ?? 0, -10, 10),
    importance: clamp(input.importance ?? 2, 1, 10),
    createdAt: new Date().toISOString(),
  };
  npc.memories.push(memory);
  if (npc.memories.length > 40) {
    npc.memories = [...npc.memories]
      .sort((a, b) => b.importance * 10 + b.emotionalImpact - (a.importance * 10 + a.emotionalImpact))
      .slice(0, 30)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }
  return memory;
}

export function retrieveMemories(npc: NPC, terms: string[] = [], limit = 6): NPCMemory[] {
  const normalized = terms.map((term) => term.toLowerCase()).filter(Boolean);
  const now = Date.now();
  const scored = npc.memories.map((memory) => {
    const haystack = memory.summary.toLowerCase();
    const keywordScore = normalized.reduce(
      (sum, term) => sum + (haystack.includes(term) ? 3 : 0),
      0
    );
    const ageDays = Math.max(0, (now - new Date(memory.createdAt).getTime()) / 86_400_000);
    const recency = Math.max(0, 3 - ageDays / 30);
    return {
      memory,
      score: memory.importance * 1.5 + Math.abs(memory.emotionalImpact) + keywordScore + recency,
    };
  });
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.memory);
}

export function meetNpc(campaign: Campaign, npcId: string): NPC | undefined {
  const npc = campaign.npcs.find((item) => item.id === npcId);
  if (!npc) return undefined;
  const firstMeeting = !npc.met;
  npc.met = true;
  if (firstMeeting) {
    recordMemory(campaign, npc.id, {
      category: "meeting",
      summary: `${campaign.player.name} met ${npc.name} at ${locationName(campaign, npc.locationId)}.`,
      importance: 3,
      emotionalImpact: 1,
    });
    addCodexEntry(campaign, {
      category: npc.companion ? "companions" : "characters",
      title: npc.name,
      summary: `${npc.title ?? npc.role} — ${npc.description}`,
      body: [
        npc.description,
        npc.background,
        `Personality: ${npc.personalityTraits.join(", ")}.`,
        `Motivations: ${npc.motivations.join("; ")}.`,
      ].join("\n\n"),
      relatedIds: [npc.id, npc.factionId].filter((id): id is string => Boolean(id)),
    });
  }
  return npc;
}

function locationName(campaign: Campaign, locationId: string): string {
  return campaign.world.locations.find((item) => item.id === locationId)?.name ?? "the road";
}

export function npcsAtLocation(campaign: Campaign, locationId: string): NPC[] {
  return campaign.npcs.filter(
    (npc) => npc.alive && npc.activity !== "dead" && npc.activity !== "missing" && npc.locationId === locationId
  );
}

export function recruitableNpcsAtLocation(campaign: Campaign, locationId: string): NPC[] {
  return npcsAtLocation(campaign, locationId).filter(
    (npc) => npc.companion && !npc.companion.recruited
  );
}

export function activeCompanions(campaign: Campaign): NPC[] {
  return campaign.party.activeIds
    .map((id) => campaign.npcs.find((npc) => npc.id === id))
    .filter((npc): npc is NPC => npc !== undefined && npc.alive);
}

export function reserveCompanions(campaign: Campaign): NPC[] {
  return campaign.party.reserveIds
    .map((id) => campaign.npcs.find((npc) => npc.id === id))
    .filter((npc): npc is NPC => npc !== undefined && npc.alive);
}

export interface RecruitResult {
  success: boolean;
  message: string;
  npc?: NPC;
}

export function recruitCompanion(campaign: Campaign, npcId: string, options: { starting?: boolean } = {}): RecruitResult {
  const npc = campaign.npcs.find((item) => item.id === npcId);
  if (!npc) return { success: false, message: "That character cannot be found." };
  if (!npc.companion) return { success: false, message: `${npc.name} is not willing to travel with you.` };
  if (npc.companion.recruited) return { success: false, message: `${npc.name} is already in your party.` };
  if (!npc.alive) return { success: false, message: `${npc.name} is dead.` };

  npc.companion.recruited = true;
  npc.companion.joinedAtTurn = campaign.rngCounter;
  npc.companion.loyalty = options.starting
    ? npc.companion.loyalty
    : clamp(npc.companion.loyalty + 10, 0, 100);
  npc.met = true;
  npc.relationship.trust = clamp(npc.relationship.trust + 5, -100, 100);
  updateDisposition(npc);

  const canJoinActive = campaign.party.activeIds.length < campaign.party.maxActive;
  npc.companion.active = canJoinActive;
  if (canJoinActive) {
    if (!campaign.party.activeIds.includes(npc.id)) campaign.party.activeIds.push(npc.id);
  } else if (!campaign.party.reserveIds.includes(npc.id)) {
    campaign.party.reserveIds.push(npc.id);
  }

  recordMemory(campaign, npc.id, {
    category: "recruitment",
    summary: `${campaign.player.name} invited ${npc.name} to join the party.`,
    importance: 5,
    emotionalImpact: 4,
  });
  addChronicle(campaign, {
    category: "character",
    title: `${npc.name} joined the party`,
    description: `${npc.name}, ${npc.title ?? npc.role}, now travels with ${campaign.player.name}.`,
    importance: 4,
    relatedEntityIds: [npc.id],
    participants: [campaign.player.name, npc.name],
  });
  addCodexEntry(campaign, {
    category: "companions",
    title: npc.name,
    summary: npc.description,
    body: `Role: ${npc.companion.combatRole}. Personality: ${npc.personalityTraits.join(", ")}.`,
    relatedIds: [npc.id],
  });
  const quest = createCompanionQuest(campaign, npc.id);
  if (quest) npc.companion.personalQuestId = quest.id;
  return {
    success: true,
    message: `${npc.name} joined your party${canJoinActive ? "" : " and waits in reserve"}.`,
    npc,
  };
}

export interface PartyChangeResult {
  success: boolean;
  message: string;
}

export function setCompanionActive(campaign: Campaign, npcId: string, active: boolean): PartyChangeResult {
  const npc = campaign.npcs.find((item) => item.id === npcId);
  if (!npc?.companion?.recruited) return { success: false, message: "That companion has not been recruited." };
  if (!npc.alive) return { success: false, message: `${npc.name} is not able to travel.` };

  if (active) {
    if (campaign.party.activeIds.includes(npc.id)) return { success: true, message: `${npc.name} is already active.` };
    if (campaign.party.activeIds.length >= campaign.party.maxActive) {
      return { success: false, message: "Your active party is full. Move someone to reserve first." };
    }
    campaign.party.reserveIds = campaign.party.reserveIds.filter((id) => id !== npc.id);
    campaign.party.activeIds.push(npc.id);
    npc.companion.active = true;
  } else {
    campaign.party.activeIds = campaign.party.activeIds.filter((id) => id !== npc.id);
    if (!campaign.party.reserveIds.includes(npc.id)) campaign.party.reserveIds.push(npc.id);
    npc.companion.active = false;
  }
  return { success: true, message: `${npc.name} ${active ? "joined" : "left"} the active party.` };
}

export function checkCompanionDepartures(campaign: Campaign): string[] {
  const departed: string[] = [];
  for (const npc of campaign.npcs) {
    if (!npc.companion?.recruited || !npc.alive) continue;
    const threshold = npc.companion.leaveThreshold;
    if (npc.companion.loyalty < threshold || npc.relationship.trust < -60) {
      npc.companion.recruited = false;
      npc.companion.active = false;
      campaign.party.activeIds = campaign.party.activeIds.filter((id) => id !== npc.id);
      campaign.party.reserveIds = campaign.party.reserveIds.filter((id) => id !== npc.id);
      npc.activity = "traveling";
      recordMemory(campaign, npc.id, {
        category: "departure",
        summary: `${npc.name} left the party after their trust ran out.`,
        importance: 8,
        emotionalImpact: -7,
      });
      addChronicle(campaign, {
        category: "character",
        title: `${npc.name} left the party`,
        description: `${npc.name} could no longer travel with ${campaign.player.name}.`,
        importance: 5,
        relatedEntityIds: [npc.id],
        participants: [campaign.player.name, npc.name],
      });
      departed.push(npc.id);
    }
  }
  return departed;
}

export function scheduleForRole(role: string, locationId: string): ScheduleEntry[] {
  const base = [
    { activity: "working" as NpcActivity, startHour: 8, endHour: 12, locationId },
    { activity: "socializing" as NpcActivity, startHour: 12, endHour: 14, locationId },
    { activity: "working" as NpcActivity, startHour: 14, endHour: 18, locationId },
    { activity: "socializing" as NpcActivity, startHour: 18, endHour: 21, locationId },
    { activity: "resting" as NpcActivity, startHour: 21, endHour: 8, locationId },
  ];
  if (["guard", "warden", "captain", "knight"].includes(role)) {
    return [
      { activity: "guarding", startHour: 6, endHour: 14, locationId },
      { activity: "resting", startHour: 14, endHour: 18, locationId },
      { activity: "guarding", startHour: 18, endHour: 23, locationId },
      { activity: "resting", startHour: 23, endHour: 6, locationId },
    ];
  }
  if (["merchant", "innkeeper", "smith"].includes(role)) {
    return base.map((entry) => ({ ...entry, activity: "working" as NpcActivity }));
  }
  return base;
}

export function currentScheduleActivity(npc: NPC, hour: number): NpcActivity {
  if (!npc.alive) return "dead";
  if (npc.activity === "missing") return "missing";
  for (const entry of npc.schedule) {
    const wraps = entry.startHour > entry.endHour;
    const inside = wraps
      ? hour >= entry.startHour || hour < entry.endHour
      : hour >= entry.startHour && hour < entry.endHour;
    if (inside) return entry.activity;
  }
  return "resting";
}

export function updateNpcSchedules(campaign: Campaign): void {
  for (const npc of campaign.npcs) {
    if (!npc.alive) {
      npc.activity = "dead";
      continue;
    }
    if (npc.companion?.recruited && npc.companion.active) {
      npc.activity = campaign.combat ? "fighting" : "traveling";
      npc.locationId = campaign.world.currentLocationId;
      continue;
    }
    if (npc.activity === "missing") continue;
    npc.activity = currentScheduleActivity(npc, campaign.world.hour);
  }
}

export function companionRoleLabel(role: CompanionRole): string {
  switch (role) {
    case "tank": return "Tank";
    case "striker": return "Striker";
    case "support": return "Support";
    case "scout": return "Scout";
    case "mage": return "Mage";
    default: return role;
  }
}

export function relationshipTone(npc: NPC): "hostile" | "wary" | "neutral" | "friendly" | "loyal" {
  const score = npc.disposition;
  if (score <= -40) return "hostile";
  if (score <= -10) return "wary";
  if (score < 20) return "neutral";
  if (score < 55) return "friendly";
  return "loyal";
}

export function makeMemorySummary(campaign: Campaign, npcName: string, summary: string): string {
  return `${npcName}: ${summary} (day ${campaign.world.day})`;
}