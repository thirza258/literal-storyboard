import type {
  AttributeKey,
  Attributes,
  CampaignCreationConfig,
  CompanionRole,
  Difficulty,
  GameMode,
  NarrativeStyleId,
  Relationship,
  ThemeId,
} from "../domain/types";

export interface AncestryDef {
  id: string;
  label: string;
  description: string;
  bonuses: Partial<Attributes>;
  traits: string[];
  visual: string;
}

export const ANCESTRIES: AncestryDef[] = [
  {
    id: "human", label: "Human",
    description: "Adaptable, ambitious, and at home anywhere the road goes.",
    bonuses: { charisma: 1, constitution: 1 },
    traits: ["Quick to learn", "Socially fluid"],
    visual: "weathered human features, practical travelling clothes",
  },
  {
    id: "elf", label: "Elf",
    description: "Long-lived and keen-sensed, with an old grief behind the eyes.",
    bonuses: { dexterity: 2, wisdom: 1 },
    traits: ["Keen senses", "Trance instead of sleep"],
    visual: "pointed ears, ageless features, leaf-and-silver motifs",
  },
  {
    id: "dwarf", label: "Dwarf",
    description: "Stone-patient, forge-hardened, and slow to forgive a broken oath.",
    bonuses: { constitution: 2, strength: 1 },
    traits: ["Stonecunning", "Resilient"],
    visual: "broad build, braided beard, engraved metalwork",
  },
  {
    id: "halfling", label: "Halfling",
    description: "Small, lucky, and much harder to corner than they look.",
    bonuses: { dexterity: 2, charisma: 1 },
    traits: ["Lucky", "Brave"],
    visual: "small stature, bright eyes, practical layers",
  },
  {
    id: "orc", label: "Orc",
    description: "Raised on stories of endurance, with strength earned rather than inherited.",
    bonuses: { strength: 2, constitution: 1 },
    traits: ["Relentless", "Powerful build"],
    visual: "green-grey skin, tusks, scarred forearms",
  },
  {
    id: "tiefling", label: "Tiefling",
    description: "A bloodline with a bargain in it. People decide what that means before you speak.",
    bonuses: { charisma: 2, intelligence: 1 },
    traits: ["Otherworldly presence", "Fire resistance"],
    visual: "horns, tail, warm-toned skin, fine clothes with a defiant edge",
  },
  {
    id: "aasimar", label: "Aasimar",
    description: "Marked by something luminous, and never entirely left alone by it.",
    bonuses: { charisma: 1, wisdom: 1, constitution: 1 },
    traits: ["Celestial heritage", "Healing light"],
    visual: "faintly luminous eyes, silver-gold accents, calm bearing",
  },
  {
    id: "gnome", label: "Gnome",
    description: "Curiosity with legs. Usually holding something that ticks.",
    bonuses: { intelligence: 2, dexterity: 1 },
    traits: ["Tinkerer", "Gnome cunning"],
    visual: "small stature, soot-stained fingers, bright mismatched layers",
  },
];

export interface BackgroundDef {
  id: string;
  label: string;
  description: string;
  bonuses: Partial<Attributes>;
  skills: string[];
  gold: number;
  items: string[];
  history: string;
}

