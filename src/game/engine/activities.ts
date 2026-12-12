import type {
  Campaign,
  LocationActivity,
  LocationType,
  Requirement,
  WorldLocation,
} from "../domain/types";
import { meetsAllRequirements } from "./requirements";
import { currentStations } from "./crafting";
import { npcsAtLocation, recruitableNpcsAtLocation } from "./companions";
import { activeQuests, availableQuests } from "./quests";

interface ActivityTemplate {
  id: string;
  label: string;
  description: string;
  kind: LocationActivity["kind"];
  icon: string;
  requires?: Requirement[];
}

const COMMON_TRAVEL: ActivityTemplate = {
  id: "travel",
  label: "Travel",
  description: "Open the world map and choose a road.",
  kind: "travel",
  icon: "🧭",
};

const REST: ActivityTemplate = {
  id: "rest",
  label: "Rest",
  description: "Recover health and let the world move on.",
  kind: "rest",
  icon: "🔥",
};

const TRADE: ActivityTemplate = {
  id: "trade",
  label: "Trade",
  description: "Buy and sell with the local merchant.",
  kind: "shop",
  icon: "⚖️",
};

const CRAFT: ActivityTemplate = {
  id: "craft",
  label: "Craft",
  description: "Use the local workstation to make something useful.",
  kind: "craft",
  icon: "⚒️",
};

const QUESTS: ActivityTemplate = {
  id: "quests",
  label: "Quest board",
  description: "Review active leads and take on new work.",
  kind: "quests",
  icon: "📜",
};

