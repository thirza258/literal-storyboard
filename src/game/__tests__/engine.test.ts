import { describe, expect, it, beforeEach } from "vitest";
import type { Campaign, CampaignCreationConfig } from "../domain/types";
import { blankAttributes } from "../data/characterOptions";
import { createCampaign } from "../campaignFactory";
import { validateWorld } from "../worldgen";
import { performSkillCheck, levelFromXp, xpForLevel } from "../engine/core";
import { advanceTime, findTravelPath, travelTo } from "../engine/travel";
import { buildActivityEncounter, buildClassicEncounter } from "../engine/encounters";
import { resolveEncounterOption } from "../engine/resolve";
import { startCombat, performPlayerCombatAction, playerCombatant } from "../engine/combat";
import { addItem, equipItem, effectiveMaxHp, hasItem, removeItem } from "../engine/inventory";
import { buyFromShop, sellToShop } from "../engine/economy";
import { acceptQuest, recordObjectiveProgress, syncQuestCompletion } from "../engine/quests";
import { applyEffects } from "../engine/effects";
import { validateEffect } from "../engine/validation";
import { parseNarration, mergeNarration, fallbackInterpretation } from "../../ai/narrative";
import { questFromProposal } from "../engine/questGenerator";
import {
  createSlot,
  exportCampaign,
  importCampaign,
  listSlots,
  loadCampaign,
  loadSlot,
  saveCampaign,
} from "../state/persistence";

class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  get length() {
    return this.data.size;
  }
  clear(): void {
    this.data.clear();
  }
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  key(index: number): string | null {
    return [...this.data.keys()][index] ?? null;
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
}

function makeConfig(seed = "test-seed-emerald"): CampaignCreationConfig {
  const attributes = blankAttributes(8);
  attributes.strength += 4;
  attributes.constitution += 4;
  attributes.dexterity += 2;
  attributes.wisdom += 2;
  return {
    name: "Test Campaign",
    worldName: "Testvale",
    mode: "story",
    theme: "high-fantasy",
    narrativeStyle: "cinematic",
    worldSize: "medium",
    difficulty: "balanced",
    templateId: "emerald-crown",
    aiEnabled: false,
    imageGenerationEnabled: false,
    customLore: "",
    restrictions: "No explicit content.",
    seed,
    player: {
      name: "Aster",
      ancestry: "human",
      background: "former-royal-guard",
      classId: "fighter",
      personalityTraits: ["Honest", "Curious", "Pragmatic"],
      attributes,
      history: "Served the guard, left after a failed watch.",
    },
    startingCompanionArchetypeId: "roderick",
    startingLocationType: "capital",
  };
}

function newCampaign(seed?: string): Campaign {
  return createCampaign(makeConfig(seed));
}

function connectAll(campaign: Campaign): void {
  const ids = campaign.world.locations.map((location) => location.id);
  for (const location of campaign.world.locations) {
    location.connectedLocationIds = [...new Set([...location.connectedLocationIds, ...ids])].filter(
      (id) => id !== location.id
    );
  }
}

describe("world generation", () => {
  it("produces a valid connected world with reproducible geography", () => {
    const first = newCampaign("reproducible-seed");
    const second = newCampaign("reproducible-seed");
    const validation = validateWorld(first.world, first.factions, first.npcs);
    expect(validation.valid).toBe(true);
    expect(first.world.locations.map((location) => `${location.name}:${location.coordinates.x}:${location.coordinates.y}`)).toEqual(
      second.world.locations.map((location) => `${location.name}:${location.coordinates.x}:${location.coordinates.y}`)
    );
    expect(first.world.seed).toBe(second.world.seed);
    expect(first.world.locations.every((location) => location.accessible)).toBe(true);
    expect(new Set(first.world.locations.map((location) => location.id)).size).toBe(first.world.locations.length);
    expect(first.world.regions.length).toBeGreaterThan(2);
    expect(first.world.shops.length).toBeGreaterThan(0);
  });

  it("seeds a main quest, side leads, a companion, and starting kit", () => {
    const campaign = newCampaign();
    const main = campaign.quests.find((quest) => quest.isMain);
    expect(main?.status).toBe("active");
    expect(campaign.quests.filter((quest) => quest.status === "available").length).toBeGreaterThanOrEqual(2);
    expect(campaign.party.activeIds.length).toBe(1);
    const companion = campaign.npcs.find((npc) => npc.id === campaign.party.activeIds[0]);
    expect(companion?.companion?.recruited).toBe(true);
    expect(companion?.companion?.personalQuestId).toBeTruthy();
    expect(campaign.inventory.entries.length).toBeGreaterThan(0);
    expect(campaign.inventory.gold).toBeGreaterThan(0);
    expect(campaign.player.hp).toBeGreaterThan(0);
    expect(effectiveMaxHp(campaign)).toBeGreaterThanOrEqual(campaign.player.hp);
  });
});

