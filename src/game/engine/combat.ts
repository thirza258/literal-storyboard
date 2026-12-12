import type {
  Campaign,
  CombatActionId,
  Combatant,
  CombatSetup,
  CombatState,
  PlayerCharacter,
} from "../domain/types";
import { ABILITY_MAP, getAbility } from "../data/abilities";
import { CLASSES } from "../data/characterOptions";
import { DIFFICULTY_CONFIG } from "../data/characterOptions";
import { getEnemy } from "../data/enemies";
import { getItem } from "../data/items";
import {
  activeCompanions,
  checkCompanionDepartures,
  updateNpcSchedules,
} from "./companions";
import { addChronicle, addCodexEntry } from "./chronicle";
import { clamp, makeId } from "./core";
import { rollD20 } from "../random";
import {
  addItem,
  effectiveAttributes,
  effectiveMaxHp,
  equipmentBonuses,
  consumeItem,
} from "./inventory";
import { grantXp } from "./progression";
import { recordObjectiveProgress } from "./quests";
import { attributeModifier } from "./core";

const PLAYER_ID = "combatant_player";

function primaryAttribute(player: PlayerCharacter): number {
  const klass = CLASSES.find((item) => item.id === player.classId);
  const key = klass?.primary[0] ?? "strength";
  return attributeModifier(player.attributes[key]);
}

function makePlayerCombatant(campaign: Campaign): Combatant {
  const attributes = effectiveAttributes(campaign);
  const equipment = equipmentBonuses(campaign.inventory);
  const level = campaign.player.level;
  return {
    id: PLAYER_ID,
    refId: "player",
    name: campaign.player.name,
    side: "party",
    level,
    hp: Math.min(campaign.player.hp, effectiveMaxHp(campaign)),
    maxHp: effectiveMaxHp(campaign),
    attack: 2 + Math.floor(level / 2) + Math.max(0, attributeModifier(attributes.strength)) + equipment.attack,
    defense: 2 + Math.max(0, attributeModifier(attributes.dexterity)) + equipment.defense,
    damage: 4 + primaryAttribute(campaign.player) + equipment.damage,
    initiative: attributeModifier(attributes.dexterity) + equipment.initiative + rollD20(campaign.seed, campaign.rngCounter++, "combat:player:initiative"),
    statuses: [],
    abilities: campaign.player.abilities.filter((id) => Boolean(ABILITY_MAP[id])),
    cooldowns: {},
    behavior: "aggressive",
    weaknesses: [],
    resistances: [],
    lootItemIds: [],
    xp: 0,
  };
}

function makeCompanionCombatant(campaign: Campaign, npcId: string): Combatant | undefined {
  const npc = campaign.npcs.find((item) => item.id === npcId);
  if (!npc || !npc.alive) return undefined;
  const level = Math.max(1, npc.level);
  return {
    id: `combatant_${npc.id}`,
    refId: npc.id,
    name: npc.name,
    side: "party",
    level,
    hp: npc.maxHp,
    maxHp: npc.maxHp,
    attack: 2 + Math.floor(level / 2) + Math.max(0, attributeModifier(npc.attributes.strength)),
    defense: 2 + Math.max(0, attributeModifier(npc.attributes.dexterity)),
    damage: 4 + Math.max(
      attributeModifier(npc.attributes.strength),
      attributeModifier(npc.attributes.arcana),
      attributeModifier(npc.attributes.dexterity)
    ),
    initiative: attributeModifier(npc.attributes.dexterity) + rollD20(campaign.seed, campaign.rngCounter++, `combat:${npc.id}:initiative`),
    statuses: [],
    abilities: npc.abilities.filter((id) => Boolean(ABILITY_MAP[id])),
    cooldowns: {},
    behavior: npc.companion?.role === "support" || npc.companion?.role === "mage" ? "support" : "aggressive",
    weaknesses: [],
    resistances: [],
    lootItemIds: [],
    xp: 0,
  };
}

