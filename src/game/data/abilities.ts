import type { CombatAbility } from "../domain/types";

export interface AbilityDefinition extends CombatAbility {
  classIds?: string[];
  /** Damage flavour used for resistances and narration. */
  damageType?: "steel" | "fire" | "frost" | "holy" | "shadow" | "arcane";
  cooldown: number;
}

export const ABILITIES: AbilityDefinition[] = [
  {
    id: "power-strike",
    name: "Power Strike",
    description: "A committed blow that trades finesse for force.",
    kind: "attack", damageMultiplier: 1.6, cooldown: 2, damageType: "steel",
    classIds: ["fighter", "paladin"],
  },
  {
    id: "shield-wall",
    name: "Shield Wall",
    description: "Set your guard and let the next blow break on it.",
    kind: "buff", cooldown: 3, status: "guarded",
    classIds: ["fighter", "paladin"],
  },
  {
    id: "hunters-mark",
    name: "Hunter's Mark",
    description: "Name your quarry; every opening becomes obvious.",
    kind: "debuff", cooldown: 3, status: "marked",
    classIds: ["ranger"],
  },
  {
    id: "volley",
    name: "Volley",
    description: "A rapid pair of shots that punishes a wounded target.",
    kind: "attack", damageMultiplier: 1.35, cooldown: 2, damageType: "steel",
    classIds: ["ranger"],
  },
  {
    id: "shadow-step",
    name: "Shadow Step",
    description: "Slip out of reach, then strike from the blind side.",
    kind: "attack", damageMultiplier: 1.5, cooldown: 2, damageType: "shadow",
    classIds: ["rogue"],
  },
  {
    id: "distract",
    name: "Distract",
    description: "A thrown coin, a shouted warning — anything to break focus.",
    kind: "debuff", cooldown: 3, status: "distracted",
    classIds: ["rogue", "bard"],
  },
  {
    id: "healing-word",
    name: "Healing Word",
    description: "A whispered invocation that closes the worst of a wound.",
    kind: "heal", heal: 20, cooldown: 2, damageType: "holy",
    classIds: ["cleric", "paladin"],
  },
  {
    id: "blessing",
    name: "Blessing",
    description: "A brief halo of resolve around an ally.",
    kind: "buff", cooldown: 3, status: "blessed",
    classIds: ["cleric", "paladin"],
  },
  {
    id: "arcane-burst",
    name: "Arcane Burst",
    description: "Raw force, shaped hastily and released all at once.",
    kind: "attack", damageMultiplier: 1.7, cooldown: 2, damageType: "arcane",
    classIds: ["mage", "warlock"],
  },
  {
    id: "frost-hex",
    name: "Frost Hex",
    description: "A cold word that slows the blood.",
    kind: "debuff", cooldown: 3, status: "chilled",
    classIds: ["mage"],
  },
  {
    id: "rally",
    name: "Rally",
    description: "A shout that reminds the party why they are still standing.",
    kind: "buff", cooldown: 3, status: "inspired",
    classIds: ["bard", "fighter"],
  },
  {
    id: "vicious-mockery",
    name: "Vicious Mockery",
    description: "A perfectly aimed insult. It hurts more than it should.",
    kind: "debuff", cooldown: 2, status: "rattled",
    classIds: ["bard"],
  },
  {
    id: "dark-pact",
    name: "Dark Pact",
    description: "Borrow power now; settle the price later.",
    kind: "attack", damageMultiplier: 1.8, cooldown: 3, damageType: "shadow",
    classIds: ["warlock"],
  },
  // Enemy abilities
  { id: "savage-bite", name: "Savage Bite", description: "A tearing lunge.", kind: "attack", damageMultiplier: 1.25, cooldown: 2, damageType: "steel" },
  { id: "pack-howl", name: "Pack Howl", description: "Calls the pack to close in.", kind: "buff", cooldown: 3, status: "inspired" },
  { id: "necrotic-touch", name: "Necrotic Touch", description: "A hand that leaves the skin cold.", kind: "attack", damageMultiplier: 1.3, cooldown: 2, damageType: "shadow" },
  { id: "summon-shade", name: "Summon Shade", description: "A shadow peels away from the wall and stands.", kind: "buff", cooldown: 4, status: "shaded" },
  { id: "crushing-blow", name: "Crushing Blow", description: "A strike meant to end the fight at once.", kind: "attack", damageMultiplier: 1.7, cooldown: 3, damageType: "steel" },
  { id: "poison-spit", name: "Poison Spit", description: "A caustic glob that burns on contact.", kind: "attack", damageMultiplier: 1.2, cooldown: 2, status: "poisoned", damageType: "arcane" },
  { id: "void-gaze", name: "Void Gaze", description: "Something behind the eyes looks back.", kind: "debuff", cooldown: 3, status: "frightened", damageType: "shadow" },
  { id: "arcane-barrier", name: "Arcane Barrier", description: "A translucent pane of force.", kind: "buff", cooldown: 3, status: "warded" },
];

export const ABILITY_MAP: Record<string, AbilityDefinition> = Object.fromEntries(
  ABILITIES.map((ability) => [ability.id, ability])
);

export function getAbility(id: string): AbilityDefinition | undefined {
  return ABILITY_MAP[id];
}

export function abilitiesForClass(classId: string): AbilityDefinition[] {
  return ABILITIES.filter((ability) => ability.classIds?.includes(classId));
}