import type {
  AttributeKey,
  Attributes,
  CampaignCreationConfig,
  CompanionData,
  Faction,
  FactionType,
  LocationType,
  NPC,
  Region,
  ScheduleEntry,
  Shop,
  WorldLocation,
  WorldState,
} from "./domain/types";
import { ANCESTRIES, COMPANION_ARCHETYPES } from "./data/characterOptions";
import { createRng, hashString, seedFromString, type Rng } from "./random";
import { THEMES } from "./data/themes";
import { ITEMS, getItem } from "./data/items";
import {
  generateFactionName,
  generateLocationName,
  generateNpcTitle,
  generatePersonName,
  generateRegionName,
  generateWorldName,
} from "./data/names";
import { scheduleForRole } from "./engine/companions";
import { slugify } from "./engine/core";

export interface WorldGeneration {
  world: WorldState;
  factions: Faction[];
  npcs: NPC[];
  startingLocationId: string;
  startingCompanionNpcId?: string;
  issues: string[];
}

const SIZE_LOCATIONS = { small: 14, medium: 22, large: 32 } as const;
const SIZE_REGIONS = { small: 3, medium: 4, large: 5 } as const;

const WILD_TYPES: LocationType[] = [
  "ruins", "dungeon", "cave", "forest-camp", "landmark",
];

const SETTLEMENT_TYPES: LocationType[] = [
  "capital", "town", "village", "port", "castle", "fortress",
  "temple", "market", "tavern", "academy", "hidden-settlement",
];

const TYPE_LABEL: Record<LocationType, string> = {
  capital: "capital city", town: "market town", village: "village",
  castle: "castle", fortress: "fortress", tavern: "tavern",
  market: "market", temple: "temple", ruins: "ruins", dungeon: "dungeon",
  cave: "cave", "forest-camp": "forest camp", port: "harbour",
  academy: "academy", "hidden-settlement": "hidden settlement",
  landmark: "ancient landmark",
};

const LOCATION_DESCRIPTION: Record<LocationType, string[]> = {
  capital: [
    "{name} rises in tiers above the {region}, its gates open to every road and closed to every easy answer. Banners of {faction} hang from the high walls.",
    "The capital of {name} was built around an older promise. {faction} rules the streets now, and the old stones remember a different banner.",
  ],
  town: [
    "{name} is a working town of {region}, loud with carts and small negotiations. Everyone here knows something about someone.",
    "A market town on the edge of {region}, {name} survives on trade and the careful silence of its elders.",
  ],
  village: [
    "{name} is small enough that a stranger is news. The fields around it are worked hard, and the road out is watched.",
    "A village of {region}, {name} has fewer roofs than it once did. What remains is stubborn and close-knit.",
  ],
  castle: [
    "{name} keep watches the approaches to {region}. Its walls are old, its garrison uneasy, and its lord has not been seen in weeks.",
    "The castle of {name} sits above the road like a held breath. {faction} holds it, though not everyone inside agrees with that.",
  ],
  fortress: [
    "{name} is a hard place built for a harder border. Soldiers drill in its yard, and the quartermaster counts everything twice.",
    "The fortress of {name} anchors {faction}'s claim to {region}. The walls are honest. The politics are not.",
  ],
  tavern: [
    "The {name} is the kind of tavern where the fire is always lit and the stories are always second-hand.",
    "Smoke, ale, and low conversation fill the {name}. Someone is always willing to trade a rumour for a drink.",
  ],
  market: [
    "The market at {name} spills across three squares. Prices rise and fall like the weather, and the guild keeps a careful ledger of both.",
    "Stalls crowd the market at {name}. If something cannot be found here, it is either illegal or already sold.",
  ],
  temple: [
    "The temple at {name} is cool, quiet, and older than the town around it. The priests listen more than they preach.",
    "Incense and rain-scented stone fill {name}'s temple. Pilgrims leave offerings; the priests leave questions unanswered.",
  ],
  ruins: [
    "Broken walls stand at {name}, half-swallowed by {region}. The ground is disturbed in ways the wind cannot explain.",
    "The ruins of {name} are older than the current maps. Something here still feels attentive.",
  ],
  dungeon: [
    "Below {name}, stairs descend into dark that does not echo properly. The air smells of iron and old rituals.",
    "The dungeon at {name} was sealed once. The seal is no longer intact.",
  ],
  cave: [
    "The cave at {name} breathes cold air and faint mineral light. Every sound returns differently.",
    "A narrow cave mouth opens into {name}, its walls slick with moisture and marked by old hands.",
  ],
  "forest-camp": [
    "The camp at {name} is built between roots of ancient trees. Rangers come and go without announcing themselves.",
    "A fire burns low at {name}'s forest camp. The woods around it are quiet in a way that feels deliberate.",
  ],
  port: [
    "Salt, tar, and foreign voices fill the port of {name}. Ships arrive with cargo and leave with rumours.",
    "The harbour at {name} is the closest thing {region} has to a doorway out. It is watched for that reason.",
  ],
  academy: [
    "The academy at {name} is a pale-stone complex full of locked doors and expensive questions. Students move in quiet clusters.",
    "Libraries, laboratories, and a great hall make up the academy of {name}. Knowledge here is a currency with unusually sharp edges.",
  ],
  "hidden-settlement": [
    "The settlement at {name} does not appear on most maps. That is the point. Its people have reason to be careful.",
    "A settlement tucked out of sight in {region}, {name} is inhabited by people who did not fit anywhere else.",
  ],
  landmark: [
    "The {name} landmark rises from {region} with no obvious builder and no agreed history. It is still standing for a reason.",
    "The {name} is a place the old stories cannot agree on. Locals leave it alone; travellers tend to go looking.",
  ],
};

const FACTIONS_BY_THEME = THEMES;