const ACTIVITIES_BY_TYPE: Record<LocationType, ActivityTemplate[]> = {
  capital: [
    {
      id: "court",
      label: "Attend court",
      description: "Petition the hall and read the room.",
      kind: "scene",
      icon: "🏛️",
    },
    {
      id: "politics",
      label: "Investigate politics",
      description: "Follow the money and the silences between allies.",
      kind: "scene",
      icon: "🕵️",
    },
    {
      id: "rumors",
      label: "Gather rumours",
      description: "A city this size always has another version of events.",
      kind: "scene",
      icon: "🗣️",
    },
    TRADE, REST, QUESTS, CRAFT,
  ],
  town: [
    {
      id: "talk",
      label: "Talk to the locals",
      description: "Trade words with someone who lives here.",
      kind: "scene",
      icon: "💬",
    },
    {
      id: "rumors",
      label: "Gather rumours",
      description: "Listen for roads, factions, and things left unsaid.",
      kind: "scene",
      icon: "🗣️",
    },
    {
      id: "inspect",
      label: "Inspect the market",
      description: "Look for unusual goods and the people selling them.",
      kind: "scene",
      icon: "🔍",
    },
    TRADE, REST, QUESTS, CRAFT,
  ],
  village: [
    {
      id: "talk",
      label: "Talk to the villagers",
      description: "The village knows more than it says.",
      kind: "scene",
      icon: "💬",
    },
    {
      id: "help",
      label: "Help the villagers",
      description: "Lend a hand and earn trust the slow way.",
      kind: "scene",
      icon: "🤝",
    },
    {
      id: "rumors",
      label: "Ask about the road",
      description: "Learn what has changed since the crown broke.",
      kind: "scene",
      icon: "🗣️",
    },
    REST, QUESTS, CRAFT,
  ],
  castle: [
    {
      id: "court",
      label: "Attend the court",
      description: "Negotiate, listen, and avoid becoming a bargaining chip.",
      kind: "scene",
      icon: "🏛️",
    },
    {
      id: "politics",
      label: "Investigate the household",
      description: "A castle is a machine made of loyalties.",
      kind: "scene",
      icon: "🕵️",
    },
    REST, QUESTS,
  ],
  fortress: [
    {
      id: "garrison",
      label: "Speak with the garrison",
      description: "Soldiers know which roads are actually safe.",
      kind: "scene",
      icon: "🛡️",
    },
    {
      id: "train",
      label: "Train",
      description: "Spend coin and time to sharpen a skill.",
      kind: "training",
      icon: "🎯",
    },
    TRADE, REST, QUESTS, CRAFT,
  ],
  tavern: [
    {
      id: "talk",
      label: "Talk to the room",
      description: "A tavern is a crossroads with beer.",
      kind: "scene",
      icon: "💬",
    },
    {
      id: "rumors",
      label: "Gather rumours",
      description: "Buy a round and see what loosens.",
      kind: "scene",
      icon: "🗣️",
    },
    TRADE, REST, QUESTS,
  ],
  market: [
    TRADE,
    {
      id: "inspect",
      label: "Inspect goods",
      description: "Look past the display and ask where it came from.",
      kind: "scene",
      icon: "🔍",
    },
    {
      id: "rumors",
      label: "Listen to the traders",
      description: "Prices tell a story before anyone does.",
      kind: "scene",
      icon: "🗣️",
    },
    REST, QUESTS, CRAFT,
  ],
  temple: [
    {
      id: "pray",
      label: "Pray",
      description: "Restore yourself and make an offering.",
      kind: "scene",
      icon: "🕯️",
    },
    {
      id: "research",
      label: "Research the archives",
      description: "Temples keep records the court forgets.",
      kind: "scene",
      icon: "📚",
    },
    TRADE, REST, QUESTS, CRAFT,
  ],
  ruins: [
    {
      id: "explore",
      label: "Explore the ruins",
      description: "Search for what the last visitors missed.",
      kind: "scene",
      icon: "🏚️",
    },
    {
      id: "treasure",
      label: "Search for treasure",
      description: "Risk the dark for something worth carrying.",
      kind: "scene",
      icon: "💎",
      requires: [{ type: "level", value: 2, description: "Requires level 2" }],
    },
    REST, QUESTS,
  ],
  dungeon: [
    {
      id: "explore",
      label: "Delve into the dark",
      description: "Push deeper and accept what finds you.",
      kind: "scene",
      icon: "🕳️",
    },
    {
      id: "treasure",
      label: "Search the depths",
      description: "There is always one more locked room.",
      kind: "scene",
      icon: "💎",
      requires: [{ type: "level", value: 3, description: "Requires level 3" }],
    },
    QUESTS,
  ],
  cave: [
    {
      id: "explore",
      label: "Explore the cave",
      description: "Follow the draft and keep your torch dry.",
      kind: "scene",
      icon: "🕳️",
    },
    {
      id: "gather",
      label: "Gather reagents",
      description: "Damp places grow useful things.",
      kind: "scene",
      icon: "🌿",
    },
    REST, QUESTS,
  ],
  "forest-camp": [
    {
      id: "talk",
      label: "Talk to the rangers",
      description: "The people who work the woods know its mood.",
      kind: "scene",
      icon: "💬",
    },
    {
      id: "gather",
      label: "Forage",
      description: "Gather herbs, wood, and patience.",
      kind: "scene",
      icon: "🌿",
    },
    {
      id: "hunt",
      label: "Hunt",
      description: "Track something that might object.",
      kind: "scene",
      icon: "🏹",
    },
    REST, QUESTS, CRAFT,
  ],
  port: [
    TRADE,
    {
      id: "sailors",
      label: "Talk to the sailors",
      description: "Ships bring cargo, news, and people avoiding both.",
      kind: "scene",
      icon: "⛵",
    },
    {
      id: "rumors",
      label: "Gather rumours",
      description: "Ask which routes have gone quiet.",
      kind: "scene",
      icon: "🗣️",
    },
    REST, QUESTS,
  ],
  academy: [
    {
      id: "research",
      label: "Research in the library",
      description: "The archive has answers and a restricted section.",
      kind: "scene",
      icon: "📚",
    },
    {
      id: "study",
      label: "Study with a tutor",
      description: "Turn coin and patience into real improvement.",
      kind: "training",
      icon: "🎓",
    },
    TRADE, REST, QUESTS, CRAFT,
  ],
  "hidden-settlement": [
    {
      id: "talk",
      label: "Talk to the residents",
      description: "People who chose to disappear have reasons.",
      kind: "scene",
      icon: "💬",
    },
    {
      id: "help",
      label: "Help the settlement",
      description: "Trust is the only currency that spends here.",
      kind: "scene",
      icon: "🤝",
    },
    REST, QUESTS,
  ],
  landmark: [
    {
      id: "investigate",
      label: "Investigate the landmark",
      description: "The old places are not empty. They are patient.",
      kind: "scene",
      icon: "🗿",
    },
    {
      id: "study",
      label: "Study the inscriptions",
      description: "Older hands wrote something here.",
      kind: "scene",
      icon: "📖",
    },
    REST, QUESTS,
  ],
};

