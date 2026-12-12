/**
 * Shared domain contracts for Literal Storyboard.
 *
 * Everything that can be persisted lives in this file. The game engine is the
 * only writer of these structures: AI agents may *propose* content, but every
 * proposal is validated and converted into one of these shapes before it can
 * affect a campaign.
 */

/* ------------------------------------------------------------------ */
/* Campaign configuration                                              */
/* ------------------------------------------------------------------ */

export type GameMode = "story" | "open" | "classic" | "custom";

export type ThemeId =
  | "high-fantasy"
  | "dark-fantasy"
  | "medieval-kingdom"
  | "mythological"
  | "magical-academy"
  | "post-apocalyptic"
  | "steampunk"
  | "mystery"
  | "custom";

export type NarrativeStyleId =
  | "cinematic"
  | "literary"
  | "lighthearted"
  | "dark"
  | "character-focused"
  | "adventure"
  | "mystery";

export type WorldSize = "small" | "medium" | "large";
export type Difficulty = "story" | "balanced" | "hardcore";

export type CampaignStatus = "active" | "completed" | "archived";

/* ------------------------------------------------------------------ */
/* Attributes & skills                                                 */
/* ------------------------------------------------------------------ */

export type AttributeKey =
  | "strength"
  | "dexterity"
  | "intelligence"
  | "wisdom"
  | "charisma"
  | "constitution"
  | "arcana";

export interface Attributes {
  strength: number;
  dexterity: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
  constitution: number;
  arcana: number;
}

export type SkillCategory =
  | "combat"
  | "diplomacy"
  | "exploration"
  | "survival"
  | "crafting"
  | "magic"
  | "investigation"
  | "leadership";

export interface SkillDefinition {
  id: string;
  name: string;
  category: SkillCategory;
  attribute: AttributeKey;
  description: string;
}

/** Skill rank, 0–5. The rank is the proficiency modifier `S` in a check. */
export type SkillRanks = Record<string, number>;

/* ------------------------------------------------------------------ */
/* Items, inventory & economy                                          */
/* ------------------------------------------------------------------ */

export type ItemCategory =
  | "weapon"
  | "armor"
  | "accessory"
  | "consumable"
  | "quest"
  | "material"
  | "book"
  | "artifact"
  | "collectible"
  | "currency";

export type ItemRarity =
  | "common"
  | "uncommon"
  | "rare"
  | "epic"
  | "legendary";

export type EquipmentSlot = "weapon" | "armor" | "accessory" | "trinket";

export interface ItemEffects {
  heal?: number;
  maxHp?: number;
  attack?: number;
  defense?: number;
  damage?: number;
  initiative?: number;
  attribute?: Partial<Attributes>;
  skills?: Record<string, number>;
}

export interface ItemDef {
  id: string;
  name: string;
  description: string;
  category: ItemCategory;
  rarity: ItemRarity;
  value: number;
  weight: number;
  stackLimit: number;
  slot?: EquipmentSlot;
  effects?: ItemEffects;
  /** Skill or attribute gating for equipping/using. */
  requirements?: Requirement[];
  /** Location types that normally stock the item. */
  soldAt?: LocationType[];
  tags?: string[];
}

export interface InventoryEntry {
  itemId: string;
  quantity: number;
}

export interface EquipmentSlots {
  weapon?: string;
  armor?: string;
  accessory?: string;
  trinket?: string;
}

export interface Inventory {
  entries: InventoryEntry[];
  equipment: EquipmentSlots;
  gold: number;
}

/* ------------------------------------------------------------------ */
/* World                                                               */
/* ------------------------------------------------------------------ */

export type LocationType =
  | "capital"
  | "town"
  | "village"
  | "castle"
  | "fortress"
  | "tavern"
  | "market"
  | "temple"
  | "ruins"
  | "dungeon"
  | "cave"
  | "forest-camp"
  | "port"
  | "academy"
  | "hidden-settlement"
  | "landmark";

export type BiomeId =
  | "ancient-forest"
  | "enchanted-forest"
  | "dark-woods"
  | "snow-peaks"
  | "volcanic-mountains"
  | "rocky-highlands"
  | "riverlands"
  | "lake"
  | "coast"
  | "swamp"
  | "grasslands"
  | "farmland"
  | "meadows"
  | "sand-dunes"
  | "wasteland"
  | "rocky-desert"
  | "magical-wasteland"
  | "corrupted-land"
  | "floating-islands";

export interface Coordinates {
  x: number;
  y: number;
}