const ROLE_SKILLS: Record<string, string[]> = {
  innkeeper: ["insight", "persuasion", "cooking"],
  merchant: ["persuasion", "insight", "navigation"],
  warden: ["perception", "investigation", "intimidation"],
  guard: ["swordsmanship", "perception", "athletics"],
  elder: ["history", "insight", "leadership"],
  scholar: ["history", "investigation", "arcana"],
  professor: ["arcana", "history", "spellcasting"],
  archivist: ["investigation", "history", "arcana"],
  priest: ["insight", "firstAid", "history"],
  healer: ["firstAid", "herbalism", "insight"],
  smith: ["blacksmithing", "athletics", "tactics"],
  ranger: ["tracking", "survival", "archery"],
  hunter: ["tracking", "archery", "survival"],
  captain: ["tactics", "swordsmanship", "leadership"],
  knight: ["swordsmanship", "leadership", "athletics"],
  steward: ["persuasion", "investigation", "leadership"],
  courtier: ["deception", "persuasion", "insight"],
  spymaster: ["investigation", "deception", "stealth"],
  quartermaster: ["persuasion", "investigation", "blacksmithing"],
  harbourmaster: ["navigation", "insight", "persuasion"],
  sailor: ["navigation", "athletics", "survival"],
  oracleseer: ["insight", "arcana", "history"],
  "faction-leader": ["leadership", "persuasion", "insight"],
  hermit: ["survival", "arcana", "insight"],
  wanderer: ["survival", "perception", "navigation"],
  farmer: ["survival", "animalHandling", "cooking"],
  bard: ["performance", "persuasion", "insight"],
  trader: ["persuasion", "deception", "insight"],
  fence: ["deception", "stealth", "insight"],
  prisoner: ["survival", "insight", "deception"],
  pilgrim: ["history", "insight", "firstAid"],
  student: ["arcana", "investigation", "spellcasting"],
};

const ROLE_ABILITIES: Record<string, string[]> = {
  guard: ["power-strike"],
  warden: ["distract"],
  smith: ["power-strike"],
  ranger: ["hunters-mark"],
  hunter: ["volley"],
  captain: ["rally", "power-strike"],
  knight: ["power-strike", "shield-wall"],
  priest: ["healing-word", "blessing"],
  healer: ["healing-word"],
  professor: ["arcane-burst", "frost-hex"],
  archivist: ["frost-hex"],
  oracle: ["blessing"],
  "faction-leader": ["rally"],
  hermit: ["frost-hex"],
  student: ["arcane-burst"],
};

const ROLE_TITLES: Record<string, string[]> = {
  innkeeper: ["Keeper of the Common Room", "Innkeeper"],
  merchant: ["Licensed Merchant", "Guild Trader"],
  warden: ["Road Warden", "Warden of the Gate"],
  guard: ["Watchman", "Gate Guard"],
  elder: ["Village Elder", "Speaker of the Commons"],
  scholar: ["Wandering Scholar", "Keeper of Notes"],
  professor: ["Professor of Antiquities", "Senior Lecturer"],
  archivist: ["Archivist", "Keeper of the Restricted Stacks"],
  priest: ["Priest of the Still Flame", "Temple Keeper"],
  healer: ["Healer", "Herbalist"],
  smith: ["Smith", "Master of the Forge"],
  ranger: ["Ranger", "Warden of the Wood"],
  hunter: ["Hunter", "Trapper"],
  captain: ["Captain of the Watch", "Garrison Captain"],
  knight: ["Knight", "Sworn Blade"],
  steward: ["Steward", "Master of Accounts"],
  courtier: ["Courtier", "Voice of the Hall"],
  spymaster: ["Master of Whispers", "Quiet Secretary"],
  quartermaster: ["Quartermaster", "Keeper of Stores"],
  harbourmaster: ["Harbourmaster", "Master of the Quay"],
  sailor: ["Sailor", "First Mate"],
  oracle: ["Oracle", "Voice of the Waters"],
  "faction-leader": ["Leader", "First Voice"],
  hermit: ["Hermit", "Warden of the Cave"],
  wanderer: ["Wanderer", "Road-Wise Traveller"],
  farmer: ["Farmer", "Field-Keeper"],
  bard: ["Bard", "Storykeeper"],
  trader: ["Trader", "Caravan Factor"],
  fence: ["Dealer in Curiosities", "Private Buyer"],
  prisoner: ["Prisoner", "The One Who Survived"],
  pilgrim: ["Pilgrim", "Seeker"],
  student: ["Student", "Apprentice of the Ninth Circle"],
};

const ROLE_BY_LOCATION: Record<LocationType, string[]> = {
  capital: ["courtier", "steward", "merchant", "guard"],
  town: ["innkeeper", "merchant", "warden", "elder"],
  village: ["elder", "healer", "farmer", "hunter"],
  castle: ["steward", "knight", "spymaster", "courtier"],
  fortress: ["captain", "quartermaster", "guard", "smith"],
  tavern: ["innkeeper", "bard", "wanderer"],
  market: ["merchant", "trader", "fence"],
  temple: ["priest", "healer", "oracle"],
  ruins: ["scholar"],
  dungeon: ["prisoner"],
  cave: ["hermit"],
  "forest-camp": ["ranger", "hunter", "wanderer"],
  port: ["harbourmaster", "sailor", "merchant", "trader"],
  academy: ["professor", "archivist", "student"],
  "hidden-settlement": ["elder", "healer", "fugitive"],
  landmark: ["pilgrim", "scholar"],
};

const PERSONALITY = [
  "Honest", "Manipulative", "Compassionate", "Suspicious", "Ambitious",
  "Cowardly", "Loyal", "Arrogant", "Curious", "Greedy", "Stoic",
  "Humorous", "Idealistic", "Pragmatic", "Reckless", "Cautious",
];

const MOTIVATIONS = [
  "Keep their family fed", "Find out who has been buying the old maps",
  "Protect a secret that is not theirs to tell", "Leave this place before winter",
  "Earn a name that outlasts them", "Pay a debt that has followed them here",
  "See the crown restored — or replaced", "Keep the road safe enough to use",
  "Get their hands on the shard before the court does", "Understand what is moving under the hills",
];

