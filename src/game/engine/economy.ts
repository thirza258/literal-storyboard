import type { Campaign, Shop } from "../domain/types";
import { getItem } from "../data/items";
import {
  addGold,
  addItem,
  countItem,
  hasItem,
  merchantPrice,
  removeItem,
  sellPrice,
  spendGold,
} from "./inventory";
import { makeId } from "./core";

export function shopAtLocation(campaign: Campaign, locationId: string): Shop | undefined {
  return campaign.world.shops.find((shop) => shop.locationId === locationId);
}

export interface TradeResult {
  success: boolean;
  message: string;
}

function shopReputation(campaign: Campaign, shop: Shop): number {
  const location = campaign.world.locations.find((item) => item.id === shop.locationId);
  const faction = campaign.factions.find((item) => item.id === location?.controllingFactionId);
  return faction?.playerReputation ?? 0;
}

export function buyFromShop(campaign: Campaign, shopId: string, itemId: string): TradeResult {
  const shop = campaign.world.shops.find((item) => item.id === shopId);
  if (!shop) return { success: false, message: "That merchant is not here." };
  const stockEntry = shop.stock.find((entry) => entry.itemId === itemId);
  if (!stockEntry || stockEntry.quantity <= 0) return { success: false, message: "That item is out of stock." };
  const item = getItem(itemId);
  if (!item) return { success: false, message: "Unknown item." };

  const price = stockEntry.price;
  if (campaign.inventory.gold < price) return { success: false, message: "You cannot afford that." };

  // Validate capacity before mutating anything, so a failed trade is atomic.
  const probe = { ...campaign.inventory, entries: campaign.inventory.entries.map((entry) => ({ ...entry })) };
  const probeCampaign = { ...campaign, inventory: probe };
  const added = addItem(probeCampaign, itemId, 1);
  if (!added.added) return { success: false, message: added.reason ?? "You cannot carry that." };

  spendGold(campaign, price);
  stockEntry.quantity -= 1;
  addItem(campaign, itemId, 1);
  return { success: true, message: `Bought ${item.name} for ${price} gold.` };
}

export function sellToShop(campaign: Campaign, shopId: string, itemId: string): TradeResult {
  const shop = campaign.world.shops.find((item) => item.id === shopId);
  if (!shop) return { success: false, message: "That merchant is not here." };
  const item = getItem(itemId);
  if (!item) return { success: false, message: "Unknown item." };
  if (!hasItem(campaign.inventory, itemId)) return { success: false, message: "You do not have that item." };
  if (item.category === "quest" || item.category === "artifact") {
    return { success: false, message: "This is too important to sell." };
  }
  const equipped = Object.values(campaign.inventory.equipment).includes(itemId);
  if (equipped && countItem(campaign.inventory, itemId) <= 1) {
    return { success: false, message: "Unequip that item before selling it." };
  }

  const price = sellPrice(item, campaign);
  if (!removeItem(campaign, itemId, 1)) return { success: false, message: "You do not have that item." };
  addGold(campaign, price);
  const existing = shop.stock.find((entry) => entry.itemId === itemId);
  if (existing) {
    existing.quantity += 1;
    existing.price = merchantPrice(item, campaign, shopReputation(campaign, shop));
  } else {
    shop.stock.push({
      itemId,
      quantity: 1,
      price: merchantPrice(item, campaign, shopReputation(campaign, shop)),
    });
  }
  return { success: true, message: `Sold ${item.name} for ${price} gold.` };
}

export function restockShop(campaign: Campaign, shop: Shop): void {
  const location = campaign.world.locations.find((item) => item.id === shop.locationId);
  if (!location) return;
  for (const entry of shop.stock) {
    if (entry.quantity <= 0) entry.quantity = 1;
  }
}

export function generateStockFor(campaign: Campaign, locationId: string): Shop | undefined {
  const location = campaign.world.locations.find((item) => item.id === locationId);
  if (!location) return undefined;
  const stock = campaign.world.shops.find((shop) => shop.locationId === locationId);
  return stock;
}

export function makeShopId(locationId: string): string {
  return `${makeId("shop")}_${locationId.slice(-6)}`;
}