export interface WorldLocation {
  id: string;
  worldId: string;
  name: string;
  description: string;
  type: LocationType;
  regionId: string;
  coordinates: Coordinates;
  biome: BiomeId;
  dangerLevel: number;
  recommendedLevel: number;
  discovered: boolean;
  accessible: boolean;
  visited: boolean;
  controllingFactionId?: string;
  connectedLocationIds: string[];
  worldFlags: Record<string, boolean>;
  prosperity: number;
  notes: string;
  /** Map pin discovered from rumors but not yet travelled to. */
  rumored?: boolean;
}

export interface Region {
  id: string;
  name: string;
  biome: BiomeId;
  description: string;
  locationIds: string[];
  factionId?: string;
  discovered: boolean;
}

export interface Rumor {
  id: string;
  text: string;
  locationId?: string;
  questId?: string;
  createdAtDay: number;
  consumed: boolean;
}

export interface WorldHistoryEntry {
  id: string;
  day: number;
  title: string;
  text: string;
}

export interface WorldState {
  id: string;
  name: string;
  seed: number;
  theme: ThemeId;
  size: WorldSize;
  regions: Region[];
  locations: WorldLocation[];
  currentLocationId: string;
  day: number;
  hour: number;
  weather: string;
  season: string;
  worldFlags: Record<string, boolean | number | string>;
  rumors: Rumor[];
  history: WorldHistoryEntry[];
  /** Linear route used by Classic Journey. */
  classicRoute?: string[];
  /** Merchant inventories, keyed by location id. */
  shops: Shop[];
}

export interface ShopStockEntry {
  itemId: string;
  quantity: number;
  price: number;
}

export interface Shop {
  id: string;
  locationId: string;
  name: string;
  keeperNpcId?: string;
  stock: ShopStockEntry[];
}

/* ------------------------------------------------------------------ */
/* NPCs, companions & relationships                                    */
/* ------------------------------------------------------------------ */

export type RelationshipDimension =
  | "trust"
  | "affection"
  | "respect"
  | "loyalty"
  | "fear"
  | "rivalry";

export type Relationship = Record<RelationshipDimension, number>;

export type NpcActivity =
  | "working"
  | "resting"
  | "traveling"
  | "guarding"
  | "socializing"
  | "investigating"
  | "fighting"
  | "missing"
  | "dead";

export interface ScheduleEntry {
  activity: NpcActivity;
  startHour: number;
  endHour: number;
  locationId?: string;
}

export type CompanionRole = "tank" | "striker" | "support" | "scout" | "mage";

export interface CompanionData {
  recruited: boolean;
  active: boolean;
  loyalty: number;
  role: CompanionRole;
  combatRole: string;
  personalQuestId?: string;
  personalObjectives: string[];
  leaveThreshold: number;
  joinedAtTurn: number;
  archetypeId?: string;
}

export interface NPCMemory {
  id: string;
  npcId: string;
  campaignId: string;
  eventId: string;
  category: string;
  summary: string;
  emotionalImpact: number;
  importance: number;
  createdAt: string;
}

export interface CharacterVisualProfile {
  characterId: string;
  referenceImageId?: string;
  visualDescription: string;
  artStyle: string;
  colorPalette: string[];
  clothing: string;
  physicalFeatures: string[];
  accessories: string[];
  expressions: string[];
  generationMetadata: Record<string, unknown>;
}

export interface NPC {
  id: string;
  name: string;
  title?: string;
  description: string;
  personalityTraits: string[];
  motivations: string[];
  fears: string[];
  beliefs: string[];
  background: string;
  factionId?: string;
  locationId: string;
  disposition: number;
  knowledge: string[];
  secrets: string[];
  currentGoals: string[];
  relationship: Relationship;
  memories: NPCMemory[];
  schedule: ScheduleEntry[];
  activity: NpcActivity;
  companion?: CompanionData;
  visual: CharacterVisualProfile;
  met: boolean;
  alive: boolean;
  role: string;
  level: number;
  attributes: Attributes;
  skills: SkillRanks;
  abilities: string[];
  hp: number;
  maxHp: number;
  /** Secrets the player has uncovered. */
  revealedSecrets: string[];
}

export interface PartyState {
  activeIds: string[];
  reserveIds: string[];
  maxActive: number;
}

/* ------------------------------------------------------------------ */
/* Player character                                                    */
/* ------------------------------------------------------------------ */

export interface ProgressionState {
  unspentAttributePoints: number;
  unspentSkillPoints: number;
  milestones: string[];
}