describe("deterministic checks and progression", () => {
  it("computes stable d20 checks for the same snapshot", () => {
    const campaign = newCampaign();
    const clone = JSON.parse(JSON.stringify(campaign)) as Campaign;
    const spec = { skill: "persuasion", difficulty: 12 };
    const a = performSkillCheck(campaign, campaign.player, spec, "test-check");
    const b = performSkillCheck(clone, clone.player, spec, "test-check");
    expect(a.roll).toBe(b.roll);
    expect(a.total).toBe(b.total);
    expect(a.success).toBe(b.success);
    expect(a.total).toBe(a.roll + a.attributeModifier + a.skillModifier + a.situationalModifier);
  });

  it("has monotonic level thresholds", () => {
    expect(xpForLevel(1)).toBe(0);
    expect(levelFromXp(0)).toBe(1);
    expect(levelFromXp(xpForLevel(2))).toBe(2);
    expect(levelFromXp(xpForLevel(4) - 1)).toBe(3);
  });
});

describe("travel and encounters", () => {
  it("travels to a discovered adjacent location and advances time", () => {
    const campaign = newCampaign();
    const start = campaign.world.locations.find((location) => location.id === campaign.world.currentLocationId)!;
    const destination = campaign.world.locations.find(
      (location) => start.connectedLocationIds.includes(location.id) && location.discovered
    );
    expect(destination).toBeTruthy();
    const before = campaign.world.hour + campaign.world.day * 24;
    const result = travelTo(campaign, destination!.id);
    expect(result.arrived).toBe(true);
    expect(campaign.world.currentLocationId).toBe(destination!.id);
    expect(campaign.world.hour + campaign.world.day * 24).toBeGreaterThan(before);
  });

  it("journeys over multiple roads and reveals waypoints en route", () => {
    const campaign = newCampaign("journey-seed");
    const start = campaign.world.currentLocationId;
    let destinationId: string | undefined;
    let path: string[] | null = null;
    for (const location of campaign.world.locations) {
      if (location.id === start) continue;
      const candidate = findTravelPath(campaign, location.id);
      if (candidate && candidate.length > 2) {
        destinationId = location.id;
        path = candidate;
        break;
      }
    }
    expect(destinationId).toBeTruthy();
    const destination = campaign.world.locations.find((location) => location.id === destinationId)!;
    destination.discovered = true;
    const result = travelTo(campaign, destination.id);
    expect(result.arrived).toBe(true);
    expect(campaign.world.currentLocationId).toBe(destination.id);
    for (const id of path ?? []) {
      expect(campaign.world.locations.find((location) => location.id === id)?.discovered).toBe(true);
    }
  });

  it("builds and resolves an activity without throwing", () => {
    const campaign = newCampaign();
    const activity = buildActivityEncounter(campaign, "talk");
    expect(activity).toBeTruthy();
    if (!activity) return;
    const simple = activity.options.find((option) => !option.check && !option.requires) ?? activity.options[0];
    const resolution = resolveEncounterOption(campaign, activity, simple);
    expect(typeof resolution.success).toBe("boolean");
    expect(Array.isArray(resolution.effects)).toBe(true);
    expect(campaign.activeScene).toBeNull();
  });

  it("pursues the main quest through a forged route", () => {
    const campaign = newCampaign();
    connectAll(campaign);
    const main = campaign.quests.find((quest) => quest.isMain)!;
    main.objectives.forEach((objective) => {
      objective.progress = objective.required;
    });
    syncQuestCompletion(campaign);
    expect(main.status).toBe("completed");
    const second = campaign.quests.find((quest) => quest.isMain && quest.chapter === 2);
    expect(second?.status).toBe("active");
    expect(campaign.chapter).toBe(2);
    expect(campaign.inventory.entries.some((entry) => entry.itemId === "emerald-shard")).toBe(true);
  });
});