export const BACKGROUNDS: BackgroundDef[] = [
  {
    id: "former-royal-guard", label: "Former Royal Guard",
    description: "You kept a king safe until the night you could not.",
    bonuses: { strength: 1, constitution: 1 },
    skills: ["swordsmanship", "athletics", "leadership"],
    gold: 30, items: ["iron-sword", "traveler-cloak", "healing-potion"],
    history: "You served in the royal guard until an ambush you still dream about. The court called it a failure; you called it a warning.",
  },
  {
    id: "wandering-scholar", label: "Wandering Scholar",
    description: "You left the library because the footnotes pointed outside.",
    bonuses: { intelligence: 1, wisdom: 1 },
    skills: ["history", "investigation", "arcana"],
    gold: 20, items: ["field-journal", "codex-fragment", "quill-and-ink"],
    history: "A disputed line in an old chronicle sent you onto the road. You have been chasing the rest of the sentence ever since.",
  },
  {
    id: "merchant-family", label: "Merchant Family",
    description: "You can read a room, a ledger, and a lie at ten paces.",
    bonuses: { charisma: 1, intelligence: 1 },
    skills: ["persuasion", "insight", "deception"],
    gold: 60, items: ["old-coin", "dagger", "traveler-cloak"],
    history: "Your family's caravan was your first classroom. You learned that a fair price is whatever both sides can live with, and that some people cannot live with anything.",
  },
  {
    id: "forest-hunter", label: "Forest Hunter",
    description: "The deep woods were never empty. They were just quiet.",
    bonuses: { dexterity: 1, wisdom: 1 },
    skills: ["tracking", "survival", "archery"],
    gold: 15, items: ["hunting-bow", "leather-armor", "travel-rations"],
    history: "You kept the village fed through three hard winters. Then something moved into the wood that did not want to share, and you followed it.",
  },
  {
    id: "orphaned-noble", label: "Orphaned Noble",
    description: "A name that opens doors, and a past that closes them.",
    bonuses: { charisma: 1, dexterity: 1 },
    skills: ["persuasion", "insight", "stealth"],
    gold: 25, items: ["old-locket", "dagger", "traveler-cloak"],
    history: "Your house fell in a single season. You survived because a servant lied for you. You have been trying to become someone worth that lie.",
  },
  {
    id: "traveling-healer", label: "Travelling Healer",
    description: "You have set more bones than you have broken. So far.",
    bonuses: { wisdom: 1, constitution: 1 },
    skills: ["firstAid", "herbalism", "insight"],
    gold: 20, items: ["healing-potion", "antidote", "moonpetal"],
    history: "A plague-year apprenticeship taught you that medicine is mostly listening. You carry a satchel of simples and a growing list of people you could not save.",
  },
  {
    id: "exiled-mage", label: "Exiled Mage",
    description: "The academy did not appreciate your footnote either.",
    bonuses: { intelligence: 1, arcana: 1 },
    skills: ["arcana", "spellcasting", "history"],
    gold: 15, items: ["mage-staff", "mage-robes", "codex-fragment"],
    history: "You asked a question the faculty had already answered, and then proved their answer wrong. The exile was ceremonial. The result was not.",
  },
  {
    id: "adventurer", label: "Adventurer",
    description: "No tragic origin. Just a horizon and a willingness to go.",
    bonuses: { constitution: 1, dexterity: 1 },
    skills: ["survival", "athletics", "perception"],
    gold: 25, items: ["travel-rations", "waterskin", "dagger", "traveler-cloak"],
    history: "You signed on with a caravan because the alternative was another harvest. One road led to another, and now the horizon is the only address you keep.",
  },
  {
    id: "custom", label: "Custom History",
    description: "Write your own road into the world.",
    bonuses: {},
    skills: ["insight", "persuasion"],
    gold: 20, items: ["travel-rations", "waterskin", "dagger"],
    history: "You arrived on the road with a name you chose and a past you have not finished explaining.",
  },
];

export interface ClassDef {
  id: string;
  label: string;
  description: string;
  primary: AttributeKey[];
  hpBase: number;
  skills: string[];
  abilities: string[];
  startingItems: string[];
  combatRole: string;
}