const FEARS = [
  "Being found by someone from their past", "The forest going quiet again",
  "A war they cannot avoid fighting", "Losing the last person who trusts them",
  "That the old stories are accurate", "The thing in the dark beneath the town",
  "Being ordinary", "Watching another home burn",
];

const BELIEFS = [
  "A promise is worth more than a coin", "The realm is only as strong as its smallest village",
  "Power should be earned, not inherited", "The dead should be allowed to stay dead",
  "The old order was cruel, but at least it was stable", "No one should be asked to fight alone",
  "There is no clean answer, only a less expensive one", "The gods are not listening; people are",
];

const SECRETS = [
  "Has been selling information to a rival faction.",
  "Is sheltering someone the authorities are looking for.",
  "Found a crown shard and hid it instead of reporting it.",
  "Is not the person named in the town records.",
  "Has seen the thing under the old ruin and refuses to describe it.",
  "Owes a dangerous debt to a faction they publicly oppose.",
  "Has been quietly forging travel papers for refugees.",
  "Knows which noble ordered the bridge burned.",
];

const FACTION_GOALS: Record<FactionType, string[]> = {
  "royal-family": ["Secure the succession", "Recover the crown's authority", "Silence the council's questions"],
  kingdom: ["Hold the borders", "Restore the crown", "Unite the regions under one law"],
  "merchant-guild": ["Control the trade roads", "Keep prices stable", "Open the old river route"],
  "religious-order": ["Protect the old covenant", "Recover the sacred relic", "End the practice of shard-divination"],
  "military-order": ["Keep the peace by force", "Find the warlord before winter", "Purge the roads of bandits"],
  "adventurer-guild": ["Map the dangerous places", "Find a reliable source of shards", "Keep the guild licence"],
  "criminal-organization": ["Control the black market", "Acquire a crown shard quietly", "Remove the warden who interferes"],
  "magical-institution": ["Study the crown's construction", "Contain the thing beneath the academy", "Prevent a rival from publishing first"],
  "rebel-movement": ["Break the old houses", "Give the villages a voice", "Seize the shards before the court does"],
  "secret-society": ["Keep the true history hidden", "Decide who is allowed to know", "Prevent the crown from being reassembled"],
};

const LOCATION_TYPES_SMALL: LocationType[] = [
  "capital", "town", "village", "village", "castle", "temple",
  "market", "tavern", "ruins", "dungeon", "cave", "forest-camp",
  "landmark", "port",
];

const EXTRA_TYPES: LocationType[] = [
  "village", "village", "town", "ruins", "cave", "forest-camp",
  "hidden-settlement", "fortress", "temple", "landmark", "dungeon",
  "tavern", "academy", "market",
];

function shuffleWithRng<T>(items: readonly T[], rng: Rng): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function chooseLocationTypes(size: keyof typeof SIZE_LOCATIONS): LocationType[] {
  if (size === "small") return [...LOCATION_TYPES_SMALL];
  const target = SIZE_LOCATIONS[size];
  const types: LocationType[] = [
    "capital", "town", "town", "village", "village", "village",
    "castle", "fortress", "temple", "academy", "tavern", "market",
    "port", "ruins", "ruins", "dungeon", "cave", "forest-camp",
    "landmark", "hidden-settlement",
  ];
  let index = 0;
  while (types.length < target) {
    types.push(EXTRA_TYPES[index % EXTRA_TYPES.length]);
    index += 1;
  }
  return types.slice(0, target);
}

function assignAttributes(role: string, rng: Rng): Attributes {
  const base = 10;
  const attributes: Attributes = {
    strength: base, dexterity: base, intelligence: base, wisdom: base,
    charisma: base, constitution: base, arcana: base,
  };
  const boosts: Record<string, AttributeKey[]> = {
    guard: ["strength", "constitution"],
    warden: ["wisdom", "strength"],
    smith: ["strength", "constitution"],
    ranger: ["dexterity", "wisdom"],
    hunter: ["dexterity", "wisdom"],
    captain: ["strength", "charisma", "constitution"],
    knight: ["strength", "charisma"],
    priest: ["wisdom", "charisma"],
    healer: ["wisdom", "intelligence"],
    professor: ["intelligence", "arcana"],
    archivist: ["intelligence", "wisdom"],
    oracle: ["wisdom", "arcana"],
    "faction-leader": ["charisma", "intelligence", "wisdom"],
    courtier: ["charisma", "intelligence"],
    spymaster: ["intelligence", "dexterity"],
    merchant: ["charisma", "intelligence"],
    trader: ["charisma", "wisdom"],
    innkeeper: ["charisma", "constitution"],
    elder: ["wisdom", "charisma"],
    scholar: ["intelligence", "arcana"],
    hermit: ["wisdom", "arcana"],
    student: ["intelligence", "arcana"],
    prisoner: ["constitution", "wisdom"],
    farmer: ["strength", "constitution"],
    sailor: ["dexterity", "constitution"],
    harbourmaster: ["intelligence", "charisma"],
    steward: ["intelligence", "charisma"],
    quartermaster: ["intelligence", "strength"],
    pilgrim: ["wisdom", "constitution"],
    fence: ["charisma", "dexterity"],
    wanderer: ["wisdom", "dexterity"],
    bard: ["charisma", "dexterity"],
  };
  const keys = boosts[role] ?? ["wisdom", "charisma"];
  for (const key of keys) attributes[key] += 2;
  for (const key of Object.keys(attributes) as AttributeKey[]) {
    attributes[key] += rng.int(0, 2);
  }
  return attributes;
}

function assignSkills(role: string, rng: Rng): Record<string, number> {
  const skills = ROLE_SKILLS[role] ?? ["insight", "persuasion"];
  const ranks: Record<string, number> = {};
  for (const skill of skills) ranks[skill] = rng.int(1, 4);
  return ranks;
}