export interface PlayerCharacter {
  id: string;
  name: string;
  ancestry: string;
  background: string;
  classId: string;
  personalityTraits: string[];
  history: string;
  attributes: Attributes;
  skills: SkillRanks;
  abilities: string[];
  level: number;
  xp: number;
  hp: number;
  maxHp: number;
  conditions: string[];
  visual: CharacterVisualProfile;
  progression: ProgressionState;
}

/* ------------------------------------------------------------------ */
/* Requirements, rewards & effects                                     */
/* ------------------------------------------------------------------ */

export type RequirementType =
  | "level"
  | "item"
  | "gold"
  | "flag"
  | "reputation"
  | "quest"
  | "skill"
  | "companion"
  | "location"
  | "attribute";

export interface Requirement {
  type: RequirementType;
  targetId?: string;
  value?: number | string | boolean;
  description?: string;
}

export type RewardType =
  | "xp"
  | "gold"
  | "item"
  | "reputation"
  | "relationship"
  | "flag"
  | "unlock"
  | "heal";

export interface Reward {
  type: RewardType;
  targetId?: string;
  itemId?: string;
  amount?: number;
  description?: string;
}

export type GameEffectType =
  | "xp"
  | "gold"
  | "item"
  | "remove_item"
  | "heal"
  | "damage"
  | "relationship"
  | "reputation"
  | "flag"
  | "discover"
  | "quest_start"
  | "quest_complete"
  | "quest_objective"
  | "world"
  | "npc_activity"
  | "chronicle"
  | "unlock"
  | "ending"
  | "recruit"
  | "companion_loyalty"
  | "memory"
  | "codex"
  | "quest_event"
  | "skill_point"
  | "attribute_point"
  | "ability"
  | "classic"
  | "reveal_secret";

export type GameEffect =
  | { type: "xp"; amount: number }
  | { type: "gold"; amount: number }
  | { type: "item"; itemId: string; quantity: number }
  | { type: "remove_item"; itemId: string; quantity: number }
  | { type: "heal"; amount: number }
  | { type: "damage"; amount: number }
  | {
      type: "relationship";
      npcId: string;
      dimension: RelationshipDimension;
      delta: number;
    }
  | { type: "reputation"; factionId: string; delta: number }
  | { type: "flag"; flag: string; value: boolean | number | string }
  | { type: "discover"; locationId: string }
  | { type: "quest_start"; questId: string }
  | { type: "quest_complete"; questId: string }
  | {
      type: "quest_objective";
      questId: string;
      objectiveId: string;
      amount?: number;
    }
  | {
      type: "world";
      locationId?: string;
      change: "danger" | "prosperity" | "accessible" | "control";
      value: number | string | boolean;
    }
  | { type: "npc_activity"; npcId: string; activity: NpcActivity }
  | { type: "chronicle"; summary: string; category: string; importance?: number }
  | { type: "unlock"; unlockId: string }
  | { type: "ending"; endingId: string }
  | { type: "recruit"; npcId: string }
  | { type: "companion_loyalty"; npcId: string; delta: number }
  | {
      type: "memory";
      npcId: string;
      summary: string;
      category: string;
      importance?: number;
      emotionalImpact?: number;
    }
  | {
      type: "codex";
      category: CodexCategory;
      title: string;
      summary: string;
      body: string;
      relatedIds?: string[];
    }
  | {
      type: "quest_event";
      objectiveType: ObjectiveType;
      targetId?: string;
      amount?: number;
    }
  | { type: "skill_point"; amount: number }
  | { type: "attribute_point"; amount: number }
  | { type: "ability"; abilityId: string }
  | { type: "classic"; field: "allies" | "enemies"; amount: number }
  | { type: "reveal_secret"; npcId: string; secretIndex: number };

export interface AppliedEffect {
  effect: GameEffectType;
  label: string;
  tone: "gain" | "loss" | "neutral";
}

/* ------------------------------------------------------------------ */
/* Quests                                                              */
/* ------------------------------------------------------------------ */

export type QuestStatus =
  | "locked"
  | "available"
  | "active"
  | "completed"
  | "failed";

export type QuestCategory =
  | "main"
  | "side"
  | "companion"
  | "faction"
  | "exploration"
  | "investigation"
  | "collection"
  | "survival"
  | "mystery"
  | "random";

