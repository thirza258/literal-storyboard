import type { BiomeId, FactionType, ThemeId } from "../domain/types";

export interface ThemeDefinition {
  id: ThemeId;
  label: string;
  tagline: string;
  description: string;
  artStyle: string;
  palette: string[];
  biomes: BiomeId[];
  regionWords: string[];
  settlementWords: string[];
  wildWords: string[];
  factionTypes: FactionType[];
  factionWords: string[];
  weather: string[];
  /** Flavour injected into prompts and deterministic prose. */
  mood: string;
}

export const THEMES: Record<ThemeId, ThemeDefinition> = {
  "high-fantasy": {
    id: "high-fantasy",
    label: "High Fantasy",
    tagline: "Kingdoms, prophecy, and old magic",
    description:
      "Banner-bright kingdoms, ancient forests, and a prophecy that will not stay buried.",
    artStyle:
      "painterly high-fantasy concept art, golden hour light, sweeping landscapes",
    palette: ["#f5c96b", "#5d8f6d", "#314b6e", "#e6d7b4"],
    biomes: [
      "ancient-forest",
      "enchanted-forest",
      "grasslands",
      "farmland",
      "riverlands",
      "snow-peaks",
      "lake",
      "rocky-highlands",
      "meadows",
    ],
    regionWords: ["Verdant", "Silver", "Crown", "Sunlit", "Old", "Brightwater"],
    settlementWords: ["Haven", "Keep", "Hollow", "Reach", "Bridge", "Vale", "Watch"],
    wildWords: ["Wood", "Glade", "Falls", "Spire", "Downs", "Ford"],
    factionTypes: [
      "kingdom",
      "royal-family",
      "military-order",
      "adventurer-guild",
      "merchant-guild",
    ],
    factionWords: ["Order", "Crown", "Company", "Guard", "Covenant"],
    weather: ["clear skies", "soft rain", "rolling mist", "a warm wind"],
    mood: "hopeful, luminous, threaded with ancient danger",
  },
  "dark-fantasy": {
    id: "dark-fantasy",
    label: "Dark Fantasy",
    tagline: "Every crown casts a shadow",
    description:
      "Wounded lands, hungry gods, and mercy that costs more than steel.",
    artStyle:
      "grimdark fantasy concept art, chiaroscuro, desaturated palette, ominous atmosphere",
    palette: ["#7f1d1d", "#3f3f46", "#a8a29e", "#1c1917"],
    biomes: [
      "dark-woods",
      "corrupted-land",
      "swamp",
      "wasteland",
      "rocky-highlands",
      "snow-peaks",
      "volcanic-mountains",
      "ancient-forest",
    ],
    regionWords: ["Ashen", "Bleak", "Mire", "Carrion", "Last", "Sunken"],
    settlementWords: ["Hold", "Barrow", "Mire", "Gallows", "Rook", "Cairn"],
    wildWords: ["Bog", "Scar", "Pit", "Fen", "Waste", "Crawl"],
    factionTypes: [
      "religious-order",
      "military-order",
      "secret-society",
      "criminal-organization",
      "rebel-movement",
    ],
    factionWords: ["Covenant", "Inquisition", "Veil", "Chain", "Pale"],
    weather: ["cold fog", "ash drizzle", "a bruise-coloured sky", "sour rain"],
    mood: "ominous, intimate, morally costly",
  },
  "medieval-kingdom": {
    id: "medieval-kingdom",
    label: "Medieval Kingdom",
    tagline: "Court intrigue and hard-won peace",
    description:
      "Oaths, harvests, rival houses, and a throne whose heir is disputed.",
    artStyle:
      "historical medieval illustration, illuminated manuscript detail, earthy realism",
    palette: ["#c2a878", "#5b4636", "#7b8b6f", "#d9cbb2"],
    biomes: [
      "farmland",
      "grasslands",
      "riverlands",
      "ancient-forest",
      "meadows",
      "rocky-highlands",
      "coast",
    ],
    regionWords: ["North", "South", "Middle", "Green", "Grey", "King's"],
    settlementWords: ["Bury", "ford", "wick", "ton", "chester", "hollow"],
    wildWords: ["Field", "Moor", "Wood", "Cross", "Mill", "March"],
    factionTypes: [
      "royal-family",
      "kingdom",
      "merchant-guild",
      "religious-order",
      "military-order",
    ],
    factionWords: ["House", "Guild", "See", "March", "Council"],
    weather: ["grey drizzle", "harvest sun", "river fog", "a cold snap"],
    mood: "grounded, political, human",
  },
  mythological: {
    id: "mythological",
    label: "Mythological Fantasy",
    tagline: "Gods still answer — and they remember",
    description:
      "City-states under divine patronage, oracle smoke, and heroes who bargain with fate.",
    artStyle:
      "mythic classical fantasy art, marble and bronze, dramatic divine light",
    palette: ["#e0b973", "#8f2d2d", "#2c5f68", "#f1e4c9"],
    biomes: [
      "coast",
      "rocky-highlands",
      "grasslands",
      "lake",
      "volcanic-mountains",
      "floating-islands",
      "sand-dunes",
      "meadows",
    ],
    regionWords: ["Aegean", "Olympian", "Titan", "Oracle's", "Sun", "Bronze"],
    settlementWords: ["Polis", "Sanctum", "Oracle", "Portico", "Citadel", "Nemea"],
    wildWords: ["Mount", "Straits", "Grove", "Abyss", "Fields", "Isle"],
    factionTypes: [
      "religious-order",
      "kingdom",
      "secret-society",
      "military-order",
      "merchant-guild",
    ],
    factionWords: ["Temple", "League", "Mysteries", "Host", "Oracle"],
    weather: ["white heat", "salt wind", "thunder without rain", "oracle mist"],
    mood: "elevated, fated, incandescent",
  },
  "magical-academy": {
    id: "magical-academy",
    label: "Magical Academy",
    tagline: "Knowledge has a price and a keeper",
    description:
      "Floating libraries, rival colleges, and a curriculum that is not entirely legal.",
    artStyle:
      "arcane academy illustration, floating books and candlelight, stained-glass detail",
    palette: ["#7c3aed", "#312e81", "#eab308", "#c7d2fe"],
    biomes: [
      "enchanted-forest",
      "lake",
      "floating-islands",
      "meadows",
      "ancient-forest",
      "magical-wasteland",
      "rocky-highlands",
    ],
    regionWords: ["Arcane", "Lumen", "Elder", "Starlit", "Ninefold", "Veiled"],
    settlementWords: ["Academy", "College", " Athenaeum", "Spire", "Hall", "Archive"],
    wildWords: ["Grounds", "Leyline", "Orchard", "Ossuary", "Mirror", "Vault"],
    factionTypes: [
      "magical-institution",
      "secret-society",
      "adventurer-guild",
      "royal-family",
      "merchant-guild",
    ],
    factionWords: ["College", "Circle", "Fellowship", "Chapter", "Cabinet"],
    weather: ["shimmering haze", "raining light", "a still, expectant air", "cold starlight"],
    mood: "curious, competitive, quietly uncanny",
  },
  "post-apocalyptic": {
    id: "post-apocalyptic",
    label: "Post-Apocalyptic Fantasy",
    tagline: "After the fall, the wild came back changed",
    description:
      "Ruined cities, scavenger caravans, and magic blooming from the wreckage.",
    artStyle:
      "post-apocalyptic fantasy concept art, overgrown ruins, amber dust, reclaimed technology",
    palette: ["#b45309", "#4b5563", "#84cc16", "#1f2937"],
    biomes: [
      "wasteland",
      "corrupted-land",
      "rocky-desert",
      "dark-woods",
      "swamp",
      "magical-wasteland",
      "sand-dunes",
      "rocky-highlands",
    ],
    regionWords: ["Ash", "Rust", "Greenfall", "Last", "Broken", "Ember"],
    settlementWords: ["Camp", "Scrap", "Haven", "Rig", "Stockade", "Commons"],
    wildWords: ["Dust", "Crater", "Ruin", "Overgrowth", "Spill", "Grave"],
    factionTypes: [
      "rebel-movement",
      "criminal-organization",
      "merchant-guild",
      "military-order",
      "secret-society",
    ],
    factionWords: ["Collective", "Caravan", "Wardens", "Coalition", "Scrappers"],
    weather: ["ash wind", "brown rain", "a copper sun", "static in the air"],
    mood: "hardscrabble, communal, haunted by before",
  },
  steampunk: {
    id: "steampunk",
    label: "Steampunk Fantasy",
    tagline: "Brass, steam, and forbidden thaumaturgy",
    description:
      "Industrial guilds, airship docks, and aether engines that should not work.",
    artStyle:
      "steampunk fantasy illustration, brass and copper, volumetric steam, Victorian silhouettes",
    palette: ["#b7791f", "#78350f", "#0f766e", "#d6d3d1"],
    biomes: [
      "rocky-highlands",
      "coast",
      "riverlands",
      "wasteland",
      "volcanic-mountains",
      "grasslands",
      "lake",
    ],
    regionWords: ["Copper", "Aether", "Iron", "Soot", "Brass", "Cog"],
    settlementWords: ["Docks", "Works", "Foundry", "Commons", "Terminal", "Yard"],
    wildWords: ["Mines", "Vents", "Tracks", "Basin", "Falls", "Ridge"],
    factionTypes: [
      "merchant-guild",
      "magical-institution",
      "military-order",
      "criminal-organization",
      "rebel-movement",
    ],
    factionWords: ["Combine", "Syndicate", "Bureau", "Engineers", "Concern"],
    weather: ["coal-smoke haze", "steam fog", "needling rain", "acrid clear skies"],
    mood: "inventive, stratified, dangerous",
  },
  mystery: {
    id: "mystery",
    label: "Mystery & Adventure",
    tagline: "Every answer opens a darker door",
    description:
      "Fog-bound towns, secret societies, and clues hidden in plain sight.",
    artStyle:
      "atmospheric mystery illustration, fog, lantern light, strong silhouettes",
    palette: ["#334155", "#0f172a", "#94a3b8", "#f59e0b"],
    biomes: [
      "coast",
      "dark-woods",
      "lake",
      "swamp",
      "rocky-highlands",
      "meadows",
      "ancient-forest",
    ],
    regionWords: ["Grey", "Hollow", "Night", "Salt", "Quiet", "Cinder"],
    settlementWords: ["Inn", "Crossing", "Wharf", "Parish", "Watch", "Court"],
    wildWords: ["Cliffs", "Fen", "Copse", "Cove", "Road", "Manor"],
    factionTypes: [
      "secret-society",
      "merchant-guild",
      "religious-order",
      "criminal-organization",
      "military-order",
    ],
    factionWords: ["Society", "Bureau", "Chapter", "Ring", "Constabulary"],
    weather: ["dense fog", "thin sleet", "a moonless calm", "salt-laden wind"],
    mood: "tense, observant, secretive",
  },
  custom: {
    id: "custom",
    label: "Custom World",
    tagline: "Your premise, your rules",
    description:
      "A world built from your own lore and restrictions, held to the same engine.",
    artStyle:
      "evocative fantasy concept art, cinematic scale, tailored to the campaign premise",
    palette: ["#d4a24c", "#39424e", "#6a8f7a", "#e7e0d3"],
    biomes: [
      "ancient-forest",
      "grasslands",
      "rocky-highlands",
      "riverlands",
      "coast",
      "lake",
      "snow-peaks",
      "meadows",
      "magical-wasteland",
    ],
    regionWords: ["First", "Far", "Hidden", "Broken", "Bright", "Elder"],
    settlementWords: ["Haven", "Reach", "Hold", "Crossing", "Spire", "Vale"],
    wildWords: ["Wilds", "March", "Threshold", "Reach", "Deep", "Expanse"],
    factionTypes: [
      "kingdom",
      "merchant-guild",
      "secret-society",
      "magical-institution",
      "rebel-movement",
    ],
    factionWords: ["Faction", "Order", "Assembly", "Compact", "Circle"],
    weather: ["strange light", "drifting mist", "a turning wind", "clear, unfamiliar sky"],
    mood: "player-authored, coherent, open to discovery",
  },
};