function makeEnemyCombatant(campaign: Campaign, spec: CombatSetup["enemies"][number], index: number): Combatant | undefined {
  const archetype = getEnemy(spec.archetypeId);
  if (!archetype) return undefined;
  const level = Math.max(1, spec.level ?? Math.max(1, campaign.player.level));
  const scaling = DIFFICULTY_CONFIG[campaign.difficulty].enemyScale;
  const levelFactor = 1 + (level - 1) * 0.22;
  const hp = Math.max(1, Math.round(archetype.baseHp * levelFactor * scaling));
  return {
    id: `combatant_enemy_${index}_${archetype.id}`,
    refId: archetype.id,
    name: spec.nameOverride ?? archetype.name,
    side: "enemy",
    level,
    hp,
    maxHp: hp,
    attack: archetype.attack + Math.floor((level - 1) / 2),
    defense: archetype.defense + Math.floor((level - 1) / 3),
    damage: Math.round(archetype.damage * (1 + (level - 1) * 0.08) * scaling),
    initiative: archetype.initiative + rollD20(campaign.seed, campaign.rngCounter++, `combat:${archetype.id}:${index}:initiative`),
    statuses: [],
    abilities: archetype.abilities,
    cooldowns: {},
    behavior: archetype.behavior,
    weaknesses: archetype.weaknesses,
    resistances: archetype.resistances,
    lootItemIds: archetype.lootTable.map((entry) => entry.itemId),
    xp: Math.round(archetype.xp * levelFactor * DIFFICULTY_CONFIG[campaign.difficulty].xpModifier),
  };
}

export function hasStatus(combatant: Combatant, status: string): boolean {
  return combatant.statuses.some((value) => value.split(":")[0] === status);
}

export function addStatus(combatant: Combatant, status: string, rounds = 2): void {
  const existing = combatant.statuses.find((value) => value.split(":")[0] === status);
  if (existing) {
    const current = Number(existing.split(":")[1] ?? 1);
    combatant.statuses = combatant.statuses.filter((value) => value !== existing);
    combatant.statuses.push(`${status}:${Math.max(current, rounds)}`);
  } else {
    combatant.statuses.push(`${status}:${rounds}`);
  }
}

function tickStatuses(combatant: Combatant): void {
  combatant.statuses = combatant.statuses
    .map((value) => {
      const [status, rounds] = value.split(":");
      const remaining = Number(rounds ?? 1) - 1;
      return remaining > 0 ? `${status}:${remaining}` : "";
    })
    .filter(Boolean);
  for (const key of Object.keys(combatant.cooldowns)) {
    combatant.cooldowns[key] = Math.max(0, combatant.cooldowns[key] - 1);
  }
}

function attackModifier(attacker: Combatant): number {
  let value = 0;
  if (hasStatus(attacker, "inspired")) value += 2;
  if (hasStatus(attacker, "blessed")) value += 1;
  if (hasStatus(attacker, "chilled")) value -= 2;
  if (hasStatus(attacker, "frightened")) value -= 2;
  if (hasStatus(attacker, "rattled")) value -= 1;
  return value;
}

function defenseValue(target: Combatant): number {
  let value = 10 + target.defense;
  if (hasStatus(target, "guarded")) value += 3;
  if (hasStatus(target, "warded")) value += 2;
  if (hasStatus(target, "shaded")) value += 2;
  if (hasStatus(target, "dodging")) value += 2;
  if (hasStatus(target, "distracted")) value -= 2;
  return value;
}

function log(combat: CombatState, text: string, tone: "party" | "enemy" | "neutral"): void {
  combat.log.push({ id: makeId("clog"), round: combat.round, text, tone });
  if (combat.log.length > 160) combat.log = combat.log.slice(-120);
}

interface AttackOutcome {
  hit: boolean;
  critical: boolean;
  roll: number;
  total: number;
  targetAc: number;
  damage: number;
}

function resolveAttack(
  campaign: Campaign,
  combat: CombatState,
  attacker: Combatant,
  target: Combatant,
  multiplier = 1,
  damageType = "steel",
  bonusDamage = 0
): AttackOutcome {
  const roll = rollD20(campaign.seed, campaign.rngCounter++, `${combat.id}:attack:${attacker.id}:${target.id}:${combat.round}`);
  const total = roll + attacker.attack + attackModifier(attacker);
  const targetAc = defenseValue(target);
  const critical = roll === 20;
  const hit = critical || (roll !== 1 && total >= targetAc);
  let damage = 0;

  if (hit) {
    const variance = (roll % 3);
    damage = Math.max(
      1,
      Math.round((attacker.damage + variance + bonusDamage) * multiplier - target.defense / 3)
    );
    if (target.weaknesses.includes(damageType)) damage = Math.round(damage * 1.5);
    if (target.resistances.includes(damageType)) damage = Math.round(damage * 0.6);
    if (hasStatus(target, "marked")) damage += 2;
    if (critical) damage *= 2;
    damage = Math.max(1, damage);
    target.hp = Math.max(0, target.hp - damage);
  }
  return { hit, critical, roll, total, targetAc, damage };
}

