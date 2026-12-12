import type { Campaign, CampaignSummary } from "../domain/types";

export interface AchievementContext {
  campaign: Campaign;
  library: CampaignSummary[];
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  hidden?: boolean;
  check: (context: AchievementContext) => boolean;
}

const countedChronicle = (campaign: Campaign, category: string) =>
  campaign.chronicle.filter((entry) => entry.category === category).length;

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: "first-steps", title: "First Steps", icon: "✦",
    description: "Begin your first campaign.",
    check: ({ campaign }) => Boolean(campaign),
  },
  {
    id: "wanderer", title: "Wanderer", icon: "🧭",
    description: "Visit five different locations.",
    check: ({ campaign }) => campaign.world.locations.filter((location) => location.visited).length >= 5,
  },
  {
    id: "pathfinder", title: "Pathfinder", icon: "🗺️",
    description: "Discover ten locations.",
    check: ({ campaign }) => campaign.world.locations.filter((location) => location.discovered).length >= 10,
  },
  {
    id: "cartographer", title: "Cartographer", icon: "📜",
    description: "Discover every location in a world.",
    check: ({ campaign }) =>
      campaign.world.locations.length > 0 &&
      campaign.world.locations.every((location) => location.discovered),
  },
  {
    id: "diplomat", title: "Diplomat", icon: "🤝",
    description: "Earn the trust of three different characters.",
    check: ({ campaign }) =>
      campaign.npcs.filter((npc) => npc.met && npc.relationship.trust >= 50).length >= 3,
  },
  {
    id: "beloved", title: "Sworn Companion", icon: "🛡️",
    description: "Reach 80 loyalty with a companion.",
    check: ({ campaign }) =>
      campaign.npcs.some((npc) => npc.companion?.recruited && (npc.companion?.loyalty ?? 0) >= 80),
  },
  {
    id: "loremaster", title: "Loremaster", icon: "📚",
    description: "Unlock twenty codex entries.",
    check: ({ campaign }) => campaign.codex.filter((entry) => !entry.hidden).length >= 20,
  },
  {
    id: "chronicler", title: "Chronicler", icon: "🪶",
    description: "Record twenty-five chronicle entries.",
    check: ({ campaign }) => campaign.chronicle.length >= 25,
  },
  {
    id: "wealthy", title: "Deep Pockets", icon: "💰",
    description: "Carry 500 gold at once.",
    check: ({ campaign }) => campaign.inventory.gold >= 500,
  },
  {
    id: "veteran", title: "Veteran", icon: "⚔️",
    description: "Reach level 5.",
    check: ({ campaign }) => campaign.player.level >= 5,
  },
  {
    id: "monster-slayer", title: "Monster Slayer", icon: "🐉",
    description: "Win ten battles.",
    check: ({ campaign }) => countedChronicle(campaign, "battle") >= 10,
  },
  {
    id: "crown-bearer", title: "Crown Bearer", icon: "👑",
    description: "Reach a campaign ending.",
    check: ({ campaign }) => Boolean(campaign.ending),
  },
  {
    id: "faction-friend", title: "Voice of the Realm", icon: "🏛️",
    description: "Reach 50 reputation with a faction.",
    check: ({ campaign }) => campaign.factions.some((faction) => faction.playerReputation >= 50),
  },
  {
    id: "socialite", title: "Many Faces", icon: "🎭",
    description: "Meet fifteen different characters.",
    check: ({ campaign }) => campaign.npcs.filter((npc) => npc.met).length >= 15,
  },
  {
    id: "craftsman", title: "Maker's Mark", icon: "⚒️",
    description: "Craft a useful item.",
    check: ({ campaign }) => Boolean(campaign.flags.crafted),
  },
  {
    id: "reader", title: "Keeper of Lore", icon: "🔮",
    description: "Unlock five lore entries in the codex.",
    check: ({ campaign }) =>
      campaign.codex.filter((entry) => entry.category === "lore" && !entry.hidden).length >= 5,
  },
  {
    id: "campaigner", title: "Chronicle of Lives", icon: "🕯️",
    description: "Start three campaigns.",
    check: ({ library }) => library.length >= 3,
  },
  {
    id: "survivor", title: "Still Standing", icon: "❤️",
    description: "Recover from a defeat.",
    check: ({ campaign }) => Boolean(campaign.flags.recoveredFromDefeat),
  },
];

export function evaluateAchievements(context: AchievementContext): string[] {
  return ACHIEVEMENTS.filter((achievement) => achievement.check(context)).map((a) => a.id);
}

export function achievementById(id: string): AchievementDef | undefined {
  return ACHIEVEMENTS.find((achievement) => achievement.id === id);
}