export const CLASSES: ClassDef[] = [
  {
    id: "fighter", label: "Fighter",
    description: "Discipline, steel, and the refusal to yield the line.",
    primary: ["strength", "constitution"], hpBase: 32,
    skills: ["swordsmanship", "athletics", "tactics", "leadership"],
    abilities: ["power-strike", "shield-wall", "rally"],
    startingItems: ["iron-sword", "leather-armor"],
    combatRole: "Front-line damage and control",
  },
  {
    id: "ranger", label: "Ranger",
    description: "The wild is a map, and you have already read it.",
    primary: ["dexterity", "wisdom"], hpBase: 27,
    skills: ["archery", "tracking", "survival", "stealth"],
    abilities: ["hunters-mark", "volley"],
    startingItems: ["hunting-bow", "leather-armor"],
    combatRole: "Ranged pressure and scouting",
  },
  {
    id: "rogue", label: "Rogue",
    description: "Every locked room is a question. Every answer is a way in.",
    primary: ["dexterity", "intelligence"], hpBase: 24,
    skills: ["stealth", "lockpicking", "deception", "perception"],
    abilities: ["shadow-step", "distract"],
    startingItems: ["dagger", "leather-armor"],
    combatRole: "Burst damage and opportunism",
  },
  {
    id: "cleric", label: "Cleric",
    description: "You are not certain what answers. You are certain something does.",
    primary: ["wisdom", "constitution"], hpBase: 29,
    skills: ["firstAid", "insight", "persuasion", "history"],
    abilities: ["healing-word", "blessing"],
    startingItems: ["warhammer", "leather-armor", "healing-potion"],
    combatRole: "Healing and support",
  },
  {
    id: "mage", label: "Mage",
    description: "Magic is a language. You have opinions about its grammar.",
    primary: ["intelligence", "arcana"], hpBase: 21,
    skills: ["spellcasting", "arcana", "history", "investigation"],
    abilities: ["arcane-burst", "frost-hex"],
    startingItems: ["mage-staff", "mage-robes"],
    combatRole: "Arcane damage and debuffs",
  },
  {
    id: "bard", label: "Bard",
    description: "A story can open more doors than a key, and leave fewer marks.",
    primary: ["charisma", "dexterity"], hpBase: 25,
    skills: ["performance", "persuasion", "deception", "insight"],
    abilities: ["rally", "vicious-mockery"],
    startingItems: ["dagger", "traveler-cloak"],
    combatRole: "Buffing and social leverage",
  },
  {
    id: "paladin", label: "Paladin",
    description: "An oath made flesh. The question is whose oath.",
    primary: ["strength", "charisma"], hpBase: 34,
    skills: ["swordsmanship", "persuasion", "leadership", "firstAid"],
    abilities: ["power-strike", "healing-word", "blessing"],
    startingItems: ["iron-sword", "leather-armor"],
    combatRole: "Durable support and damage",
  },
  {
    id: "warlock", label: "Warlock",
    description: "Power at a price. The price is not always yours.",
    primary: ["charisma", "arcana"], hpBase: 25,
    skills: ["deception", "arcana", "intimidation", "investigation"],
    abilities: ["dark-pact", "frost-hex"],
    startingItems: ["dagger", "traveler-cloak"],
    combatRole: "High-risk burst and debuffs",
  },
];

export const PERSONALITY_TRAITS = [
  "Honest", "Manipulative", "Compassionate", "Suspicious", "Ambitious",
  "Cowardly", "Loyal", "Arrogant", "Curious", "Greedy", "Stoic",
  "Humorous", "Idealistic", "Pragmatic", "Reckless", "Cautious",
];

export interface CompanionArchetype {
  id: string;
  name: string;
  title: string;
  description: string;
  ancestry: string;
  classId: string;
  role: CompanionRole;
  combatRole: string;
  attributes: Attributes;
  skills: Record<string, number>;
  abilities: string[];
  personalityTraits: string[];
  motivations: string[];
  fears: string[];
  beliefs: string[];
  visual: string;
  personalQuestTitle: string;
  personalObjective: string;
  startingRelationship: Partial<Relationship>;
  recruitmentHint: string;
}