function makeNpc(params: {
  campaignId: string;
  id: string;
  name: string;
  role: string;
  title: string;
  locationId: string;
  factionId?: string;
  level: number;
  rng: Rng;
  visual: string;
  ancestry: string;
  description: string;
  companion?: CompanionData;
  relationship?: NPC["relationship"];
  personalityTraits?: string[];
  motivations?: string[];
  fears?: string[];
  beliefs?: string[];
  knowledge?: string[];
  secrets?: string[];
  goals?: string[];
  schedule?: ScheduleEntry[];
}): NPC {
  const attributes = assignAttributes(params.role, params.rng);
  const constitution = Math.floor((attributes.constitution - 10) / 2);
  const maxHp = Math.max(12, 12 + params.level * 3 + constitution * 2);
  return {
    id: params.id,
    name: params.name,
    title: params.title,
    description: params.description,
    personalityTraits: params.personalityTraits ?? shuffleWithRng(PERSONALITY, params.rng).slice(0, 3),
    motivations: params.motivations ?? shuffleWithRng(MOTIVATIONS, params.rng).slice(0, 2),
    fears: params.fears ?? shuffleWithRng(FEARS, params.rng).slice(0, 2),
    beliefs: params.beliefs ?? shuffleWithRng(BELIEFS, params.rng).slice(0, 2),
    background: `${params.name} has lived and worked around ${params.title.toLowerCase()} long enough to know which questions are safe.`,
    factionId: params.factionId,
    locationId: params.locationId,
    disposition: 0,
    knowledge: params.knowledge ?? shuffleWithRng([
      "The roads east of here have been watched since the crown broke.",
      "A shard changed hands in the market two nights ago.",
      "The old temple keeps records the court would prefer lost.",
      "A sealed letter arrived for the warden from someone who never signs their name.",
      "There is a door beneath the ruins that does not appear on any map.",
      "The faction's last vote was not unanimous.",
    ], params.rng).slice(0, 2),
    secrets: params.secrets ?? [params.rng.pick(SECRETS)],
    currentGoals: params.goals ?? shuffleWithRng(MOTIVATIONS, params.rng).slice(0, 2),
    relationship: params.relationship ?? {
      trust: 0, affection: 0, respect: 0, loyalty: 0, fear: 0, rivalry: 0,
    },
    memories: [],
    schedule: params.schedule ?? scheduleForRole(params.role, params.locationId),
    activity: "working",
    companion: params.companion,
    visual: {
      characterId: params.id,
      visualDescription: params.visual,
      artStyle: "painterly fantasy character portrait, warm detailed lighting",
      colorPalette: ["#2f3b45", "#c9a35b", "#8b5e3c"],
      clothing: "practical travelling clothes with regional detailing",
      physicalFeatures: [params.ancestry, "weathered hands", "watchful eyes"],
      accessories: ["belt pouch", "small charm"],
      expressions: ["neutral", "wary", "warm"],
      generationMetadata: { ancestry: params.ancestry, role: params.role },
    },
    met: false,
    alive: true,
    role: params.role,
    level: params.level,
    attributes,
    skills: assignSkills(params.role, params.rng),
    abilities: ROLE_ABILITIES[params.role] ?? [],
    hp: maxHp,
    maxHp,
    revealedSecrets: [],
  };
}

function generateRegions(campaignSeed: number, theme: keyof typeof THEMES, count: number): Region[] {
  const rng = createRng(hashString(`regions:${campaignSeed}`));
  const themeDef = THEMES[theme];
  const used = new Set<string>();
  const biomes = shuffleWithRng(themeDef.biomes, rng);
  const regions: Region[] = [];
  for (let i = 0; i < count; i++) {
    const biome = biomes[i % biomes.length];
    const name = generateRegionName(rng, theme, used);
    regions.push({
      id: `region_${i + 1}`,
      name,
      biome,
      description: `${name} stretches across ${THEMES[theme].label.toLowerCase()} country. ${THEMES[theme].mood}. Its people know the land and guard its stories.`,
      locationIds: [],
      discovered: i === 0,
    });
  }
  return regions;
}

function nearestRegion(regions: Region[], x: number, y: number): Region {
  let best = regions[0];
  let bestDistance = Number.POSITIVE_INFINITY;
  regions.forEach((region, index) => {
    const angle = (index / regions.length) * Math.PI * 2;
    const cx = 50 + Math.cos(angle) * 28;
    const cy = 50 + Math.sin(angle) * 24;
    const distance = (x - cx) ** 2 + (y - cy) ** 2;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = region;
    }
  });
  return best;
}

function locationDescription(type: LocationType, name: string, region: Region, faction: Faction | undefined, theme: keyof typeof THEMES): string {
  const templates = LOCATION_DESCRIPTION[type];
  const template = templates[Math.floor(Math.abs(hashString(name)) % templates.length)];
  return template
    .split("{name}").join(name)
    .split("{region}").join(region.name)
    .split("{faction}").join(faction?.name ?? "an unclaimed banner")
    .concat(` ${THEMES[theme].weather[0].replace(/^./, (character) => character.toUpperCase())} hangs over the ${TYPE_LABEL[type]}.`);
}

function chooseStartingLocation(
  config: CampaignCreationConfig,
  locations: WorldLocation[],
  classicRoute: string[] | undefined
): WorldLocation {
  if (classicRoute && classicRoute.length > 0) {
    return locations.find((location) => location.id === classicRoute[0]) ?? locations[0];
  }
  if (config.startingLocationType) {
    const exact = locations.find((location) => location.type === config.startingLocationType);
    if (exact) return exact;
  }
  if (config.mode === "story") {
    return locations.find((location) => location.type === "capital") ?? locations[0];
  }
  return (
    locations.find((location) => location.type === "town") ??
    locations.find((location) => location.type === "village") ??
    locations[0]
  );
}