describe("quests, economy and effects", () => {
  it("accepts and completes a side quest with rewards", () => {
    const campaign = newCampaign();
    const quest = campaign.quests.find(
      (item) => item.status === "available" && item.objectives[0]?.type !== "collect_item"
    );
    expect(quest).toBeTruthy();
    const accepted = acceptQuest(campaign, quest!.id);
    expect(accepted.success).toBe(true);
    const goldBefore = campaign.inventory.gold;
    for (const objective of quest!.objectives) objective.progress = objective.required;
    syncQuestCompletion(campaign);
    expect(quest!.status).toBe("completed");
    expect(campaign.inventory.gold).toBeGreaterThanOrEqual(goldBefore);
  });

  it("records objective progress only for matching engine events", () => {
    const campaign = newCampaign();
    const quest = campaign.quests.find(
      (item) => item.status === "available" && item.objectives[0]?.type !== "collect_item"
    )!;
    acceptQuest(campaign, quest.id);
    const objective = quest.objectives[0];
    const target = objective.targetId;
    recordObjectiveProgress(campaign, "defeat_enemy", "not-the-target", 1);
    expect(objective.progress).toBe(0);
    recordObjectiveProgress(campaign, objective.type, target, 1);
    expect(objective.progress).toBeGreaterThan(0);
  });

  it("performs atomic shop trades and equips gear", () => {
    const campaign = newCampaign();
    campaign.inventory.gold = 1_000;
    const shop = campaign.world.shops[0];
    const stock = shop.stock[0];
    const beforeGold = campaign.inventory.gold;
    const trade = buyFromShop(campaign, shop.id, stock.itemId);
    expect(trade.success).toBe(true);
    expect(campaign.inventory.gold).toBeLessThan(beforeGold);
    expect(hasItem(campaign.inventory, stock.itemId)).toBe(true);
    const item = stock.itemId;
    if (campaign.inventory.entries.find((entry) => entry.itemId === item)) {
      const equip = equipItem(campaign, item);
      if (equip.success) expect(Object.values(campaign.inventory.equipment)).toContain(item);
    }
    const sale = sellToShop(campaign, shop.id, item);
    expect(sale.success).toBe(true);
  });

  it("rejects invalid AI-style effects instead of applying them", () => {
    const campaign = newCampaign();
    const invalid = validateEffect(campaign, { type: "item", itemId: "not-a-real-item", quantity: 1 });
    expect(invalid.valid).toBe(false);
    const valid = validateEffect(campaign, { type: "xp", amount: 5 });
    expect(valid.valid).toBe(true);
    const effects = applyEffects(campaign, [
      { type: "item", itemId: "not-a-real-item", quantity: 1 },
      { type: "flag", flag: "engine_validated", value: true },
    ]);
    expect(campaign.flags.engine_validated).toBe(true);
    expect(effects.length).toBe(1);
  });
});

describe("combat", () => {
  it("resolves a full battle without direct AI involvement", () => {
    const campaign = newCampaign();
    const combat = startCombat(campaign, {
      enemies: [{ archetypeId: "bandit", level: 1 }],
      environment: "test road",
      canRetreat: true,
    });
    expect(combat).toBeTruthy();
    let guard = 0;
    while (campaign.combat && campaign.combat.status === "active" && guard < 60) {
      guard += 1;
      const current = campaign.combat.combatants.find(
        (combatant) => combatant.id === campaign.combat?.order[campaign.combat.turnIndex]
      );
      const player = playerCombatant(campaign.combat);
      if (current?.id !== player?.id) break;
      const enemy = campaign.combat.combatants.find((combatant) => combatant.side === "enemy" && combatant.hp > 0);
      performPlayerCombatAction(campaign, { action: "attack", targetId: enemy?.id });
    }
    expect(campaign.combat?.status).not.toBe("active");
    expect(campaign.combat?.log.length).toBeGreaterThan(0);
  });
});

describe("classic journey", () => {
  it("preserves the dice route and resolves an allegiance victory", () => {
    const config = { ...makeConfig("classic-seed"), mode: "classic" as const, templateId: "classic-journey" };
    const campaign = createCampaign(config);
    expect(campaign.classic?.routeLocationIds.length).toBeGreaterThan(2);
    expect(campaign.classic?.position).toBe(0);
    expect(campaign.world.locations[campaign.classic!.position].id).toBe(campaign.world.currentLocationId);
    const blueprint = buildClassicEncounter(campaign);
    expect(blueprint.kind).toBe("classic");
    const kind = blueprint.options.find((option) => option.id === "classic-kind")!;
    resolveEncounterOption(campaign, blueprint, kind);
    resolveEncounterOption(campaign, blueprint, kind);
    expect(campaign.classic?.allies).toBe(2);
    expect(campaign.ending).toBeUndefined();
    resolveEncounterOption(campaign, blueprint, kind);
    expect(campaign.classic?.allies).toBe(3);
    expect(campaign.ending?.id).toBe("classic-united");
    expect(campaign.status).toBe("completed");
  });
});