export type ObjectiveType =
  | "talk_npc"
  | "discover_location"
  | "collect_item"
  | "deliver_item"
  | "defeat_enemy"
  | "investigate_clue"
  | "make_decision"
  | "reach_location"
  | "recruit_companion"
  | "faction_reputation"
  | "complete_quest"
  | "survive_event";

export interface QuestObjective {
  id: string;
  type: ObjectiveType;
  description: string;
  targetId?: string;
  /** Location the player should go to for this objective. */
  targetLocationId?: string;
  required: number;
  progress: number;
  optional?: boolean;
  hidden?: boolean;
}

export interface QuestBranch {
  id: string;
  label: string;
  description?: string;
  requirement?: Requirement[];
  effects?: GameEffect[];
  outcome?: string;
}

export interface Quest {
  id: string;
  arcId?: string;
  chapter?: number;
  title: string;
  description: string;
  category: QuestCategory;
  giverNpcId?: string;
  locationId?: string;
  objectives: QuestObjective[];
  prerequisites: Requirement[];
  rewards: Reward[];
  failureConditions: Requirement[];
  branches: QuestBranch[];
  status: QuestStatus;
  isMain: boolean;
  hints: string[];
  journal: string[];
  tracked: boolean;
  createdAt: string;
  completedAt?: string;
  outcome?: string;
  /** Where the next pursuit objective should send the player. */
  targetLocationId?: string;
}

/* ------------------------------------------------------------------ */
/* Factions                                                            */
/* ------------------------------------------------------------------ */

export type FactionType =
  | "royal-family"
  | "kingdom"
  | "merchant-guild"
  | "religious-order"
  | "military-order"
  | "adventurer-guild"
  | "criminal-organization"
  | "magical-institution"
  | "rebel-movement"
  | "secret-society";

export type FactionStance =
  | "alliance"
  | "neutrality"
  | "rivalry"
  | "hostility"
  | "war"
  | "trade"
  | "dependency";

export interface FactionConflict {
  factionId: string;
  intensity: number;
  reason: string;
}

export interface Faction {
  id: string;
  name: string;
  type: FactionType;
  ideology: string;
  goals: string[];
  resources: number;
  power: number;
  territoryIds: string[];
  leaderNpcId?: string;
  allies: string[];
  rivals: string[];
  playerReputation: number;
  conflicts: FactionConflict[];
  history: string[];
  discovered: boolean;
  stance: Record<string, FactionStance>;
}

/* ------------------------------------------------------------------ */
/* Chronicle & codex                                                   */
/* ------------------------------------------------------------------ */

export type ChronicleCategory =
  | "decision"
  | "quest"
  | "character"
  | "faction"
  | "discovery"
  | "battle"
  | "relationship"
  | "milestone"
  | "world";

export interface ChronicleEntry {
  id: string;
  day: number;
  hour: number;
  category: ChronicleCategory;
  title: string;
  description: string;
  participants: string[];
  locationId?: string;
  consequences?: string;
  relatedEntityIds: string[];
  importance: number;
  createdAt: string;
}

export type CodexCategory =
  | "characters"
  | "companions"
  | "factions"
  | "regions"
  | "locations"
  | "creatures"
  | "artifacts"
  | "history"
  | "lore"
  | "quests";

export interface CodexEntry {
  id: string;
  category: CodexCategory;
  title: string;
  summary: string;
  body: string;
  relatedIds: string[];
  discoveredAt: string;
  hidden: boolean;
  tags: string[];
}

/* ------------------------------------------------------------------ */
/* Campaign                                                            */
/* ------------------------------------------------------------------ */

export interface CharacterCreationInput {
  name: string;
  ancestry: string;
  background: string;
  classId: string;
  personalityTraits: string[];
  attributes: Attributes;
  history: string;
}

export interface CampaignCreationConfig {
  name: string;
  worldName: string;
  mode: GameMode;
  theme: ThemeId;
  narrativeStyle: NarrativeStyleId;
  worldSize: WorldSize;
  difficulty: Difficulty;
  templateId: string;
  aiEnabled: boolean;
  imageGenerationEnabled: boolean;
  customLore: string;
  restrictions: string;
  seed?: string;
  player: CharacterCreationInput;
  startingCompanionArchetypeId?: string;
  startingLocationType?: LocationType;
}

export interface CampaignEnding {
  id: string;
  title: string;
  description: string;
  kind: "triumph" | "bittersweet" | "defeat" | "mystery" | "personal";
  achievedAt: string;
}