function connectLocations(locations: WorldLocation[], rng: Rng): void {
  const byId = new Map(locations.map((location) => [location.id, location]));
  const connect = (a: WorldLocation, b: WorldLocation) => {
    if (a.id === b.id) return;
    if (!a.connectedLocationIds.includes(b.id)) a.connectedLocationIds.push(b.id);
    if (!b.connectedLocationIds.includes(a.id)) b.connectedLocationIds.push(a.id);
  };

  // Nearest-neighbour roads.
  for (const location of locations) {
    const nearest = [...locations]
      .filter((candidate) => candidate.id !== location.id)
      .sort((a, b) => {
        const da = (a.coordinates.x - location.coordinates.x) ** 2 + (a.coordinates.y - location.coordinates.y) ** 2;
        const db = (b.coordinates.x - location.coordinates.x) ** 2 + (b.coordinates.y - location.coordinates.y) ** 2;
        return da - db;
      })
      .slice(0, 2);
    nearest.forEach((candidate) => connect(location, candidate));
  }

  // Guarantee a single connected travel graph.
  const start = locations[0];
  const visited = new Set<string>([start.id]);
  const queue = [start];
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const id of current.connectedLocationIds) {
      const next = byId.get(id);
      if (next && !visited.has(next.id)) {
        visited.add(next.id);
        queue.push(next);
      }
    }
  }
  for (const location of locations) {
    if (visited.has(location.id)) continue;
    const candidates = locations.filter((candidate) => candidate.id !== location.id && visited.has(candidate.id));
    const nearest = candidates.sort((a, b) => {
      const da = (a.coordinates.x - location.coordinates.x) ** 2 + (a.coordinates.y - location.coordinates.y) ** 2;
      const db = (b.coordinates.x - location.coordinates.x) ** 2 + (b.coordinates.y - location.coordinates.y) ** 2;
      return da - db;
    })[0];
    if (nearest) {
      connect(location, nearest);
      visited.add(location.id);
      queue.push(location);
    }
  }

  // A few long roads make the map interesting without turning it into a mesh.
  for (let i = 0; i < Math.max(2, Math.floor(locations.length * 0.08)); i++) {
    const a = rng.pick(locations);
    const b = rng.pick(locations);
    if (a.id !== b.id) connect(a, b);
  }
}

function makeClassicRoute(locations: WorldLocation[], rng: Rng): string[] {
  const capital = locations.find((location) => location.type === "capital") ?? locations[0];
  const route = [capital.id];
  const remaining = locations.filter((location) => location.id !== capital.id);
  const pool = shuffleWithRng(remaining, rng);
  const targetLength = Math.min(locations.length, 14);
  while (route.length < targetLength && pool.length > 0) {
    const current = locations.find((location) => location.id === route[route.length - 1])!;
    const nearest = pool
      .sort((a, b) => {
        const da = (a.coordinates.x - current.coordinates.x) ** 2 + (a.coordinates.y - current.coordinates.y) ** 2;
        const db = (b.coordinates.x - current.coordinates.x) ** 2 + (b.coordinates.y - current.coordinates.y) ** 2;
        return da - db;
      })
      .slice(0, 3);
    const next = rng.pick(nearest);
    route.push(next.id);
    pool.splice(pool.indexOf(next), 1);
  }
  return route;
}

function generateFactions(
  campaignSeed: number,
  theme: keyof typeof THEMES,
  regions: Region[],
  locations: WorldLocation[]
): Faction[] {
  const rng = createRng(hashString(`factions:${campaignSeed}`));
  const themeDef = FACTIONS_BY_THEME[theme];
  const types = shuffleWithRng(themeDef.factionTypes, rng);
  const used = new Set<string>();
  const factions: Faction[] = [];

  for (let i = 0; i < regions.length; i++) {
    const type = types[i % types.length];
    const name = generateFactionName(rng, theme, type, used);
    const region = regions[i];
    const controlled = locations.filter((location) => nearestRegion(regions, location.coordinates.x, location.coordinates.y).id === region.id);
    const territoryIds = controlled.map((location) => location.id);
    const faction: Faction = {
      id: `faction_${i + 1}`,
      name,
      type,
      ideology: rng.pick([
        "Order is the only thing that keeps the harvest predictable.",
        "A realm should answer to the people who work its fields.",
        "The old laws were written for a world that no longer exists.",
        "Knowledge is the only inheritance worth defending.",
        "Strength is honest. Everything else is negotiation.",
      ]),
      goals: FACTION_GOALS[type],
      resources: rng.int(35, 75),
      power: rng.int(30, 80),
      territoryIds,
      allies: [],
      rivals: [],
      playerReputation: 0,
      conflicts: [],
      history: [
        `${name} rose to influence in ${region.name} over the course of a generation.`,
      ],
      discovered: i === 0,
      stance: {},
    };
    factions.push(faction);
    region.factionId = faction.id;
    controlled.forEach((location) => {
      if (
        SETTLEMENT_TYPES.includes(location.type) ||
        (WILD_TYPES.includes(location.type) && rng.chance(0.5))
      ) {
        location.controllingFactionId = faction.id;
      }
    });
    region.discovered = i === 0;
  }

  // Alliances and rivalries form a readable political map.
  for (let i = 0; i < factions.length; i++) {
    const faction = factions[i];
    const next = factions[(i + 1) % factions.length];
    const rival = factions[(i + 2) % factions.length];
    if (next && next.id !== faction.id) {
      faction.allies.push(next.id);
      next.allies.push(faction.id);
      faction.stance[next.id] = "trade";
      next.stance[faction.id] = "trade";
    }
    if (rival && rival.id !== faction.id && !faction.allies.includes(rival.id)) {
      faction.rivals.push(rival.id);
      rival.rivals.push(faction.id);
      faction.stance[rival.id] = "rivalry";
      rival.stance[faction.id] = "rivalry";
      faction.conflicts.push({
        factionId: rival.id,
        intensity: rng.int(2, 6),
        reason: rng.pick([
          "A disputed toll road",
          "An old succession claim",
          "Control of a shrine",
          "A broken trade agreement",
          "A missing envoy",
        ]),
      });
    }
  }
  return factions;
}