function livingCombatants(combat: CombatState, side?: "party" | "enemy"): Combatant[] {
  return combat.combatants.filter(
    (combatant) => combatant.hp > 0 && (!side || combatant.side === side)
  );
}

function currentCombatant(combat: CombatState): Combatant | undefined {
  const id = combat.order[combat.turnIndex];
  return combat.combatants.find((combatant) => combatant.id === id);
}

function nextTurn(combat: CombatState): void {
  const living = new Set(livingCombatants(combat).map((combatant) => combatant.id));
  let attempts = 0;
  do {
    combat.turnIndex += 1;
    if (combat.turnIndex >= combat.order.length) {
      combat.turnIndex = 0;
      combat.round += 1;
    }
    attempts += 1;
  } while (!living.has(combat.order[combat.turnIndex]) && attempts < combat.order.length * 3);
}

function syncPlayerHp(campaign: Campaign, combat: CombatState): void {
  const player = combat.combatants.find((combatant) => combatant.id === PLAYER_ID);
  if (player) campaign.player.hp = clamp(player.hp, 0, player.maxHp);
}

function chooseTarget(combat: CombatState, attacker: Combatant): Combatant | undefined {
  const opponents = livingCombatants(combat, "party");
  if (opponents.length === 0) return undefined;
  if (attacker.behavior === "cunning") {
    return [...opponents].sort((a, b) => a.hp - b.hp)[0];
  }
  if (attacker.behavior === "aggressive") {
    return [...opponents].sort((a, b) => b.attack - a.attack)[0];
  }
  return opponents[Math.floor(Math.abs(attacker.initiative) + combat.round) % opponents.length];
}

function heal(combat: CombatState, healer: Combatant, target: Combatant, amount: number, source: string): void {
  const healed = Math.min(target.maxHp - target.hp, amount);
  target.hp += healed;
  log(combat, `${healer.name} uses ${source} on ${target.name}, restoring ${healed} HP.`, healer.side === "party" ? "party" : "enemy");
}

function executeCombatAbility(
  campaign: Campaign,
  combat: CombatState,
  actor: Combatant,
  target: Combatant | undefined,
  abilityId: string
): void {
  const ability = getAbility(abilityId);
  if (!ability) return;
  if ((actor.cooldowns[abilityId] ?? 0) > 0) return;
  actor.cooldowns[abilityId] = ability.cooldown;
  const tone = actor.side === "party" ? "party" : "enemy";

  if (ability.kind === "attack" && target) {
    const outcome = resolveAttack(
      campaign,
      combat,
      actor,
      target,
      ability.damageMultiplier ?? 1.3,
      ability.damageType ?? "arcane"
    );
    const damageText = outcome.hit
      ? `${outcome.critical ? "A critical strike! " : ""}${target.name} takes ${outcome.damage} damage.`
      : `${target.name} evades.`;
    log(combat, `${actor.name} unleashes ${ability.name}. ${damageText}`, tone);
    if (ability.status && outcome.hit) addStatus(target, ability.status, 2);
  } else if (ability.kind === "heal") {
    const allies = livingCombatants(combat, actor.side);
    const mostWounded = allies.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0] ?? actor;
    heal(combat, actor, mostWounded, ability.heal ?? 15, ability.name);
  } else if (ability.kind === "buff") {
    addStatus(actor, ability.status ?? "blessed", 3);
    log(combat, `${actor.name} invokes ${ability.name} — ${ability.status ?? "blessed"}.`, tone);
  } else if (ability.kind === "debuff" && target) {
    addStatus(target, ability.status ?? "distracted", 2);
    log(combat, `${actor.name} uses ${ability.name} on ${target.name}.`, tone);
  }
}