export interface AssetRecord {
  id: string;
  campaignId: string;
  category:
    | "scene"
    | "portrait"
    | "world-map"
    | "item"
    | "quest"
    | "ui";
  entityId: string;
  prompt: string;
  model: string;
  dimensions: string;
  mimeType: string;
  storageKey: string;
  createdAt: string;
  status: "ready" | "failed";
  reuseCount: number;
}

export interface AIDiagnostic {
  id: string;
  task: string;
  model: string;
  error: string;
  createdAt: string;
}

export interface DialogueTurn {
  id: string;
  speaker: string;
  text: string;
  tone?: string;
  createdAt: string;
}

export type Campaign = {
  schemaVersion: number;
  id: string;
  name: string;
  worldName: string;
  templateId: string;
  mode: GameMode;
  theme: ThemeId;
  narrativeStyle: NarrativeStyleId;
  worldSize: WorldSize;
  difficulty: Difficulty;
  aiEnabled: boolean;
  imageGenerationEnabled: boolean;
  customLore: string;
  restrictions: string;
  seed: number;
  seedText: string;
  createdAt: string;
  updatedAt: string;
  lastPlayedAt: string;
  revision: number;
  playTimeSeconds: number;
  rngCounter: number;
  chapter: number;
  chapterTitle: string;
  summary: string;
  status: CampaignStatus;
  player: PlayerCharacter;
  party: PartyState;
  world: WorldState;
  factions: Faction[];
  npcs: NPC[];
  quests: Quest[];
  inventory: Inventory;
  chronicle: ChronicleEntry[];
  codex: CodexEntry[];
  achievements: string[];
  flags: Record<string, boolean | number | string>;
  ending?: CampaignEnding;
  activeScene?: SceneState | null;
  combat?: CombatState | null;
  dialogueHistory: DialogueTurn[];
  assets: AssetRecord[];
  diagnostics: AIDiagnostic[];
  classic?: ClassicJourneyState;
};

export interface ClassicJourneyState {
  routeLocationIds: string[];
  position: number;
  allies: number;
  enemies: number;
  winMargin: number;
}

export interface CampaignSummary {
  id: string;
  name: string;
  worldName: string;
  mode: GameMode;
  theme: ThemeId;
  status: CampaignStatus;
  chapter: number;
  level: number;
  locationName: string;
  activeQuestCount: number;
  companionNames: string[];
  worldCondition?: string;
  playTimeSeconds: number;
  createdAt: string;
  updatedAt: string;
  lastPlayedAt: string;
  revision: number;
  endingTitle?: string;
}

/* ------------------------------------------------------------------ */
/* Skill checks                                                        */
/* ------------------------------------------------------------------ */

export interface SkillCheckSpec {
  skill?: string;
  attribute?: AttributeKey;
  difficulty: number;
  modifier?: number;
  reason?: string;
}

export interface SkillCheckResult {
  roll: number;
  attributeModifier: number;
  skillModifier: number;
  situationalModifier: number;
  total: number;
  difficulty: number;
  success: boolean;
  criticalSuccess: boolean;
  criticalFailure: boolean;
  skill?: string;
  attribute?: AttributeKey;
}

/* ------------------------------------------------------------------ */
/* Encounters & scenes                                                 */
/* ------------------------------------------------------------------ */

export type ChoiceTone = "kind" | "neutral" | "bold" | "cunning" | "hostile";

export interface EncounterOption {
  id: string;
  label: string;
  tone: ChoiceTone;
  description?: string;
  requires?: Requirement[];
  check?: SkillCheckSpec;
  successEffects: GameEffect[];
  failureEffects: GameEffect[];
  successText: string;
  failureText: string;
  /** What happens after the option resolves. */
  next?: "stay" | "end" | "combat" | "travel";
  combat?: CombatSetup;
  travelLocationId?: string;
  /** Quest objective this option progresses directly. */
  questObjective?: { questId: string; objectiveId: string };
}

export type EncounterKind =
  | "activity"
  | "travel"
  | "event"
  | "quest"
  | "classic"
  | "ending"
  | "location";

export interface EncounterBlueprint {
  id: string;
  kind: EncounterKind;
  title: string;
  locationId: string;
  npcId?: string;
  activityId?: string;
  questId?: string;
  chapter?: number;
  paragraphs: string[];
  scenePrompt: string;
  npcDialogue?: string;
  options: EncounterOption[];
  allowFreeText: boolean;
  source: "engine" | "ai";
  tags: string[];
}