function describeLock(requirements: Requirement[] | undefined, campaign: Campaign): string | undefined {
  if (!requirements) return undefined;
  const result = meetsAllRequirements(campaign, requirements);
  return result.met ? undefined : result.unmet.map((item) => item.reason).join(" · ");
}

export function getLocationActivities(campaign: Campaign, location: WorldLocation): LocationActivity[] {
  const base = ACTIVITIES_BY_TYPE[location.type] ?? [];
  const activities: LocationActivity[] = [];
  const npcs = npcsAtLocation(campaign, location.id);
  const recruitable = recruitableNpcsAtLocation(campaign, location.id);
  const hasShop = campaign.world.shops.some((shop) => shop.locationId === location.id);
  const hasStations = currentStations(campaign).length > 0 && campaign.world.currentLocationId === location.id;
  const questsAvailable = availableQuests(campaign).length > 0 || activeQuests(campaign).length > 0;

  for (const template of base) {
    if (template.id === "talk" && npcs.length === 0) continue;
    if (template.id === "trade" && !hasShop) continue;
    if (template.id === "craft" && !hasStations) continue;
    if (template.id === "quests" && !questsAvailable) continue;
    activities.push({
      id: template.id,
      label: template.label,
      description: template.description,
      kind: template.kind,
      icon: template.icon,
      requires: template.requires,
      lockedReason: describeLock(template.requires, campaign),
    });
  }

  if (npcs.length > 0 && !activities.some((activity) => activity.id === "talk")) {
    activities.unshift({
      id: "talk",
      label: "Talk",
      description: "Speak with someone who lives here.",
      kind: "scene",
      icon: "💬",
    });
  }
  if (recruitable.length > 0) {
    activities.unshift({
      id: "recruit",
      label: `Recruit ${recruitable[0].name}`,
      description: "They have skills the road will need.",
      kind: "scene",
      icon: "🤝",
    });
  }
  if (hasShop && !activities.some((activity) => activity.id === "trade")) {
    activities.push({
      id: "trade",
      label: "Trade",
      description: "Buy and sell with the local merchant.",
      kind: "shop",
      icon: "⚖️",
    });
  }
  activities.push({
    ...COMMON_TRAVEL,
    id: "travel",
  });
  return activities;
}

export function activityById(campaign: Campaign, location: WorldLocation, id: string): LocationActivity | undefined {
  return getLocationActivities(campaign, location).find((activity) => activity.id === id);
}

export function activityLabel(id: string): string {
  const labels: Record<string, string> = {
    court: "Attend court",
    politics: "Investigate politics",
    rumors: "Gather rumours",
    talk: "Talk",
    help: "Help",
    inspect: "Inspect",
    garrison: "Speak with the garrison",
    train: "Train",
    pray: "Pray",
    research: "Research",
    explore: "Explore",
    treasure: "Search for treasure",
    gather: "Gather",
    hunt: "Hunt",
    sailors: "Talk to sailors",
    study: "Study",
    investigate: "Investigate",
    recruit: "Recruit",
  };
  return labels[id] ?? id;
}