function createLeaderNpcs(
  campaignSeed: number,
  factions: Faction[],
  locations: WorldLocation[],
  regions: Region[]
): NPC[] {
  const rng = createRng(hashString(`leaders:${campaignSeed}`));
  const used = new Set<string>();
  const npcs: NPC[] = [];
  for (const faction of factions) {
    const region = regions.find((item) => item.factionId === faction.id) ?? regions[0];
    const territory = locations.filter((location) => faction.territoryIds.includes(location.id));
    const seat =
      territory.find((location) => location.type === "capital") ??
      territory.find((location) => location.type === "castle") ??
      territory.find((location) => location.type === "town") ??
      locations[0];
    const name = generatePersonName(rng);
    if (used.has(name)) continue;
    used.add(name);
    const title = `Leader of ${faction.name}`;
    faction.leaderNpcId = `npc_leader_${faction.id}`;
    const npc = makeNpc({
      campaignId: "world",
      id: faction.leaderNpcId,
      name,
      role: "faction-leader",
      title,
      locationId: seat.id,
      factionId: faction.id,
      level: rng.int(6, 9),
      rng,
      ancestry: rng.pick(ANCESTRIES).label.toLowerCase(),
      description: `${name} has held ${faction.name} together through a season of bad news. They are careful with promises and generous with questions.`,
      visual: `${rng.pick(["silver-haired", "broad-shouldered", "sharp-eyed", "weathered"])} ${rng.pick(["human", "elven", "dwarven", "tiefling"])} leader in ${faction.name} colours, formal but practical dress`,
      personalityTraits: ["Ambitious", "Stoic", "Pragmatic"],
      motivations: faction.goals,
      knowledge: [
        `The ${faction.name} has been moving funds toward ${region.name}.`,
        "The crown's shards are not the only thing the court is hiding.",
      ],
      secrets: [rng.pick(SECRETS)],
      goals: faction.goals,
    });
    npcs.push(npc);
  }
  return npcs;
}

function createCompanionNpcs(
  campaignSeed: number,
  locations: WorldLocation[],
  startingLocation: WorldLocation,
  config: CampaignCreationConfig
): { npcs: NPC[]; startingCompanionNpcId?: string } {
  const rng = createRng(hashString(`companions:${campaignSeed}`));
  const npcs: NPC[] = [];
  const requestedCompanion = config.startingCompanionArchetypeId;
  const chosenId = COMPANION_ARCHETYPES.some((archetype) => archetype.id === requestedCompanion)
    ? requestedCompanion!
    : "roderick";
  const archetypes = [...COMPANION_ARCHETYPES].sort((a, b) => {
    if (a.id === chosenId) return -1;
    if (b.id === chosenId) return 1;
    return a.id.localeCompare(b.id);
  });
  const settlementOptions = locations.filter((location) =>
    ["town", "village", "capital", "tavern", "academy", "forest-camp", "fortress", "castle"].includes(location.type)
  );

  archetypes.forEach((archetype, index) => {
    const location =
      archetype.id === chosenId
        ? startingLocation
        : settlementOptions[index % Math.max(1, settlementOptions.length)] ?? startingLocation;
    const id = `npc_companion_${archetype.id}`;
    const ancestry = ANCESTRIES.find((item) => item.id === archetype.ancestry) ?? ANCESTRIES[0];
    const companion: CompanionData = {
      recruited: false,
      active: false,
      loyalty: rng.int(38, 55),
      role: archetype.role,
      combatRole: archetype.combatRole,
      personalObjectives: [archetype.personalObjective],
      leaveThreshold: 9,
      joinedAtTurn: 0,
      archetypeId: archetype.id,
    };
    const npc = makeNpc({
      campaignId: "world",
      id,
      name: archetype.name,
      title: archetype.title,
      role: archetype.classId,
      locationId: location.id,
      level: rng.int(3, 5),
      rng,
      ancestry: ancestry.label.toLowerCase(),
      description: archetype.description,
      visual: archetype.visual,
      companion,
      personalityTraits: archetype.personalityTraits,
      motivations: archetype.motivations,
      fears: archetype.fears,
      beliefs: archetype.beliefs,
      knowledge: [
        "The crown's fragments are being moved by someone who knows the old roads.",
        `${archetype.personalObjective}`,
      ],
      secrets: [rng.pick(SECRETS)],
      goals: archetype.motivations,
    });
    npc.attributes = archetype.attributes;
    npc.skills = archetype.skills;
    npc.abilities = archetype.abilities;
    npc.relationship = {
      trust: 0, affection: 0, respect: 0, loyalty: 0, fear: 0, rivalry: 0,
      ...archetype.startingRelationship,
    } as NPC["relationship"];
    npc.maxHp = 24 + npc.level * 4 + Math.max(0, Math.floor((npc.attributes.constitution - 10) / 2)) * 2;
    npc.hp = npc.maxHp;
    npcs.push(npc);
  });

  return {
    npcs,
    startingCompanionNpcId: `npc_companion_${chosenId}`,
  };
}

function createGenericNpcs(campaignSeed: number, locations: WorldLocation[], factions: Faction[]): NPC[] {
  const rng = createRng(hashString(`npcs:${campaignSeed}`));
  const usedNames = new Set<string>();
  const npcs: NPC[] = [];

  for (const location of locations) {
    const roles = ROLE_BY_LOCATION[location.type] ?? [];
    if (roles.length === 0) continue;
    const roleCount = ["capital", "town", "village", "market", "port"].includes(location.type) ? 2 : 1;
    for (let i = 0; i < roleCount; i++) {
      const role = rng.pick(roles);
      let name = generatePersonName(rng);
      let attempts = 0;
      while (usedNames.has(name) && attempts < 8) {
        name = generatePersonName(rng);
        attempts += 1;
      }
      usedNames.add(name);
      const title = rng.pick(ROLE_TITLES[role] ?? [generateNpcTitle(rng)]);
      const faction = factions.find((item) => item.id === location.controllingFactionId);
      const ancestry = rng.pick(ANCESTRIES);
      const npc = makeNpc({
        campaignId: "world",
        id: `npc_${slugify(name)}_${npcs.length + 1}`,
        name,
        role,
        title,
        locationId: location.id,
        factionId: faction?.id,
        level: rng.int(2, 6),
        rng,
        ancestry: ancestry.label.toLowerCase(),
        description: `${name} is the ${title.toLowerCase()} of ${location.name}. ${rng.pick([
          "They have learned to be useful without being noticed.",
          "They know more than they say, and say it carefully.",
          "They are not unkind, but they are not careless either.",
          "They have a stake in this place that they will not name.",
        ])}`,
        visual: `${ancestry.label.toLowerCase()} ${role} in ${faction?.name ? `${faction.name} colours` : "road-worn clothes"}, ${rng.pick(["watchful", "tired", "warm", "guarded", "lively"])} expression`,
      });
      npcs.push(npc);
    }
  }
  return npcs;
}

