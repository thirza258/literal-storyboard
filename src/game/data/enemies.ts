import type { BiomeId, CombatBehavior, EnemySpec } from "../domain/types";

export interface EnemyArchetype {
  id: string;
  name: string;
  description: string;
  baseHp: number;
  attack: number;
  defense: number;
  damage: number;
  initiative: number;
  behavior: CombatBehavior;
  xp: number;
  weaknesses: string[];
  resistances: string[];
  abilities: string[];
  biomes: BiomeId[];
  dangerMin: number;
  boss?: boolean;
  lootTable: { itemId: string; chance: number; quantity: number }[];
}

export const ENEMIES: EnemyArchetype[] = [
  {
    id: "bandit",
    name: "Road Bandit",
    description: "Desperate, armed, and not interested in a fair fight.",
    baseHp: 18, attack: 3, defense: 1, damage: 4, initiative: 2,
    behavior: "cunning", xp: 25, weaknesses: ["holy"], resistances: [],
    abilities: ["distract"], biomes: ["grasslands", "ancient-forest", "rocky-highlands", "farmland", "meadows"],
    dangerMin: 1,
    lootTable: [
      { itemId: "old-coin", chance: 0.5, quantity: 1 },
      { itemId: "dagger", chance: 0.15, quantity: 1 },
      { itemId: "travel-rations", chance: 0.3, quantity: 1 },
    ],
  },
  {
    id: "wolf",
    name: "Grey Wolf",
    description: "Lean, patient, and never alone for long.",
    baseHp: 14, attack: 4, defense: 1, damage: 3, initiative: 4,
    behavior: "aggressive", xp: 20, weaknesses: ["fire"], resistances: [],
    abilities: ["savage-bite", "pack-howl"],
    biomes: ["ancient-forest", "dark-woods", "snow-peaks", "grasslands", "rocky-highlands"],
    dangerMin: 1,
    lootTable: [{ itemId: "leather-scrap", chance: 0.6, quantity: 1 }],
  },
  {
    id: "skeleton",
    name: "Restless Skeleton",
    description: "Old bones held together by older oaths.",
    baseHp: 16, attack: 3, defense: 2, damage: 4, initiative: 1,
    behavior: "defensive", xp: 30, weaknesses: ["holy"], resistances: ["shadow"],
    abilities: ["necrotic-touch"],
    biomes: ["corrupted-land", "swamp", "wasteland", "dark-woods", "rocky-highlands"],
    dangerMin: 2,
    lootTable: [
      { itemId: "old-coin", chance: 0.6, quantity: 1 },
      { itemId: "ancient-tablet", chance: 0.08, quantity: 1 },
    ],
  },
  {
    id: "ghoul",
    name: "Hungry Ghoul",
    description: "Something that used to be a person and remembers the shape of it.",
    baseHp: 22, attack: 4, defense: 1, damage: 5, initiative: 3,
    behavior: "erratic", xp: 35, weaknesses: ["fire", "holy"], resistances: ["shadow"],
    abilities: ["necrotic-touch"],
    biomes: ["swamp", "corrupted-land", "rocky-highlands", "dark-woods"],
    dangerMin: 3,
    lootTable: [{ itemId: "pressed-flower", chance: 0.2, quantity: 1 }, { itemId: "glowcap", chance: 0.4, quantity: 1 }],
  },
  {
    id: "cultist",
    name: "Veiled Cultist",
    description: "Their face is hidden. Their intent is not.",
    baseHp: 20, attack: 4, defense: 2, damage: 5, initiative: 3,
    behavior: "support", xp: 40, weaknesses: ["holy"], resistances: ["shadow"],
    abilities: ["arcane-burst", "void-gaze"],
    biomes: ["corrupted-land", "magical-wasteland", "rocky-highlands", "dark-woods"],
    dangerMin: 3,
    lootTable: [{ itemId: "silver-thread", chance: 0.3, quantity: 1 }, { itemId: "sealed-letter", chance: 0.2, quantity: 1 }],
  },
  {
    id: "mercenary",
    name: "Hired Blade",
    description: "Professional enough to know exactly where the seams are.",
    baseHp: 28, attack: 5, defense: 3, damage: 6, initiative: 3,
    behavior: "cunning", xp: 45, weaknesses: [], resistances: ["steel"],
    abilities: ["power-strike", "shield-wall"],
    biomes: ["grasslands", "rocky-highlands", "coast", "farmland"],
    dangerMin: 4,
    lootTable: [{ itemId: "iron-sword", chance: 0.2, quantity: 1 }, { itemId: "old-coin", chance: 0.7, quantity: 2 }],
  },
  {
    id: "shadow-hound",
    name: "Shadow Hound",
    description: "It leaves no prints and casts no shadow of its own.",
    baseHp: 24, attack: 5, defense: 2, damage: 6, initiative: 5,
    behavior: "aggressive", xp: 50, weaknesses: ["holy", "fire"], resistances: ["shadow"],
    abilities: ["savage-bite", "shadow-step"],
    biomes: ["corrupted-land", "dark-woods", "magical-wasteland", "rocky-highlands"],
    dangerMin: 4,
    lootTable: [{ itemId: "emberdust", chance: 0.3, quantity: 1 }],
  },
  {
    id: "troll",
    name: "Mire Troll",
    description: "Slow until it is not. The wounds close as you watch.",
    baseHp: 48, attack: 5, defense: 4, damage: 8, initiative: 1,
    behavior: "defensive", xp: 80, weaknesses: ["fire"], resistances: ["steel"],
    abilities: ["crushing-blow"],
    biomes: ["swamp", "rocky-highlands", "snow-peaks", "volcanic-mountains"],
    dangerMin: 5,
    lootTable: [{ itemId: "leather-scrap", chance: 0.8, quantity: 2 }, { itemId: "steel-ingot", chance: 0.25, quantity: 1 }],
  },
  {
    id: "drowned-one",
    name: "The Drowned",
    description: "The river gave it back, and it did not come alone.",
    baseHp: 26, attack: 4, defense: 2, damage: 5, initiative: 2,
    behavior: "erratic", xp: 40, weaknesses: ["fire"], resistances: ["frost"],
    abilities: ["poison-spit"],
    biomes: ["coast", "lake", "swamp", "riverlands"],
    dangerMin: 3,
    lootTable: [{ itemId: "river-salt", chance: 0.4, quantity: 1 }, { itemId: "old-locket", chance: 0.15, quantity: 1 }],
  },
  {
    id: "clockwork-sentinel",
    name: "Clockwork Sentinel",
    description: "Brass limbs, a cracked aether core, and standing orders.",
    baseHp: 40, attack: 5, defense: 5, damage: 7, initiative: 2,
    behavior: "defensive", xp: 70, weaknesses: ["arcane"], resistances: ["steel", "fire"],
    abilities: ["arcane-barrier", "crushing-blow"],
    biomes: ["wasteland", "rocky-highlands", "volcanic-mountains", "coast"],
    dangerMin: 5,
    lootTable: [{ itemId: "steel-ingot", chance: 0.4, quantity: 2 }, { itemId: "enchanted-crystal", chance: 0.2, quantity: 1 }],
  },
  {
    id: "void-wraith",
    name: "Void Wraith",
    description: "A hole in the air shaped like a person, and aware of it.",
    baseHp: 34, attack: 6, defense: 3, damage: 7, initiative: 5,
    behavior: "cunning", xp: 75, weaknesses: ["holy"], resistances: ["shadow", "steel"],
    abilities: ["void-gaze", "necrotic-touch"],
    biomes: ["corrupted-land", "magical-wasteland", "floating-islands"],
    dangerMin: 6,
    lootTable: [{ itemId: "emberdust", chance: 0.5, quantity: 1 }, { itemId: "enchanted-crystal", chance: 0.3, quantity: 1 }],
  },
  {
    id: "bandit-chief",
    name: "Bandit Chief",
    description: "The road has a king, and he has been expecting you.",
    baseHp: 55, attack: 6, defense: 3, damage: 8, initiative: 4,
    behavior: "cunning", xp: 120, weaknesses: ["holy"], resistances: ["steel"],
    abilities: ["power-strike", "distract", "rally"],
    biomes: ["grasslands", "ancient-forest", "rocky-highlands", "farmland"],
    dangerMin: 5, boss: true,
    lootTable: [
      { itemId: "signet-ring", chance: 1, quantity: 1 },
      { itemId: "steel-sword", chance: 0.5, quantity: 1 },
      { itemId: "greater-healing-potion", chance: 0.6, quantity: 1 },
    ],
  },
  {
    id: "necromancer",
    name: "The Pale Necromancer",
    description: "They have been dead for a while. They have only now noticed.",
    baseHp: 70, attack: 7, defense: 4, damage: 9, initiative: 4,
    behavior: "support", xp: 180, weaknesses: ["holy"], resistances: ["shadow", "frost"],
    abilities: ["summon-shade", "necrotic-touch", "arcane-burst", "arcane-barrier"],
    biomes: ["swamp", "corrupted-land", "dark-woods", "rocky-highlands"],
    dangerMin: 7, boss: true,
    lootTable: [
      { itemId: "eye-of-the-void", chance: 0.4, quantity: 1 },
      { itemId: "enchanted-crystal", chance: 0.8, quantity: 2 },
      { itemId: "codex-fragment", chance: 0.5, quantity: 1 },
    ],
  },
  {
    id: "warlord",
    name: "The Iron Warlord",
    description: "Every scar is a territory. Every territory is a debt.",
    baseHp: 95, attack: 8, defense: 6, damage: 11, initiative: 4,
    behavior: "aggressive", xp: 260, weaknesses: ["arcane"], resistances: ["steel", "fire"],
    abilities: ["crushing-blow", "rally", "shield-wall", "power-strike"],
    biomes: ["rocky-highlands", "grasslands", "wasteland", "volcanic-mountains"],
    dangerMin: 9, boss: true,
    lootTable: [
      { itemId: "oathblade", chance: 0.5, quantity: 1 },
      { itemId: "scale-mail", chance: 0.6, quantity: 1 },
      { itemId: "greater-healing-potion", chance: 1, quantity: 2 },
    ],
  },
  {
    id: "dragon",
    name: "Ashwing, the Last Ember",
    description: "The mountain moved. The mountain noticed you.",
    baseHp: 130, attack: 9, defense: 6, damage: 14, initiative: 5,
    behavior: "erratic", xp: 400, weaknesses: ["frost"], resistances: ["fire", "steel"],
    abilities: ["crushing-blow", "void-gaze", "arcane-barrier"],
    biomes: ["volcanic-mountains", "snow-peaks", "rocky-highlands", "floating-islands"],
    dangerMin: 10, boss: true,
    lootTable: [
      { itemId: "emberfang", chance: 0.6, quantity: 1 },
      { itemId: "carved-idol", chance: 0.4, quantity: 1 },
      { itemId: "enchanted-crystal", chance: 1, quantity: 3 },
    ],
  },
];

export const ENEMY_MAP: Record<string, EnemyArchetype> = Object.fromEntries(
  ENEMIES.map((enemy) => [enemy.id, enemy])
);

export function getEnemy(id: string): EnemyArchetype | undefined {
  return ENEMY_MAP[id];
}

export function enemiesForBiome(biome: BiomeId, danger: number): EnemyArchetype[] {
  return ENEMIES.filter(
    (enemy) =>
      !enemy.boss &&
      enemy.dangerMin <= danger + 2 &&
      (enemy.biomes.includes(biome) || enemy.biomes.length === 0)
  );
}

export function enemyScale(level: number) {
  return {
    hp: Math.round(1 + (level - 1) * 0.35),
    attack: Math.floor((level - 1) / 2),
    damage: Math.floor((level - 1) / 2),
  };
}

export function makeEnemySpec(
  archetypeId: string,
  level: number,
  bosses: EnemyArchetype[] = []
): EnemySpec {
  const spec: EnemySpec = { archetypeId, level };
  if (bosses.some((boss) => boss.id === archetypeId)) spec.isBoss = true;
  return spec;
}