export const COMPANION_ARCHETYPES: CompanionArchetype[] = [
  {
    id: "roderick",
    name: "Sir Roderick",
    title: "Knight of the Broken Oath",
    description: "A rigid, decent knight who believes the realm can still be saved by keeping one's word.",
    ancestry: "human", classId: "paladin", role: "tank",
    combatRole: "Shield wall and healing",
    attributes: { strength: 16, dexterity: 10, intelligence: 11, wisdom: 13, charisma: 14, constitution: 15, arcana: 8 },
    skills: { swordsmanship: 4, leadership: 3, firstAid: 2, persuasion: 2 },
    abilities: ["power-strike", "healing-word", "shield-wall"],
    personalityTraits: ["Honest", "Loyal", "Arrogant"],
    motivations: ["Restore the Emerald Crown", "Atone for a failed watch"],
    fears: ["Failing another oath", "Being seen as a coward"],
    beliefs: ["Order is worth suffering for", "A knight's word is a binding"],
    visual: "tall human knight, weathered plate over a deep green surcoat, close-cropped grey hair, old scar across the jaw",
    personalQuestTitle: "The Oath He Broke",
    personalObjective: "Find the surviving witness of the night Roderick's watch failed.",
    startingRelationship: { trust: 25, affection: 10, respect: 30, loyalty: 25, fear: 0, rivalry: 5 },
    recruitmentHint: "A knight is holding court at the capital and will ride with anyone who takes the crown seriously.",
  },
  {
    id: "elysia",
    name: "Elysia",
    title: "Archer of the Grey Wood",
    description: "Dry-humoured, watchful, and much older than she lets on.",
    ancestry: "elf", classId: "ranger", role: "scout",
    combatRole: "Ranged damage and reconnaissance",
    attributes: { strength: 10, dexterity: 17, intelligence: 13, wisdom: 15, charisma: 11, constitution: 12, arcana: 10 },
    skills: { archery: 5, tracking: 4, survival: 3, stealth: 3, perception: 3 },
    abilities: ["hunters-mark", "volley"],
    personalityTraits: ["Suspicious", "Loyal", "Humorous"],
    motivations: ["Find what is killing the Grey Wood", "Keep promises to the dead"],
    fears: ["The forest going silent", "Outliving everyone again"],
    beliefs: ["The wild remembers what people forget", "Debts are paid in actions, not words"],
    visual: "elven ranger, dark braided hair, grey-green cloak, longbow of pale yew, silver ear-cuffs",
    personalQuestTitle: "The Silence in the Grey Wood",
    personalObjective: "Investigate why the Grey Wood's animals have stopped singing.",
    startingRelationship: { trust: 18, affection: 12, respect: 25, loyalty: 15, fear: 0, rivalry: 0 },
    recruitmentHint: "An elf archer has been seen tracking something through the woods outside town.",
  },
  {
    id: "thrain",
    name: "Thrain",
    title: "Dwarf of the Ember Forge",
    description: "A blunt, warm-hearted warrior who measures people by what they carry and how they carry it.",
    ancestry: "dwarf", classId: "fighter", role: "striker",
    combatRole: "Heavy melee damage",
    attributes: { strength: 18, dexterity: 11, intelligence: 12, wisdom: 12, charisma: 10, constitution: 17, arcana: 8 },
    skills: { athletics: 4, swordsmanship: 3, blacksmithing: 4, survival: 2 },
    abilities: ["power-strike", "shield-wall", "rally"],
    personalityTraits: ["Honest", "Stoic", "Greedy"],
    motivations: ["Reclaim the Ember Forge", "Pay off a family debt"],
    fears: ["A forge gone cold", "Dying far from stone"],
    beliefs: ["Good work outlives good intentions", "A debt is a debt"],
    visual: "stocky dwarf fighter, braided copper beard, soot-stained scale armour, massive warhammer",
    personalQuestTitle: "The Ember Forge",
    personalObjective: "Discover who sealed the Ember Forge and why.",
    startingRelationship: { trust: 20, affection: 18, respect: 22, loyalty: 18, fear: 0, rivalry: 0 },
    recruitmentHint: "A dwarf has been asking after old mine maps in every tavern on the road.",
  },
  {
    id: "soraya",
    name: "Soraya",
    title: "Mage of the Ninth Circle",
    description: "Brilliant, impatient, and terrified of becoming the thing she studies.",
    ancestry: "human", classId: "mage", role: "mage",
    combatRole: "Arcane damage and control",
    attributes: { strength: 8, dexterity: 12, intelligence: 17, wisdom: 12, charisma: 13, constitution: 11, arcana: 18 },
    skills: { spellcasting: 5, arcana: 5, history: 3, investigation: 3 },
    abilities: ["arcane-burst", "frost-hex"],
    personalityTraits: ["Curious", "Arrogant", "Compassionate"],
    motivations: ["Finish the Purification thesis", "Prove she is not her teacher"],
    fears: ["Losing control of a spell", "Being ordinary"],
    beliefs: ["Knowledge is a duty", "Nothing is beyond explanation"],
    visual: "young human mage, ink-stained fingers, deep blue robes with silver constellations, braided dark hair",
    personalQuestTitle: "The Teacher's Last Thesis",
    personalObjective: "Recover Soraya's teacher's final research before it falls into the wrong hands.",
    startingRelationship: { trust: 15, affection: 15, respect: 35, loyalty: 12, fear: 3, rivalry: 8 },
    recruitmentHint: "An academy mage is offering coin for an escort to a dig site.",
  },
];