function createShops(locations: WorldLocation[], npcs: NPC[]): Shop[] {
  const shops: Shop[] = [];
  const shopTypes: LocationType[] = ["capital", "town", "village", "market", "port", "fortress", "tavern", "temple", "academy", "forest-camp"];
  for (const location of locations) {
    if (!shopTypes.includes(location.type)) continue;
    const availableItems = ITEMS.filter((item) => item.soldAt?.includes(location.type));
    if (availableItems.length === 0) continue;
    const keeper = npcs.find(
      (npc) =>
        npc.locationId === location.id &&
        ["merchant", "innkeeper", "trader", "quartermaster", "harbourmaster", "priest", "archivist"].includes(npc.role)
    );
    const stock = availableItems.slice(0, 10).map((item, index) => ({
      itemId: item.id,
      quantity: item.stackLimit > 1 ? 2 + (index % 3) : 1,
      price: Math.max(1, Math.round(item.value * (0.92 + (index % 5) * 0.04))),
    }));
    if (stock.length === 0) continue;
    shops.push({
      id: `shop_${location.id}`,
      locationId: location.id,
      name:
        location.type === "tavern" || location.type === "temple"
          ? `${keeper?.name ?? "The keeper"}'s counter`
          : `${location.name} ${location.type === "market" ? "market" : "supply"}`,
      keeperNpcId: keeper?.id,
      stock,
    });
  }
  return shops;
}

function createRumors(seed: number, locations: WorldLocation[]): WorldState["rumors"] {
  const rng = createRng(hashString(`rumors:${seed}`));
  const candidates = locations.filter((location) => WILD_TYPES.includes(location.type));
  return shuffleWithRng(candidates, rng).slice(0, 5).map((location, index) => ({
    id: `rumor_${index + 1}`,
    text: rng.pick([
      `They say the road to ${location.name} has gone quiet. Not peaceful — quiet.`,
      `A cartographer was asking after ${location.name} at the market. Paid in old coin.`,
      `There is something beneath ${location.name} the locals will not name.`,
      `The ${rng.pick(["warden", "guild", "temple", "court"])} has been moving people away from ${location.name}.`,
    ]),
    locationId: location.id,
    createdAtDay: 1,
    consumed: false,
  }));
}

function createWorldHistory(seed: number, factions: Faction[], regions: Region[]): WorldState["history"] {
  const rng = createRng(hashString(`history:${seed}`));
  const factionA = rng.pick(factions);
  const factionB = rng.pick(factions);
  const region = rng.pick(regions);
  return [
    {
      id: "history_crown",
      day: -900,
      title: "The Crown Is Forged",
      text: `The Emerald Crown was forged in ${region.name} from a stone that fell during a winter no one recorded. The first wearer was not a king. The histories disagree about what they were.`,
    },
    {
      id: "history_split",
      day: -220,
      title: "The First Division",
      text: `${factionA?.name ?? "The old houses"} and ${factionB?.name ?? "their rivals"} divided the region between them. The treaty was sealed with a marriage and a border that has been argued about ever since.`,
    },
    {
      id: "history_break",
      day: -30,
      title: "The Night the Crown Broke",
      text: `The crown was broken in the capital and the shards scattered. No two accounts agree on who struck the blow. Every faction has a version of the story in which they were trying to save it.`,
    },
  ];
}

export function validateWorld(
  world: WorldState,
  factions: Faction[],
  npcs: NPC[]
): { valid: boolean; issues: string[] } {
  const issues: string[] = [];
  const locationIds = new Set<string>();
  for (const location of world.locations) {
    if (locationIds.has(location.id)) issues.push(`Duplicate location id: ${location.id}`);
    locationIds.add(location.id);
    if (location.coordinates.x < 0 || location.coordinates.x > 100 || location.coordinates.y < 0 || location.coordinates.y > 100) {
      issues.push(`Location ${location.name} is outside the map.`);
    }
    if (!world.regions.some((region) => region.id === location.regionId)) {
      issues.push(`Location ${location.name} has no valid region.`);
    }
    if (!location.accessible) issues.push(`Location ${location.name} is inaccessible.`);
  }
  const ids = new Set(world.locations.map((location) => location.id));
  for (const location of world.locations) {
    for (const connection of location.connectedLocationIds) {
      if (!ids.has(connection)) issues.push(`Location ${location.name} has a dangling connection.`);
      const other = world.locations.find((item) => item.id === connection);
      if (other && !other.connectedLocationIds.includes(location.id)) {
        issues.push(`Connection from ${location.name} is not symmetric.`);
      }
    }
  }
  // Connectivity.
  const start = world.locations[0];
  if (start) {
    const visited = new Set<string>([start.id]);
    const queue = [start.id];
    while (queue.length > 0) {
      const currentId = queue.shift();
      if (!currentId) continue;
      const current = world.locations.find((location) => location.id === currentId);
      if (!current) continue;
      for (const id of current.connectedLocationIds) {
        if (!visited.has(id)) {
          visited.add(id);
          queue.push(id);
        }
      }
    }
    if (visited.size !== world.locations.length) issues.push("The travel graph is not connected.");
  }
  for (const faction of factions) {
    for (const locationId of faction.territoryIds) {
      if (!ids.has(locationId)) issues.push(`Faction ${faction.name} claims an unknown location.`);
    }
    if (faction.leaderNpcId && !npcs.some((npc) => npc.id === faction.leaderNpcId)) {
      issues.push(`Faction ${faction.name} has a missing leader.`);
    }
  }
  for (const npc of npcs) {
    if (!ids.has(npc.locationId)) issues.push(`NPC ${npc.name} is in an unknown location.`);
  }
  for (const shop of world.shops) {
    if (!ids.has(shop.locationId)) issues.push(`Shop ${shop.name} is in an unknown location.`);
    for (const entry of shop.stock) if (!getItem(entry.itemId)) issues.push(`Shop ${shop.name} stocks an unknown item.`);
  }
  if (world.classicRoute) {
    for (const id of world.classicRoute) if (!ids.has(id)) issues.push("Classic route references an unknown location.");
  }
  return { valid: issues.length === 0, issues };
}

