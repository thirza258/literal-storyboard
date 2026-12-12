import type {
  Attributes,
  Campaign,
  EquipmentSlot,
  Inventory,
  ItemDef,
  LocationType,
} from "../domain/types";
import { getItem } from "../data/items";
import { meetsAllRequirements } from "./requirements";
import { attributeModifier, clamp } from "./core";

export interface EquipmentBonuses {
  attack: number;
  defense: number;
  damage: number;
  initiative: number;
  maxHp: number;
  attributes: Partial<Attributes>;
  skills: Record<string, number>;
}

export function emptyEquipmentBonuses(): EquipmentBonuses {
  return { attack: 0, defense: 0, damage: 0, initiative: 0, maxHp: 0, attributes: {}, skills: {} };
}

export function countItem(inventory: Inventory, itemId: string): number {
  return inventory.entries
    .filter((entry) => entry.itemId === itemId)
    .reduce((sum, entry) => sum + entry.quantity, 0);
}

export function hasItem(inventory: Inventory, itemId: string, quantity = 1): boolean {
  return countItem(inventory, itemId) >= quantity;
}

export function inventoryWeight(inventory: Inventory): number {
  return inventory.entries.reduce((sum, entry) => {
    const item = getItem(entry.itemId);
    return sum + (item?.weight ?? 0) * entry.quantity;
  }, 0);
}

export function carryingCapacity(campaign: Campaign): number {
  return 30 + campaign.player.attributes.strength * 5;
}

export interface AddItemResult {
  added: boolean;
  quantity: number;
  reason?: string;
}

export function addItem(
  campaign: Campaign,
  itemId: string,
  quantity = 1,
  options: { ignoreCapacity?: boolean } = {}
): AddItemResult {
  const item = getItem(itemId);
  if (!item) return { added: false, quantity: 0, reason: "Unknown item" };
  if (quantity <= 0) return { added: false, quantity: 0, reason: "Nothing to add" };

  const isQuestItem = item.category === "quest" || item.category === "artifact";
  if (!options.ignoreCapacity && !isQuestItem) {
    const weight = item.weight * quantity;
    if (inventoryWeight(campaign.inventory) + weight > carryingCapacity(campaign)) {
      return { added: false, quantity: 0, reason: "You cannot carry any more" };
    }
  }

  let remaining = quantity;
  for (const entry of campaign.inventory.entries) {
    if (entry.itemId !== itemId || remaining <= 0) continue;
    const room = Math.max(0, item.stackLimit - entry.quantity);
    const take = Math.min(room, remaining);
    entry.quantity += take;
    remaining -= take;
  }
  while (remaining > 0) {
    const take = Math.min(remaining, item.stackLimit);
    campaign.inventory.entries.push({ itemId, quantity: take });
    remaining -= take;
  }
  return { added: true, quantity };
}

export function removeItem(campaign: Campaign, itemId: string, quantity = 1): boolean {
  if (!hasItem(campaign.inventory, itemId, quantity)) return false;
  let remaining = quantity;
  for (let i = campaign.inventory.entries.length - 1; i >= 0 && remaining > 0; i--) {
    const entry = campaign.inventory.entries[i];
    if (entry.itemId !== itemId) continue;
    const take = Math.min(entry.quantity, remaining);
    entry.quantity -= take;
    remaining -= take;
    if (entry.quantity <= 0) campaign.inventory.entries.splice(i, 1);
  }
  return true;
}

export function equippedItems(inventory: Inventory): ItemDef[] {
  return Object.values(inventory.equipment)
    .map((itemId) => (itemId ? getItem(itemId) : undefined))
    .filter((item): item is ItemDef => Boolean(item));
}

export function equipmentBonuses(inventory: Inventory): EquipmentBonuses {
  const bonuses = emptyEquipmentBonuses();
  for (const item of equippedItems(inventory)) {
    const effects = item.effects;
    if (!effects) continue;
    bonuses.attack += effects.attack ?? 0;
    bonuses.defense += effects.defense ?? 0;
    bonuses.damage += effects.damage ?? 0;
    bonuses.initiative += effects.initiative ?? 0;
    bonuses.maxHp += effects.maxHp ?? 0;
    for (const [key, value] of Object.entries(effects.attribute ?? {})) {
      const attribute = key as keyof Attributes;
      bonuses.attributes[attribute] = (bonuses.attributes[attribute] ?? 0) + (value ?? 0);
    }
    for (const [key, value] of Object.entries(effects.skills ?? {})) {
      bonuses.skills[key] = (bonuses.skills[key] ?? 0) + (value ?? 0);
    }
  }
  return bonuses;
}