export const COMPANION_MAP: Record<string, CompanionArchetype> = Object.fromEntries(
  COMPANION_ARCHETYPES.map((companion) => [companion.id, companion])
);

export interface CampaignTemplate {
  id: string;
  label: string;
  description: string;
  mode: GameMode;
  theme: ThemeId;
  narrativeStyle: NarrativeStyleId;
  difficulty: Difficulty;
  premise: string;
  restrictions: string;
  startingCompanionArchetypeId?: string;
  coverAccent: string;
}

export const CAMPAIGN_TEMPLATES: CampaignTemplate[] = [
  {
    id: "emerald-crown",
    label: "The Emerald Crown",
    description:
      "The crown is lost, the court is divided, and the road to Shadowmoor is open. A classic three-chapter fantasy campaign.",
    mode: "story", theme: "high-fantasy", narrativeStyle: "cinematic", difficulty: "balanced",
    premise:
      "The Emerald Crown has been broken into shards scattered across the realm. Rally a party, expose the hands moving in the dark, and decide who gets to rule when the last shard is found.",
    restrictions: "Keep content within a heroic fantasy register. No explicit content.",
    startingCompanionArchetypeId: "roderick",
    coverAccent: "emerald",
  },
  {
    id: "ashen-covenant",
    label: "The Ashen Covenant",
    description:
      "A dying kingdom, a bargain with something beneath it, and a choice between mercy and survival.",
    mode: "story", theme: "dark-fantasy", narrativeStyle: "dark", difficulty: "hardcore",
    premise:
      "The harvests fail and the old covenant beneath the capital is waking. Every faction wants the same relic for a different reason, and none of them are lying about what it costs.",
    restrictions: "Dark themes are allowed; avoid gratuitous cruelty toward children or animals.",
    startingCompanionArchetypeId: "elysia",
    coverAccent: "rose",
  },
  {
    id: "academy-nine",
    label: "The Ninth Circle",
    description:
      "A magical academy, a missing thesis, and a curriculum that keeps producing enemies.",
    mode: "open", theme: "magical-academy", narrativeStyle: "character-focused", difficulty: "balanced",
    premise:
      "The Ninth Circle has lost a professor and gained a forbidden research program. Students, faculty, and the things in the restricted archive all want the same notebook.",
    restrictions: "Romance is fine; keep it non-explicit.",
    startingCompanionArchetypeId: "soraya",
    coverAccent: "violet",
  },
  {
    id: "clockwork-frontier",
    label: "The Clockwork Frontier",
    description:
      "Brass caravans, aether engines, and a border that is being redrawn by whoever owns the most machines.",
    mode: "open", theme: "steampunk", narrativeStyle: "adventure", difficulty: "balanced",
    premise:
      "A new aether vein has been found on the frontier. Guilds, scavengers, and the military are racing to claim it, and the machines digging it have started acting strangely.",
    restrictions: "Keep industrial-era language; no modern firearms beyond the setting's tech.",
    startingCompanionArchetypeId: "thrain",
    coverAccent: "amber",
  },
  {
    id: "haunted-reach",
    label: "The Haunted Reach",
    description:
      "A fog-bound region, a string of disappearances, and a secret everyone local has agreed not to mention.",
    mode: "open", theme: "mystery", narrativeStyle: "mystery", difficulty: "balanced",
    premise:
      "Three travellers vanished on the same road in the Haunted Reach. The constabulary has closed the case. You have been asked, by someone who will not give their name, to open it again.",
    restrictions: "Keep the mystery fair; do not withhold clues without a discoverable reason.",
    startingCompanionArchetypeId: "roderick",
    coverAccent: "sky",
  },
  {
    id: "classic-journey",
    label: "Classic Journey",
    description:
      "The original dice-and-route adventure, rebuilt with the full engine beneath it. Roll, travel, and let your words decide who stands with you.",
    mode: "classic", theme: "high-fantasy", narrativeStyle: "cinematic", difficulty: "balanced",
    premise:
      "The realm is balanced on the edge of allegiance. Travel the old route, meet its people, and gather more allies than enemies before the final reckoning.",
    restrictions: "Keep content within a heroic fantasy register.",
    startingCompanionArchetypeId: "roderick",
    coverAccent: "emerald",
  },
  {
    id: "custom", label: "Custom Adventure",
    description: "Start from a blank premise. Set the lore, restrictions, and mood yourself.",
    mode: "custom", theme: "custom", narrativeStyle: "cinematic", difficulty: "balanced",
    premise: "", restrictions: "",
    coverAccent: "amber",
  },
];

