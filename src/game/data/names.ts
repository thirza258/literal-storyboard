import type { FactionType, LocationType, ThemeId } from "../domain/types";
import type { Rng } from "../random";
import { THEMES } from "./themes";

const FIRST_NAMES = [
  "Alder", "Bryn", "Cael", "Dara", "Edrin", "Fara", "Galen", "Hale",
  "Ione", "Jarek", "Kaela", "Lior", "Mael", "Nera", "Orin", "Perrin",
  "Quill", "Rhea", "Soren", "Talia", "Ulric", "Vesna", "Wren", "Yara",
  "Aster", "Bram", "Corin", "Dain", "Elowen", "Fen", "Garrick", "Hesper",
  "Isolde", "Jorin", "Kestrel", "Lucan", "Mira", "Nadia", "Osric", "Pella",
  "Riordan", "Sable", "Tavian", "Una", "Vale", "Willa", "Yorick", "Zara",
];

const SURNAMES = [
  "Ashford", "Blackbriar", "Carrow", "Dunmore", "Emberly", "Fenwick",
  "Greymark", "Holloway", "Ironwood", "Jadeford", "Kestrel", "Lowmere",
  "Mistvale", "Northwind", "Oakheart", "Pinecrest", "Quarrow", "Ravenhold",
  "Stonebrook", "Thornbury", "Underhill", "Vale", "Whitlock", "Yarrow",
  "Amberlyn", "Brighthollow", "Coldwater", "Duskbane", "Everhart", "Flint",
  "Goldvine", "Harrow", "Ivywood", "Jasper", "Kelthorn", "Larkspur",
  "Mourn", "Nightwell", "Oakhurst", "Pyre", "Quickwater", "Rosemark",
  "Sablewood", "Tidecaller", "Umber", "Vex", "Wilder", "Zephyr",
];

const WORLD_PREFIX = [
  "Aether", "Amber", "Ashen", "Bright", "Broken", "Cinder", "Crown",
  "Dawn", "Dusk", "Elder", "Ember", "Ever", "Frost", "Gilded", "Grey",
  "High", "Hollow", "Iron", "Jade", "Last", "Mist", "Moon", "Night",
  "Oak", "Old", "Raven", "Rose", "Salt", "Shadow", "Silver", "Star",
  "Stone", "Storm", "Thorn", "Verdant", "Wild", "Winter",
];

const WORLD_NOUN = [
  "reach", "march", "vale", "expanse", "realms", "crown", "coast",
  "wilds", "kingdom", "dominion", "basin", "highlands", "frontier",
  "isles", "wastes", "heartlands", "border", "sea", "spires", "hollows",
];

const NPC_TITLES = [
  "Steward", "Warden", "Harbormaster", "Guildmaster", "Innkeeper",
  "Archivist", "Captain", "Priest", "Magistrate", "Huntmaster",
  "Merchant", "Smith", "Healer", "Scholar", "Spymaster", "Knight",
  "Elder", "Cartographer", "Alchemist", "Bard", "Ranger", "Oracle",
];

const FACTION_PREFIX: Record<FactionType, string[]> = {
  "royal-family": ["House", "Crown of", "Royal House"],
  kingdom: ["Kingdom of", "Realm of", "Sovereignty of"],
  "merchant-guild": ["Merchant", "Coin", "Trade"],
  "religious-order": ["Order of", "Temple of", "Congregation of"],
  "military-order": ["Order of", "Legion of", "Watch of"],
  "adventurer-guild": ["Adventurers'", "Wayfarers'", "Lantern"],
  "criminal-organization": ["Black", "Hollow", "Night"],
  "magical-institution": ["College of", "Circle of", "Arcanum of"],
  "rebel-movement": ["Free", "Rising", "Dawn"],
  "secret-society": ["Veiled", "Silent", "Ninefold"],
};

const FACTION_NOUN: Record<FactionType, string[]> = {
  "royal-family": ["Thorns", "Aldermere", "Vael", "Sunmere", "Harrow"],
  kingdom: ["Eldoria", "Valedorn", "Marrow", "Illiath", "Caldra"],
  "merchant-guild": ["Guild", "Concern", "Compact", "Syndicate"],
  "religious-order": ["Dawn", "Ash", "Mercy", "the Covenant", "the Flame"],
  "military-order": ["the Silver Wall", "the Iron Oath", "the Watch"],
  "adventurer-guild": ["League", "Company", "Fellowship", "Charter"],
  "criminal-organization": ["Hand", "Market", "Coin", "Ledger"],
  "magical-institution": ["Nine Stars", "the Veil", "Lumen", "the Still Flame"],
  "rebel-movement": ["Banner", "Assembly", "Tide", "Crossroads"],
  "secret-society": ["Circle", "Chorus", "Thread", "Key"],
};