function checkBattleEnd(campaign: Campaign, combat: CombatState): void {
  if (combat.status !== "active") return;
  const enemiesAlive = livingCombatants(combat, "enemy").length > 0;
  const partyAlive = livingCombatants(combat, "party").length > 0;
  if (!enemiesAlive) {
    completeVictory(campaign, combat);
  } else if (!partyAlive) {
    completeDefeat(campaign, combat);
  }
}

function completeVictory(campaign: Campaign, combat: CombatState): void {
  combat.status = "victory";
  const defeated = combat.combatants.filter((combatant) => combatant.side === "enemy");
  const xp = defeated.reduce((sum, enemy) => sum + enemy.xp, 0);
  grantXp(campaign, xp);
  combat.rewardXp = xp;
  const loot: string[] = [];
  for (const enemy of defeated) {
    const archetype = getEnemy(enemy.refId);
    if (!archetype) continue;
    for (const entry of archetype.lootTable) {
      const roll = rollD20(campaign.seed, campaign.rngCounter++, `loot:${combat.id}:${enemy.refId}:${entry.itemId}`);
      if (roll / 20 <= entry.chance) {
        const result = addItem(campaign, entry.itemId, entry.quantity);
        if (result.added) loot.push(entry.itemId);
        else log(combat, `There is no room to carry the ${getItem(entry.itemId)?.name ?? entry.itemId}.`, "neutral");
      }
    }
    recordObjectiveProgress(campaign, "defeat_enemy", enemy.refId, 1);
    addCodexEntry(campaign, {
      category: "creatures",
      title: archetype.name,
      summary: archetype.description,
      body: `${archetype.description} Weaknesses: ${archetype.weaknesses.join(", ") || "none known"}. Resistances: ${archetype.resistances.join(", ") || "none"}.`,
      relatedIds: [archetype.id],
    });
  }
  combat.lootItemIds = loot;
  for (const companion of campaign.npcs) {
    if (companion.companion?.recruited) {
      companion.companion.loyalty = clamp(companion.companion.loyalty + 2, 0, 100);
    }
  }
  syncPlayerHp(campaign, combat);
  campaign.player.conditions = campaign.player.conditions.filter((condition) => condition !== "Wounded");
  campaign.combat = combat;
  addChronicle(campaign, {
    category: "battle",
    title: "Victory",
    description: `The party won a battle at ${locationName(campaign, combat.locationId)}. ${loot.length ? `Recovered ${loot.map((id) => getItem(id)?.name ?? id).join(", ")}.` : "The field was bare."}`,
    importance: 3,
    relatedEntityIds: defeated.map((enemy) => enemy.refId),
    locationId: combat.locationId,
  });
  recordObjectiveProgress(campaign, "survive_event", "battle", 1);
  checkCompanionDepartures(campaign);
  updateNpcSchedules(campaign);
}

function completeDefeat(campaign: Campaign, combat: CombatState): void {
  combat.status = "defeat";
  syncPlayerHp(campaign, combat);
  campaign.player.hp = Math.max(1, Math.floor(effectiveMaxHp(campaign) * 0.3));
  const lostGold = Math.floor(campaign.inventory.gold * 0.15);
  campaign.inventory.gold -= lostGold;
  if (!campaign.player.conditions.includes("Wounded")) campaign.player.conditions.push("Wounded");
  campaign.flags.recoveredFromDefeat = true;

  const safeLocation =
    campaign.world.locations.find((location) => location.type === "temple" && location.discovered) ??
    campaign.world.locations.find((location) => location.type === "town" && location.discovered) ??
    campaign.world.locations.find((location) => location.type === "capital");
  if (safeLocation) {
    campaign.world.currentLocationId = safeLocation.id;
    safeLocation.discovered = true;
    safeLocation.visited = true;
  }

  for (const companion of campaign.npcs) {
    if (companion.companion?.recruited) {
      companion.companion.loyalty = clamp(companion.companion.loyalty - 4, 0, 100);
    }
  }
  addChronicle(campaign, {
    category: "battle",
    title: "Defeat",
    description: `The party fell at ${locationName(campaign, combat.locationId)}. ${lostGold > 0 ? `${lostGold} gold was lost in the retreat.` : "They woke with nothing but their lives."}`,
    importance: 4,
    locationId: combat.locationId,
  });
  recordObjectiveProgress(campaign, "survive_event", "defeat", 1);
  campaign.combat = combat;
  updateNpcSchedules(campaign);
}