export function generateWorld(config: CampaignCreationConfig): WorldGeneration {
  const seedText = config.seed?.trim() || `${config.name}:${config.worldName}`;
  const seed = seedFromString(seedText);
  const rng = createRng(seed);
  const theme = config.theme;
  const worldName = config.worldName.trim() || generateWorldName(rng, theme);
  const regionCount = SIZE_REGIONS[config.worldSize];
  const regions = generateRegions(seed, theme, regionCount);
  const locationTypes = chooseLocationTypes(config.worldSize);
  const usedNames = new Set<string>();
  const worldId = `world_${seed}`;
  const locations: WorldLocation[] = [];

  // Place the capital near the centre; everything else is placed with a
  // minimum spacing so labels stay legible on the map.
  locationTypes.forEach((type, index) => {
    let x = 0;
    let y = 0;
    let attempts = 0;
    do {
      if (type === "capital" && index === 0) {
        x = 50 + rng.int(-5, 5);
        y = 50 + rng.int(-5, 5);
      } else {
        x = 8 + rng.int(0, 84);
        y = 10 + rng.int(0, 78);
      }
      attempts += 1;
    } while (
      attempts < 60 &&
      locations.some((location) => Math.hypot(location.coordinates.x - x, location.coordinates.y - y) < 6.5)
    );
    const region = nearestRegion(regions, x, y);
    const name = generateLocationName(rng, theme, type, usedNames);
    const dangerBase: Record<string, number> = {
      capital: 0, town: 1, village: 1, castle: 2, fortress: 3,
      tavern: 0, market: 0, temple: 0, port: 2, academy: 1,
      "hidden-settlement": 2, "forest-camp": 3, ruins: 4, dungeon: 5,
      cave: 4, landmark: 4,
    };
    const danger = Math.min(10, (dangerBase[type] ?? 2) + rng.int(0, 2));
    locations.push({
      id: `loc_${index + 1}_${slugify(name)}`,
      worldId,
      name,
      description: "",
      type,
      regionId: region.id,
      coordinates: { x, y },
      biome: region.biome,
      dangerLevel: danger,
      recommendedLevel: Math.max(1, Math.min(10, Math.ceil(danger * 0.9))),
      discovered: false,
      accessible: true,
      visited: false,
      connectedLocationIds: [],
      worldFlags: {},
      prosperity: type === "capital" ? 80 : type === "town" ? 60 : 45,
      notes: "",
    });
    region.locationIds.push(locations[locations.length - 1].id);
  });

  connectLocations(locations, rng);
  const classicRoute = config.mode === "classic" ? makeClassicRoute(locations, rng) : undefined;
  const factions = generateFactions(seed, theme, regions, locations);
  const leaderNpcs = createLeaderNpcs(seed, factions, locations, regions);
  const genericNpcs = createGenericNpcs(seed, locations, factions);
  const startingLocation = chooseStartingLocation(config, locations, classicRoute);
  const { npcs: companionNpcs, startingCompanionNpcId } = createCompanionNpcs(seed, locations, startingLocation, config);
  const npcs = [...leaderNpcs, ...genericNpcs, ...companionNpcs];

  // Fill descriptions now that factions are known.
  for (const location of locations) {
    const region = regions.find((item) => item.id === location.regionId) ?? regions[0];
    const faction = factions.find((item) => item.id === location.controllingFactionId);
    location.description = locationDescription(location.type, location.name, region, faction, theme);
  }

  const shops = createShops(locations, npcs);
  const rumors = createRumors(seed, locations);
  const history = createWorldHistory(seed, factions, regions);

  // Fog of war: the arrival point and its immediate roads are known.
  startingLocation.discovered = true;
  startingLocation.visited = true;
  for (const connectedId of startingLocation.connectedLocationIds) {
    const connected = locations.find((location) => location.id === connectedId);
    if (connected) connected.discovered = true;
  }
  const capital = locations.find((location) => location.type === "capital");
  if (capital && config.mode !== "open") {
    capital.discovered = true;
    for (const connectedId of capital.connectedLocationIds.slice(0, 2)) {
      const connected = locations.find((location) => location.id === connectedId);
      if (connected) connected.discovered = true;
    }
  }

  const weather = THEMES[theme].weather;
  const world: WorldState = {
    id: worldId,
    name: worldName,
    seed,
    theme,
    size: config.worldSize,
    regions,
    locations,
    currentLocationId: startingLocation.id,
    day: 1,
    hour: 8,
    weather: rng.pick(weather),
    season: "early autumn",
    worldFlags: {},
    rumors,
    history,
    classicRoute,
    shops,
  };

  const validation = validateWorld(world, factions, npcs);
  if (!validation.valid) console.warn("World validation issues:", validation.issues);

  return {
    world,
    factions,
    npcs,
    startingLocationId: startingLocation.id,
    startingCompanionNpcId,
    issues: validation.issues,
  };
}