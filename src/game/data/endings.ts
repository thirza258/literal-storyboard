import type { Campaign, CampaignEnding, EndingDefinition } from "../domain/types";

function flag(campaign: Campaign, key: string): string {
  const value = campaign.flags[key];
  return typeof value === "string" ? value : "";
}

function livingCompanions(campaign: Campaign) {
  return campaign.npcs.filter((npc) => npc.companion?.recruited && npc.alive);
}

function averageCompanionLoyalty(campaign: Campaign): number {
  const companions = livingCompanions(campaign);
  if (companions.length === 0) return 0;
  return companions.reduce((sum, npc) => sum + (npc.companion?.loyalty ?? 0), 0) / companions.length;
}

function factionAverage(campaign: Campaign): number {
  if (campaign.factions.length === 0) return 0;
  return campaign.factions.reduce((sum, faction) => sum + faction.playerReputation, 0) / campaign.factions.length;
}

/**
 * Endings are chosen from accumulated campaign state — never from a single AI
 * judgement. The highest-priority passing condition wins.
 */
export const ENDING_DEFINITIONS: EndingDefinition[] = [
  {
    id: "classic-united",
    title: "The Realm United",
    description:
      "The old route ends where it began, but the realm that greets you is not the one that sent you out. Your allies outnumber your enemies, and the road remembers your name kindly.",
    kind: "triumph", priority: 100,
    condition: (campaign) =>
      Boolean(campaign.classic) &&
      (campaign.classic?.allies ?? 0) >= (campaign.classic?.enemies ?? 0) + (campaign.classic?.winMargin ?? 3),
  },
  {
    id: "classic-defeat",
    title: "The Realm Turns Away",
    description:
      "You travelled far, but the realm closed its gates. The people you alienated will tell this story differently. Every ending is someone's version of events.",
    kind: "defeat", priority: 99,
    condition: (campaign) =>
      Boolean(campaign.classic) &&
      (campaign.classic?.enemies ?? 0) >= (campaign.classic?.allies ?? 0) + (campaign.classic?.winMargin ?? 3),
  },
  {
    id: "crown-restored",
    title: "The Crown Restored",
    description:
      "The Emerald Crown is whole again, and you place it in hands you trust. The court will call this a golden age. You will remember the road, the arguments, and the people who chose to stand beside you when it would have been easier not to.",
    kind: "triumph", priority: 90,
    condition: (campaign) =>
      flag(campaign, "finalChoice") === "crown" &&
      averageCompanionLoyalty(campaign) >= 45 &&
      factionAverage(campaign) >= 10,
  },
  {
    id: "hollow-crown",
    title: "A Hollow Crown",
    description:
      "The crown sits on a head that can bear it, but the hall is quieter than it should be. You saved the realm and spent something that does not appear in the ballads. Whether it was worth it is a question for the winter.",
    kind: "bittersweet", priority: 88,
    condition: (campaign) => flag(campaign, "finalChoice") === "crown",
  },
  {
    id: "shadow-peace",
    title: "The Shadow's Peace",
    description:
      "You took the bargain, and the shadow kept its word. The kingdom is calm. Crops grow. No one speaks the name of the price, which is how you know everyone has guessed it.",
    kind: "bittersweet", priority: 87,
    condition: (campaign) => flag(campaign, "finalChoice") === "shadow",
  },
  {
    id: "hidden-dawn",
    title: "The Hidden Dawn",
    description:
      "You refused both throne and shadow. The crown went into the ground where no court could reach it, and a handful of people who trust each other walked away to build something smaller. It will not be sung about. It may last.",
    kind: "personal", priority: 86,
    condition: (campaign) => flag(campaign, "finalChoice") === "hidden",
  },
  {
    id: "realm-in-pieces",
    title: "A Realm in Pieces",
    description:
      "The crown broke, and so did the map. What remains is not a kingdom but a set of neighbours with hard borders and long memories. Perhaps that is more honest. Perhaps it is just a longer war.",
    kind: "bittersweet", priority: 85,
    condition: (campaign) => flag(campaign, "finalChoice") === "fracture",
  },
  {
    id: "long-road",
    title: "The Long Road",
    description:
      "You did not find the ending the realm expected. You found the people who made the journey worth the cost, and you chose them over the throne. The road is still out there. So are you.",
    kind: "personal", priority: 60,
    condition: (campaign) => averageCompanionLoyalty(campaign) >= 60,
  },
  {
    id: "wanderers-end",
    title: "The Wanderer's End",
    description:
      "The story closes without a title, a crown, or a clean answer. You are alive. The world is changed. Somewhere, another road begins.",
    kind: "mystery", priority: 10,
    condition: () => true,
  },
];

export function evaluateEnding(campaign: Campaign): EndingDefinition {
  const sorted = [...ENDING_DEFINITIONS].sort((a, b) => b.priority - a.priority);
  return sorted.find((ending) => ending.condition(campaign)) ?? ENDING_DEFINITIONS[ENDING_DEFINITIONS.length - 1];
}

export function makeCampaignEnding(campaign: Campaign): CampaignEnding {
  const definition = evaluateEnding(campaign);
  return {
    id: definition.id,
    title: definition.title,
    description: definition.description,
    kind: definition.kind,
    achievedAt: new Date().toISOString(),
  };
}