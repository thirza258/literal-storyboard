export type CraftingStation =
  | "forge"
  | "alchemy-lab"
  | "kitchen"
  | "enchanting-table"
  | "herbalist-bench"
  | "any";

export interface Recipe {
  id: string;
  name: string;
  description: string;
  discipline:
    | "Blacksmithing"
    | "Alchemy"
    | "Cooking"
    | "Enchanting"
    | "Herbalism";
  skillId: string;
  dc: number;
  station: CraftingStation;
  ingredients: { itemId: string; quantity: number }[];
  output: { itemId: string; quantity: number };
}

export const RECIPES: Recipe[] = [
  {
    id: "forge-iron-sword",
    name: "Forge an Iron Sword",
    description: "Two ingots of steel and a straight length of oak.",
    discipline: "Blacksmithing", skillId: "blacksmithing", dc: 12, station: "forge",
    ingredients: [{ itemId: "steel-ingot", quantity: 2 }, { itemId: "oak-wood", quantity: 1 }],
    output: { itemId: "iron-sword", quantity: 1 },
  },
  {
    id: "forge-leather-armor",
    name: "Stitch Leather Armor",
    description: "Cut, boil, and reinforce three hides.",
    discipline: "Blacksmithing", skillId: "blacksmithing", dc: 11, station: "forge",
    ingredients: [{ itemId: "leather-scrap", quantity: 3 }],
    output: { itemId: "leather-armor", quantity: 1 },
  },
  {
    id: "brew-healing-potion",
    name: "Brew Healing Potion",
    description: "Moonpetal steeped in salted river water.",
    discipline: "Alchemy", skillId: "alchemy", dc: 12, station: "alchemy-lab",
    ingredients: [{ itemId: "moonpetal", quantity: 2 }, { itemId: "river-salt", quantity: 1 }],
    output: { itemId: "healing-potion", quantity: 1 },
  },
  {
    id: "brew-greater-healing",
    name: "Brew Greater Healing Potion",
    description: "A stronger draught that needs a steady hand and a real crystal.",
    discipline: "Alchemy", skillId: "alchemy", dc: 17, station: "alchemy-lab",
    ingredients: [
      { itemId: "healing-potion", quantity: 2 },
      { itemId: "moonpetal", quantity: 3 },
      { itemId: "enchanted-crystal", quantity: 1 },
    ],
    output: { itemId: "greater-healing-potion", quantity: 1 },
  },
  {
    id: "brew-antidote",
    name: "Brew Antidote",
    description: "Glowcap neutralises most common venoms.",
    discipline: "Herbalism", skillId: "herbalism", dc: 10, station: "herbalist-bench",
    ingredients: [{ itemId: "glowcap", quantity: 2 }, { itemId: "river-salt", quantity: 1 }],
    output: { itemId: "antidote", quantity: 1 },
  },
  {
    id: "cook-hearty-stew",
    name: "Cook Hearty Stew",
    description: "A pot, a fire, and an hour of patience.",
    discipline: "Cooking", skillId: "cooking", dc: 9, station: "kitchen",
    ingredients: [{ itemId: "travel-rations", quantity: 1 }, { itemId: "moonpetal", quantity: 1 }],
    output: { itemId: "hearty-stew", quantity: 1 },
  },
  {
    id: "cook-rations",
    name: "Pack Travel Rations",
    description: "Make a modest supply stretch further.",
    discipline: "Cooking", skillId: "cooking", dc: 8, station: "kitchen",
    ingredients: [{ itemId: "bread", quantity: 2 }],
    output: { itemId: "travel-rations", quantity: 2 },
  },
  {
    id: "enchant-focus-charm",
    name: "Enchant Charm of Focus",
    description: "Bind silver around a humming crystal.",
    discipline: "Enchanting", skillId: "enchanting", dc: 15, station: "enchanting-table",
    ingredients: [{ itemId: "silver-thread", quantity: 1 }, { itemId: "enchanted-crystal", quantity: 1 }],
    output: { itemId: "charm-of-focus", quantity: 1 },
  },
  {
    id: "enchant-warding",
    name: "Enchant Amulet of Warding",
    description: "Stamp iron with a closed eye and seal it with intent.",
    discipline: "Enchanting", skillId: "enchanting", dc: 16, station: "enchanting-table",
    ingredients: [{ itemId: "silver-thread", quantity: 2 }, { itemId: "enchanted-crystal", quantity: 1 }, { itemId: "iron-ore", quantity: 1 }],
    output: { itemId: "amulet-of-warding", quantity: 1 },
  },
  {
    id: "brew-mana-tonic",
    name: "Brew Mana Tonic",
    description: "A luminous draught for minds that have been overused.",
    discipline: "Alchemy", skillId: "alchemy", dc: 13, station: "alchemy-lab",
    ingredients: [{ itemId: "glowcap", quantity: 2 }, { itemId: "moonpetal", quantity: 1 }],
    output: { itemId: "mana-tonic", quantity: 1 },
  },
  {
    id: "forge-spear",
    name: "Forge a Spear",
    description: "A leaf blade on a long ash haft.",
    discipline: "Blacksmithing", skillId: "blacksmithing", dc: 10, station: "forge",
    ingredients: [{ itemId: "iron-ore", quantity: 2 }, { itemId: "oak-wood", quantity: 2 }],
    output: { itemId: "spear", quantity: 1 },
  },
  {
    id: "brew-stamina",
    name: "Brew Stamina Tonic",
    description: "Sharp, green, and bracing.",
    discipline: "Herbalism", skillId: "herbalism", dc: 9, station: "herbalist-bench",
    ingredients: [{ itemId: "glowcap", quantity: 1 }, { itemId: "river-salt", quantity: 1 }],
    output: { itemId: "stamina-tonic", quantity: 1 },
  },
];

export const RECIPE_MAP: Record<string, Recipe> = Object.fromEntries(
  RECIPES.map((recipe) => [recipe.id, recipe])
);

export const STATION_LABEL: Record<CraftingStation, string> = {
  forge: "Forge",
  "alchemy-lab": "Alchemy Lab",
  kitchen: "Kitchen",
  "enchanting-table": "Enchanting Table",
  "herbalist-bench": "Herbalist Bench",
  any: "Anywhere",
};