export interface SceneResult {
  title: string;
  paragraphs: string[];
  outcome: "success" | "failure" | "neutral";
  check?: SkillCheckResult;
  effects: AppliedEffect[];
  combat?: CombatState;
  ended?: boolean;
}

export interface SceneState {
  id: string;
  blueprint: EncounterBlueprint;
  status: "presented" | "resolving" | "result" | "combat" | "ended";
  aiNarrated: boolean;
  result?: SceneResult;
  freeTextTurns?: {
    id: string;
    input: string;
    reply: string;
    suggestedOptionId?: string;
    createdAt: string;
  }[];
  createdAt: string;
}

/* ------------------------------------------------------------------ */
/* Combat                                                              */
/* ------------------------------------------------------------------ */

export type CombatSide = "party" | "enemy";

export type CombatBehavior =
  | "aggressive"
  | "defensive"
  | "cunning"
  | "support"
  | "erratic";

export interface CombatAbility {
  id: string;
  name: string;
  description: string;
  kind: "attack" | "heal" | "buff" | "debuff";
  damageMultiplier?: number;
  heal?: number;
  cooldown?: number;
  status?: string;
}

export interface Combatant {
  id: string;
  refId: string;
  name: string;
  side: CombatSide;
  level: number;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  damage: number;
  initiative: number;
  statuses: string[];
  abilities: string[];
  cooldowns: Record<string, number>;
  behavior: CombatBehavior;
  weaknesses: string[];
  resistances: string[];
  lootItemIds: string[];
  xp: number;
}

export interface CombatLogLine {
  id: string;
  round: number;
  text: string;
  tone: "party" | "enemy" | "neutral";
}

export type CombatActionId =
  | "attack"
  | "defend"
  | "dodge"
  | "ability"
  | "item"
  | "retreat"
  | "support"
  | "interact";

export interface CombatState {
  id: string;
  locationId: string;
  questId?: string;
  round: number;
  turnIndex: number;
  order: string[];
  combatants: Combatant[];
  status: "active" | "victory" | "defeat" | "fled";
  log: CombatLogLine[];
  environment: string;
  rewardXp: number;
  lootItemIds: string[];
  canRetreat: boolean;
  playerDefending: boolean;
  playerDodging: boolean;
}

export interface EnemySpec {
  archetypeId: string;
  nameOverride?: string;
  level?: number;
  isBoss?: boolean;
}

export interface CombatSetup {
  enemies: EnemySpec[];
  environment: string;
  canRetreat?: boolean;
  questId?: string;
}

/* ------------------------------------------------------------------ */
/* Travel                                                              */
/* ------------------------------------------------------------------ */

export interface TravelResult {
  from: string;
  to: string;
  hours: number;
  arrived: boolean;
  encounter?: EncounterBlueprint;
  events: string[];
  danger: number;
  suppliesUsed: number;
}

/* ------------------------------------------------------------------ */
/* Misc                                                                */
/* ------------------------------------------------------------------ */

export interface ToastMessage {
  id: string;
  title: string;
  detail?: string;
  tone: "info" | "success" | "warning" | "danger";
}

export interface UserSettings {
  aiEnabled: boolean;
  imageGenerationEnabled: boolean;
  textScale: "sm" | "md" | "lg";
  contrast: "normal" | "high";
  reducedMotion: boolean;
  dialogueSpeed: "slow" | "normal" | "fast" | "instant";
  textToSpeech: boolean;
  showHints: boolean;
  contentBoundaries: string;
  profileName: string;
}

export interface SaveSlotMeta {
  id: string;
  campaignId: string;
  campaignName: string;
  label: string;
  kind: "manual" | "checkpoint" | "backup" | "auto";
  createdAt: string;
  revision: number;
  day: number;
  locationName: string;
  chapter: number;
}

export interface SaveEnvelope {
  schemaVersion: number;
  revision: number;
  sessionId: string;
  savedAt: string;
  campaign: Campaign;
}

export interface CampaignIndexEntry {
  summary: CampaignSummary;
  savedAt: string;
}

export interface LocationActivity {
  id: string;
  label: string;
  description: string;
  kind:
    | "scene"
    | "shop"
    | "craft"
    | "rest"
    | "quests"
    | "travel"
    | "dice"
    | "training";
  icon: string;
  requires?: Requirement[];
  lockedReason?: string;
}

export interface EndingDefinition {
  id: string;
  title: string;
  description: string;
  kind: CampaignEnding["kind"];
  /** Higher priority endings are evaluated first when their conditions pass. */
  priority: number;
  condition: (campaign: Campaign) => boolean;
}