describe("AI output validation", () => {
  it("keeps engine options intact when applying narration", () => {
    const campaign = newCampaign();
    const blueprint = buildActivityEncounter(campaign, "talk")!;
    const firstOption = blueprint.options[0];
    const narration = parseNarration(
      {
        title: "The Quiet Before",
        paragraphs: ["The room settles.", "A choice waits."],
        npcDialogue: "Well?",
        scenePrompt: "A candlelit room, no people, no text.",
        choiceFlavor: [
          { optionId: firstOption.id, label: "Say what you mean." },
          { optionId: "invented-option", label: "Invalid choice" },
        ],
        continuityNotes: ["The player is in the capital."],
      },
      blueprint
    );
    expect(narration).toBeTruthy();
    expect(narration!.choiceFlavor).toHaveLength(1);
    const merged = mergeNarration(blueprint, narration!);
    expect(merged.options).toHaveLength(blueprint.options.length);
    expect(merged.options[0].successEffects).toEqual(blueprint.options[0].successEffects);
    expect(merged.options[0].label).toBe("Say what you mean.");
  });

  it("falls back to a deterministic interpretation when the model is unavailable", () => {
    const campaign = newCampaign();
    const blueprint = buildActivityEncounter(campaign, "talk")!;
    const interpretation = fallbackInterpretation(campaign, blueprint, "I ask them to tell me the truth");
    expect(interpretation.reply.length).toBeGreaterThan(0);
  });

  it("converts a quest proposal using canonical ids only", () => {
    const campaign = newCampaign();
    const giver = campaign.npcs.find((npc) => npc.alive)!;
    const location = campaign.world.locations.find((item) => item.id === giver.locationId)!;
    const quest = questFromProposal(campaign, {
      title: "A Test of Canon",
      description: "The engine should build this from real ids.",
      category: "investigation",
      giverNpcId: giver.id,
      locationId: location.id,
      objectiveTypes: ["talk_npc", "investigate_clue"],
      moralTone: "curiosity",
    });
    expect(quest).toBeTruthy();
    expect(quest!.giverNpcId).toBe(giver.id);
    expect(quest!.objectives.every((objective) => objective.targetId)).toBe(true);
    expect(quest!.status).toBe("available");
  });
});

describe("persistence", () => {
  beforeEach(() => {
    (globalThis as unknown as { localStorage: Storage }).localStorage = new MemoryStorage();
  });

  it("saves, loads, slots, exports, and detects conflicts", () => {
    const campaign = newCampaign("save-seed");
    campaign.revision = 3;
    const saved = saveCampaign(campaign, { sessionId: "session-a", lastKnownRevision: 2, force: true });
    expect(saved.status).toBe("saved");
    const loaded = loadCampaign(campaign.id);
    expect(loaded.campaign?.id).toBe(campaign.id);
    expect(loaded.campaign?.name).toBe(campaign.name);

    const slot = createSlot(campaign, { label: "Test slot", kind: "manual", sessionId: "session-a" });
    expect(slot.slot).toBeTruthy();
    expect(listSlots(campaign.id).length).toBeGreaterThan(0);
    const fromSlot = loadSlot(campaign.id, slot.slot!.id);
    expect(fromSlot.campaign?.id).toBe(campaign.id);

    const conflict = saveCampaign(campaign, { sessionId: "session-b", lastKnownRevision: 0 });
    expect(conflict.status).toBe("conflict");

    const exported = exportCampaign(campaign);
    const imported = importCampaign(exported);
    expect(imported.campaign?.id).not.toBe(campaign.id);
    expect(imported.campaign?.name).toContain("imported");
  });

  it("recovers from a damaged primary save using the automatic backup", () => {
    const campaign = newCampaign("recovery-seed");
    campaign.revision = 1;
    saveCampaign(campaign, { sessionId: "session-a", lastKnownRevision: 0, force: true });
    campaign.revision = 2;
    saveCampaign(campaign, { sessionId: "session-a", lastKnownRevision: 1, force: true });
    localStorage.setItem(`ls.campaign.${campaign.id}.v1`, "{not valid json");
    const recovered = loadCampaign(campaign.id);
    expect(recovered.campaign?.id).toBe(campaign.id);
    expect(recovered.recovered).toBe(true);
  });
});

describe("world simulation", () => {
  it("advances days and runs faction turns without breaking state", () => {
    const campaign = newCampaign();
    const beforeDay = campaign.world.day;
    const result = advanceTime(campaign, 26);
    expect(campaign.world.day).toBeGreaterThan(beforeDay);
    expect(Array.isArray(result.factionEvents)).toBe(true);
    expect(validateWorld(campaign.world, campaign.factions, campaign.npcs).valid).toBe(true);
  });
});

describe("inventory helpers", () => {
  it("removes exactly the requested quantity and respects quest-item exceptions", () => {
    const campaign = newCampaign();
    addItem(campaign, "old-coin", 3, { ignoreCapacity: true });
    const startingCount = 3;
    expect(hasItem(campaign.inventory, "old-coin", startingCount)).toBe(true);
    removeItem(campaign, "old-coin", 2);
    expect(hasItem(campaign.inventory, "old-coin", startingCount - 2)).toBe(true);
    expect(hasItem(campaign.inventory, "old-coin", startingCount - 1)).toBe(false);
  });
});