const LOCATION_SUFFIX: Record<LocationType, string[]> = {
  capital: ["hold", "crown", "spire", "throne", "haven"],
  town: ["ford", "bury", "wick", "stead", "crossing", "bridge"],
  village: ["vale", "hollow", "brook", "meadow", "field", "hearth"],
  castle: ["keep", "castle", "bastion", "watch"],
  fortress: ["fort", "citadel", "rampart", "redoubt"],
  tavern: ["inn", "rest", "hearth", "flagon"],
  market: ["market", "bazaar", "exchange", "stalls"],
  temple: ["temple", "sanctum", "chapel", "shrine"],
  ruins: ["ruins", "fallen", "cairn", "remnant"],
  dungeon: ["depths", "dungeon", "vault", "labyrinth"],
  cave: ["cave", "grotto", "cavern", "hollows"],
  "forest-camp": ["camp", "glade", "thicket", "boughs"],
  port: ["port", "harbor", "wharf", "quay"],
  academy: ["academy", "college", "athenaeum", "spire"],
  "hidden-settlement": ["haven", "refuge", "enclave", "fold"],
  landmark: ["spire", "monolith", "falls", "gate", "circle"],
};

function capitalise(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function unique(base: string, used?: Set<string>): string {
  if (!used) return base;
  let name = base;
  let n = 2;
  while (used.has(name.toLowerCase())) {
    name = `${base} ${n}`;
    n += 1;
  }
  used.add(name.toLowerCase());
  return name;
}

export function generateWorldName(rng: Rng, theme: ThemeId): string {
  const prefix = rng.pick(WORLD_PREFIX);
  const noun = rng.pick(WORLD_NOUN);
  const flavour = rng.chance(0.4) ? ` of the ${rng.pick(THEMES[theme].regionWords)}` : "";
  return capitalise(`${prefix}${noun}`) + flavour;
}

export function generateRegionName(
  rng: Rng,
  theme: ThemeId,
  used?: Set<string>
): string {
  const def = THEMES[theme];
  const word = rng.pick(def.regionWords);
  const noun = rng.pick(["Reach", "March", "Vale", "Expanse", "Basin", "Coast", "Highlands", "Wilds"]);
  return unique(`The ${word} ${noun}`, used);
}

export function generateLocationName(
  rng: Rng,
  theme: ThemeId,
  type: LocationType,
  used?: Set<string>
): string {
  const def = THEMES[theme];
  const prefix = rng.pick(def.settlementWords);
  const suffix = rng.pick(LOCATION_SUFFIX[type]);
  const cleanPrefix = prefix.replace(/\s+$/, "").replace(/[^A-Za-z']/g, "");
  const base = `${cleanPrefix}${suffix.toLowerCase()}`;
  const withFlavour = rng.chance(0.3)
    ? `${rng.pick(def.wildWords)} ${capitalise(base.toLowerCase())}`
    : capitalise(base.toLowerCase());
  return unique(withFlavour, used);
}

export function generateFactionName(
  rng: Rng,
  theme: ThemeId,
  type: FactionType,
  used?: Set<string>
): string {
  const prefix = rng.pick(FACTION_PREFIX[type]);
  const noun = rng.pick(FACTION_NOUN[type]);
  const extra = rng.chance(0.25)
    ? ` of ${rng.pick(THEMES[theme].regionWords)}`
    : "";
  return unique(`The ${prefix} ${noun}${extra}`.replace("of the", "of the").replace(/\s+/g, " "), used);
}

export function generatePersonName(rng: Rng): string {
  return `${rng.pick(FIRST_NAMES)} ${rng.pick(SURNAMES)}`;
}

export function generateNpcTitle(rng: Rng): string {
  return rng.pick(NPC_TITLES);
}

export function generatePlaceholderCompanionName(rng: Rng): string {
  return generatePersonName(rng);
}

export const NAME_POOLS = {
  firstNames: FIRST_NAMES,
  surnames: SURNAMES,
  titles: NPC_TITLES,
};