export function effectiveAttributes(campaign: Campaign): Attributes {
  const bonuses = equipmentBonuses(campaign.inventory);
  const result = { ...campaign.player.attributes };
  for (const [key, value] of Object.entries(bonuses.attributes) as [keyof Attributes, number][]) {
    result[key] += value;
  }
  return result;
}

export function effectiveMaxHp(campaign: Campaign): number {
  return campaign.player.maxHp + equipmentBonuses(campaign.inventory).maxHp;
}

export function effectiveSkill(campaign: Campaign, skillId: string): number {
  return (campaign.player.skills[skillId] ?? 0) + (equipmentBonuses(campaign.inventory).skills[skillId] ?? 0);
}

export interface EquipResult {
  success: boolean;
  message: string;
}

export function equipItem(campaign: Campaign, itemId: string): EquipResult {
  const item = getItem(itemId);
  if (!item) return { success: false, message: "That item does not exist." };
  if (!hasItem(campaign.inventory, itemId)) return { success: false, message: "You do not have that item." };
  const slot = item.slot;
  if (!slot) return { success: false, message: `${item.name} cannot be equipped.` };
  const requirements = meetsAllRequirements(campaign, item.requirements);
  if (!requirements.met) {
    return {
      success: false,
      message: `You do not meet the requirements: ${requirements.unmet.map((r) => r.reason).join(", ")}.`,
    };
  }
  campaign.inventory.equipment[slot] = itemId;
  clampPlayerHp(campaign);
  return { success: true, message: `${item.name} equipped.` };
}

export function unequipItem(campaign: Campaign, slot: EquipmentSlot): EquipResult {
  if (!campaign.inventory.equipment[slot]) return { success: false, message: "That slot is already empty." };
  const item = getItem(campaign.inventory.equipment[slot]!);
  delete campaign.inventory.equipment[slot];
  clampPlayerHp(campaign);
  return { success: true, message: `${item?.name ?? "Item"} unequipped.` };
}

export function clampPlayerHp(campaign: Campaign): void {
  campaign.player.hp = clamp(campaign.player.hp, 0, effectiveMaxHp(campaign));
}

export interface UseItemResult {
  success: boolean;
  message: string;
}

export function consumeItem(campaign: Campaign, itemId: string): UseItemResult {
  const item = getItem(itemId);
  if (!item) return { success: false, message: "That item does not exist." };
  if (item.category !== "consumable") return { success: false, message: `${item.name} is not consumable.` };
  if (!hasItem(campaign.inventory, itemId)) return { success: false, message: "You do not have that item." };

  const effects = item.effects ?? {};
  if (effects.maxHp) {
    campaign.player.maxHp += effects.maxHp;
    campaign.player.hp += effects.maxHp;
  }
  if (effects.heal) campaign.player.hp += effects.heal;
  clampPlayerHp(campaign);
  removeItem(campaign, itemId, 1);
  return { success: true, message: `Used ${item.name}.` };
}

export function addGold(campaign: Campaign, amount: number): void {
  campaign.inventory.gold = Math.max(0, campaign.inventory.gold + amount);
}

export function spendGold(campaign: Campaign, amount: number): boolean {
  if (campaign.inventory.gold < amount) return false;
  campaign.inventory.gold -= amount;
  return true;
}

export function merchantPrice(item: ItemDef, campaign: Campaign, factionReputation = 0): number {
  const charisma = attributeModifier(effectiveAttributes(campaign).charisma);
  const reputationDiscount = clamp(-factionReputation / 200, -0.1, 0.2);
  const multiplier = clamp(1 - charisma * 0.015 - reputationDiscount, 0.7, 1.4);
  return Math.max(1, Math.round(item.value * multiplier));
}

export function sellPrice(item: ItemDef, campaign: Campaign): number {
  const charisma = attributeModifier(effectiveAttributes(campaign).charisma);
  return Math.max(1, Math.round(item.value * 0.45 * (1 + charisma * 0.02)));
}

export function canUseAtLocation(item: ItemDef, locationType: LocationType): boolean {
  return item.soldAt?.includes(locationType) ?? false;
}

export function removeEquippedItemIfMissing(campaign: Campaign): void {
  for (const slot of Object.keys(campaign.inventory.equipment) as EquipmentSlot[]) {
    const itemId = campaign.inventory.equipment[slot];
    if (itemId && !hasItem(campaign.inventory, itemId)) delete campaign.inventory.equipment[slot];
  }
  clampPlayerHp(campaign);
}