export const THEME_OPTIONS = Object.values(THEMES);

export const NARRATIVE_STYLES: {
  id:
    | "cinematic"
    | "literary"
    | "lighthearted"
    | "dark"
    | "character-focused"
    | "adventure"
    | "mystery";
  label: string;
  description: string;
}[] = [
  {
    id: "cinematic",
    label: "Cinematic",
    description: "Bold imagery, sharp beats, and scenes built around decisive moments.",
  },
  {
    id: "literary",
    label: "Literary",
    description: "Measured prose, interiority, and consequences that linger.",
  },
  {
    id: "lighthearted",
    label: "Lighthearted",
    description: "Warm humour, lively banter, and room to breathe.",
  },
  {
    id: "dark",
    label: "Dark & Serious",
    description: "Moral weight, real danger, and victories that leave marks.",
  },
  {
    id: "character-focused",
    label: "Character-focused",
    description: "Relationships, memory, and the people behind the politics.",
  },
  {
    id: "adventure",
    label: "Adventure-focused",
    description: "Movement, discovery, and a horizon that keeps widening.",
  },
  {
    id: "mystery",
    label: "Mystery-driven",
    description: "Clues, half-truths, and questions that demand an answer.",
  },
];

export const GAME_MODES: {
  id: "story" | "open" | "classic" | "custom";
  label: string;
  description: string;
}[] = [
  {
    id: "story",
    label: "Story Campaign",
    description:
      "A structured three-chapter adventure with a main quest, companions, factions, and multiple endings.",
  },
  {
    id: "open",
    label: "Open World Adventure",
    description:
      "A procedural world without a forced main line. Explore, build relationships, and make your own objectives.",
  },
  {
    id: "classic",
    label: "Classic Journey",
    description:
      "The original dice-driven route across the realm, rebuilt with checks, memory, and progression.",
  },
  {
    id: "custom",
    label: "Custom Adventure",
    description:
      "Define a premise, lore, and restrictions, then let the same engine build a playable campaign.",
  },
];