export const DIFFICULTY_CONFIG: Record<
  Difficulty,
  {
    label: string;
    description: string;
    dcModifier: number;
    enemyScale: number;
    encounterChance: number;
    goldModifier: number;
    xpModifier: number;
  }
> = {
  story: {
    label: "Story",
    description: "Forgiving checks and lighter encounters. The story comes first.",
    dcModifier: -2, enemyScale: 0.8, encounterChance: 0.12, goldModifier: 1.2, xpModifier: 1.1,
  },
  balanced: {
    label: "Balanced",
    description: "The intended experience. Fair checks with real consequences.",
    dcModifier: 0, enemyScale: 1, encounterChance: 0.22, goldModifier: 1, xpModifier: 1,
  },
  hardcore: {
    label: "Hardcore",
    description: "Harder checks, more dangerous roads, and enemies that do not wait.",
    dcModifier: 3, enemyScale: 1.25, encounterChance: 0.32, goldModifier: 0.85, xpModifier: 1.25,
  },
};

export const STARTING_ATTRIBUTE_BASE = 8;
export const STARTING_ATTRIBUTE_POINTS = 12;
export const MAX_STARTING_ATTRIBUTE = 16;

export function blankAttributes(base = STARTING_ATTRIBUTE_BASE): Attributes {
  return {
    strength: base, dexterity: base, intelligence: base, wisdom: base,
    charisma: base, constitution: base, arcana: base,
  };
}

export function applyBonuses(
  base: Attributes,
  ...bonuses: (Partial<Attributes> | undefined)[]
): Attributes {
  const result = { ...base };
  for (const bonus of bonuses) {
    if (!bonus) continue;
    for (const [key, value] of Object.entries(bonus) as [AttributeKey, number][]) {
      result[key] += value;
    }
  }
  return result;
}

export function defaultCharacterCreation(): CampaignCreationConfig["player"] {
  const ancestry = ANCESTRIES[0];
  const background = BACKGROUNDS[7];
  const klass = CLASSES[0];
  const base = blankAttributes();
  base.strength += 4;
  base.constitution += 4;
  base.charisma += 2;
  base.dexterity += 2;
  return {
    name: "",
    ancestry: ancestry.id,
    background: background.id,
    classId: klass.id,
    personalityTraits: ["Honest", "Curious", "Pragmatic"],
    attributes: base,
    history: background.history,
  };
}

export function startingSkillRanks(classId: string, backgroundId: string): Record<string, number> {
  const klass = CLASSES.find((item) => item.id === classId) ?? CLASSES[0];
  const background = BACKGROUNDS.find((item) => item.id === backgroundId) ?? BACKGROUNDS[0];
  const ranks: Record<string, number> = {};
  for (const skillId of background.skills) ranks[skillId] = (ranks[skillId] ?? 0) + 2;
  for (const skillId of klass.skills) ranks[skillId] = Math.min(4, (ranks[skillId] ?? 0) + 1);
  return ranks;
}