function locationName(campaign: Campaign, locationId: string): string {
  return campaign.world.locations.find((location) => location.id === locationId)?.name ?? "the road";
}

function automateTurns(campaign: Campaign): void {
  const combat = campaign.combat;
  if (!combat || combat.status !== "active") return;
  let guard = 0;
  while (combat.status === "active" && guard < 200) {
    guard += 1;
    const actor = currentCombatant(combat);
    if (!actor) break;
    if (actor.hp <= 0) {
      nextTurn(combat);
      continue;
    }
    if (actor.id === PLAYER_ID) break;

    tickStatuses(actor);
    if (actor.side === "enemy") {
      takeEnemyTurn(campaign, combat, actor);
    } else {
      takeCompanionTurn(campaign, combat, actor);
    }
    checkBattleEnd(campaign, combat);
    if (combat.status !== "active") break;
    nextTurn(combat);
  }
}

function takeEnemyTurn(campaign: Campaign, combat: CombatState, enemy: Combatant): void {
  const target = chooseTarget(combat, enemy);
  if (!target) return;
  const availableAbilities = enemy.abilities.filter((id) => (enemy.cooldowns[id] ?? 0) <= 0 && ABILITY_MAP[id]);
  const allies = livingCombatants(combat, "enemy");
  const woundedAlly = [...allies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  const healAbility = availableAbilities.find((id) => ABILITY_MAP[id].kind === "heal");
  const buffAbility = availableAbilities.find((id) => ABILITY_MAP[id].kind === "buff");
  const debuffAbility = availableAbilities.find((id) => ABILITY_MAP[id].kind === "debuff");
  const attackAbility = availableAbilities.find((id) => ABILITY_MAP[id].kind === "attack");

  if (enemy.behavior === "support" && healAbility && woundedAlly && woundedAlly.hp < woundedAlly.maxHp * 0.6) {
    executeCombatAbility(campaign, combat, enemy, woundedAlly, healAbility);
    return;
  }
  if (enemy.behavior === "defensive" && buffAbility && !hasStatus(enemy, "warded")) {
    executeCombatAbility(campaign, combat, enemy, enemy, buffAbility);
    return;
  }
  if (enemy.behavior === "cunning" && debuffAbility && combat.round % 2 === 0) {
    executeCombatAbility(campaign, combat, enemy, target, debuffAbility);
    return;
  }
  if (attackAbility && (enemy.behavior === "aggressive" || combat.round % 3 === 0)) {
    executeCombatAbility(campaign, combat, enemy, target, attackAbility);
  } else {
    const outcome = resolveAttack(campaign, combat, enemy, target);
    log(
      combat,
      outcome.hit
        ? `${enemy.name} strikes ${target.name} for ${outcome.damage} damage.`
        : `${enemy.name} attacks ${target.name} and misses.`,
      "enemy"
    );
  }
  syncPlayerHp(campaign, combat);
}

function takeCompanionTurn(campaign: Campaign, combat: CombatState, companion: Combatant): void {
  const allies = livingCombatants(combat, "party");
  const enemies = livingCombatants(combat, "enemy");
  if (enemies.length === 0) return;
  const mostWounded = [...allies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  const available = companion.abilities.filter((id) => (companion.cooldowns[id] ?? 0) <= 0 && ABILITY_MAP[id]);
  const healAbility = available.find((id) => ABILITY_MAP[id].kind === "heal");
  const buffAbility = available.find((id) => ABILITY_MAP[id].kind === "buff");
  const attackAbility = available.find((id) => ABILITY_MAP[id].kind === "attack");
  const target = [...enemies].sort((a, b) => a.hp - b.hp)[0];

  if (companion.behavior === "support" && healAbility && mostWounded && mostWounded.hp < mostWounded.maxHp * 0.65) {
    executeCombatAbility(campaign, combat, companion, mostWounded, healAbility);
  } else if (buffAbility && combat.round % 3 === 0) {
    executeCombatAbility(campaign, combat, companion, companion, buffAbility);
  } else if (attackAbility) {
    executeCombatAbility(campaign, combat, companion, target, attackAbility);
  } else {
    const outcome = resolveAttack(campaign, combat, companion, target);
    log(
      combat,
      outcome.hit
        ? `${companion.name} hits ${target.name} for ${outcome.damage} damage.`
        : `${companion.name} misses ${target.name}.`,
      "party"
    );
  }
  syncPlayerHp(campaign, combat);
}

export function startCombat(campaign: Campaign, setup: CombatSetup): CombatState | undefined {
  if (campaign.combat?.status === "active") return campaign.combat;
  const combatants: Combatant[] = [makePlayerCombatant(campaign)];
  for (const npc of activeCompanions(campaign)) {
    const combatant = makeCompanionCombatant(campaign, npc.id);
    if (combatant) combatants.push(combatant);
  }
  setup.enemies.forEach((spec, index) => {
    const enemy = makeEnemyCombatant(campaign, spec, index);
    if (enemy) combatants.push(enemy);
  });
  if (!combatants.some((combatant) => combatant.side === "enemy")) return undefined;

  const order = [...combatants]
    .sort((a, b) => b.initiative - a.initiative || a.id.localeCompare(b.id))
    .map((combatant) => combatant.id);

  const combat: CombatState = {
    id: makeId("combat"),
    locationId: campaign.world.currentLocationId,
    questId: setup.questId,
    round: 1,
    turnIndex: 0,
    order,
    combatants,
    status: "active",
    log: [],
    environment: setup.environment,
    rewardXp: 0,
    lootItemIds: [],
    canRetreat: setup.canRetreat ?? true,
    playerDefending: false,
    playerDodging: false,
  };
  campaign.combat = combat;
  log(combat, `Battle begins at ${locationName(campaign, combat.locationId)}. ${setup.environment}`, "neutral");
  for (const enemy of combatants.filter((combatant) => combatant.side === "enemy")) {
    const archetype = getEnemy(enemy.refId);
    if (archetype) {
      addCodexEntry(campaign, {
        category: "creatures",
        title: archetype.name,
        summary: archetype.description,
        body: `${archetype.description} Weaknesses: ${archetype.weaknesses.join(", ") || "none known"}.`,
        relatedIds: [archetype.id],
      });
    }
  }
  addChronicle(campaign, {
    category: "battle",
    title: "Battle joined",
    description: `The party engaged ${setup.enemies.map((enemy) => getEnemy(enemy.archetypeId)?.name ?? enemy.archetypeId).join(", ")}.`,
    importance: 2,
    locationId: combat.locationId,
  });
  for (const npc of campaign.npcs) {
    if (npc.companion?.active) npc.activity = "fighting";
  }
  automateTurns(campaign);
  checkBattleEnd(campaign, combat);
  return combat;
}

export interface PlayerCombatAction {
  action: CombatActionId;
  targetId?: string;
  abilityId?: string;
  itemId?: string;
}

export function performPlayerCombatAction(
  campaign: Campaign,
  action: PlayerCombatAction
): { success: boolean; message: string } {
  const combat = campaign.combat;
  if (!combat || combat.status !== "active") return { success: false, message: "No battle is in progress." };
  const actor = currentCombatant(combat);
  if (!actor || actor.id !== PLAYER_ID) return { success: false, message: "It is not your turn." };
  tickStatuses(actor);
  const target = action.targetId
    ? combat.combatants.find((combatant) => combatant.id === action.targetId && combatant.hp > 0)
    : chooseTarget(combat, actor);
  const enemies = livingCombatants(combat, "enemy");
  const allies = livingCombatants(combat, "party");
  let message: string;

  switch (action.action) {
    case "attack": {
      if (!target || target.side === "party") return { success: false, message: "Choose an enemy." };
      const outcome = resolveAttack(campaign, combat, actor, target);
      message = outcome.hit
        ? `${outcome.critical ? "Critical hit! " : ""}You strike ${target.name} for ${outcome.damage} damage.`
        : `You miss ${target.name}.`;
      log(combat, message, "party");
      break;
    }
    case "defend": {
      addStatus(actor, "guarded", 2);
      combat.playerDefending = true;
      message = "You raise your guard.";
      log(combat, message, "party");
      break;
    }
    case "dodge": {
      addStatus(actor, "dodging", 1);
      combat.playerDodging = true;
      message = "You prepare to slip the next blow.";
      log(combat, message, "party");
      break;
    }
    case "ability": {
      const abilityId = action.abilityId;
      if (!abilityId || !actor.abilities.includes(abilityId)) return { success: false, message: "That ability is not available." };
      if ((actor.cooldowns[abilityId] ?? 0) > 0) return { success: false, message: "That ability is still recovering." };
      const ability = getAbility(abilityId);
      if (ability?.kind === "attack" && (!target || target.side === "party")) return { success: false, message: "Choose an enemy." };
      executeCombatAbility(campaign, combat, actor, target, abilityId);
      message = `${ability?.name ?? "Ability"} used.`;
      break;
    }
    case "item": {
      if (!action.itemId) return { success: false, message: "Choose an item." };
      const item = getItem(action.itemId);
      if (!item || item.category !== "consumable") return { success: false, message: "That item cannot be used in battle." };
      const result = consumeItem(campaign, action.itemId);
      if (!result.success) return result;
      const playerCombatant = combat.combatants.find((combatant) => combatant.id === PLAYER_ID);
      if (playerCombatant) {
        playerCombatant.hp = campaign.player.hp;
        playerCombatant.maxHp = effectiveMaxHp(campaign);
      }
      message = result.message;
      log(combat, message, "party");
      break;
    }
    case "support": {
      const ally = action.targetId
        ? allies.find((combatant) => combatant.id === action.targetId)
        : allies.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (!ally) return { success: false, message: "No ally to support." };
      addStatus(ally, "blessed", 3);
      message = `You steady ${ally.name}.`;
      log(combat, message, "party");
      break;
    }
    case "retreat": {
      if (!combat.canRetreat) return { success: false, message: "There is nowhere to retreat." };
      const check = rollD20(campaign.seed, campaign.rngCounter++, `retreat:${combat.id}:${combat.round}`);
      const modifier = Math.max(0, attributeModifier(campaign.player.attributes.dexterity));
      if (check + modifier >= 12) {
        combat.status = "fled";
        message = "You break away from the fight.";
        log(combat, message, "party");
        addChronicle(campaign, {
          category: "battle",
          title: "Retreat",
          description: "The party withdrew from an unwinnable fight.",
          importance: 2,
          locationId: combat.locationId,
        });
        syncPlayerHp(campaign, combat);
        return { success: true, message };
      }
      message = "You fail to break away — the enemy presses the advantage.";
      log(combat, message, "enemy");
      const enemy = enemies[0];
      if (enemy) {
        const outcome = resolveAttack(campaign, combat, enemy, actor);
        if (outcome.hit) log(combat, `${enemy.name} hits you for ${outcome.damage} damage.`, "enemy");
      }
      break;
    }
    case "interact": {
      const environment = combat.environment.toLowerCase();
      if (environment.includes("pillar") || environment.includes("ruin")) {
        addStatus(actor, "guarded", 2);
        if (target) target.hp = Math.max(0, target.hp - 3);
        message = "You pull a loose stone free. Dust and debris stagger the enemy.";
      } else if (environment.includes("forest") || environment.includes("wood")) {
        addStatus(actor, "shaded", 2);
        message = "You use the undergrowth for cover.";
      } else if (environment.includes("fire") || environment.includes("forge")) {
        if (target) target.hp = Math.max(0, target.hp - 6);
        message = "You tip a brazier toward the enemy.";
      } else {
        addStatus(actor, "inspired", 2);
        message = "You take in the terrain and find an opening.";
      }
      log(combat, message, "party");
      break;
    }
    default:
      return { success: false, message: "Unknown combat action." };
  }

  syncPlayerHp(campaign, combat);
  checkBattleEnd(campaign, combat);
  if (combat.status === "active") {
    nextTurn(combat);
    automateTurns(campaign);
    checkBattleEnd(campaign, combat);
  }
  return { success: true, message };
}

export function playerCombatant(combat: CombatState): Combatant | undefined {
  return combat.combatants.find((combatant) => combatant.id === PLAYER_ID);
}

export function currentTurnCombatant(combat: CombatState): Combatant | undefined {
  return currentCombatant(combat);
}

export function clearCombat(campaign: Campaign): void {
  if (campaign.combat && campaign.combat.status === "active") return;
  campaign.combat = null;
  updateNpcSchedules(campaign);
}

export function battleStatusLabel(status: CombatState["status"]): string {
  switch (status) {
    case "victory": return "Victory";
    case "defeat": return "Defeat";
    case "fled": return "Retreated";
    default: return "Battle";
  }
}