import type { AppliedEffect, Campaign, Reward } from "../domain/types";
import { addGold, addItem, clampPlayerHp } from "./inventory";
import { grantXp } from "./progression";
import { clamp } from "./core";

export function applyReward(campaign: Campaign, reward: Reward): AppliedEffect {
  switch (reward.type) {
    case "xp": {
      const amount = reward.amount ?? 0;
      grantXp(campaign, amount);
      return { effect: "xp", label: `+${amount} XP`, tone: "gain" };
    }
    case "gold": {
      const amount = reward.amount ?? 0;
      addGold(campaign, amount);
      return { effect: "gold", label: `+${amount} gold`, tone: "gain" };
    }
    case "item": {
      if (!reward.itemId) return { effect: "item", label: "An empty reward", tone: "neutral" };
      const result = addItem(campaign, reward.itemId, reward.amount ?? 1);
      return result.added
        ? { effect: "item", label: `Received ${reward.description ?? reward.itemId}`, tone: "gain" }
        : { effect: "item", label: `Could not carry ${reward.itemId}`, tone: "loss" };
    }
    case "reputation": {
      const faction = campaign.factions.find((item) => item.id === reward.targetId);
      if (!faction) return { effect: "reputation", label: "Unknown faction", tone: "neutral" };
      faction.playerReputation = clamp(faction.playerReputation + (reward.amount ?? 0), -100, 100);
      const delta = reward.amount ?? 0;
      return {
        effect: "reputation",
        label: `${delta >= 0 ? "+" : ""}${delta} reputation with ${faction.name}`,
        tone: delta >= 0 ? "gain" : "loss",
      };
    }
    case "relationship": {
      const npc = campaign.npcs.find((item) => item.id === reward.targetId);
      if (!npc) return { effect: "relationship", label: "No one to thank", tone: "neutral" };
      npc.relationship.trust = clamp(npc.relationship.trust + (reward.amount ?? 0), -100, 100);
      return {
        effect: "relationship",
        label: `${npc.name}'s trust ${(reward.amount ?? 0) >= 0 ? "rises" : "falls"}`,
        tone: (reward.amount ?? 0) >= 0 ? "gain" : "loss",
      };
    }
    case "flag": {
      if (reward.targetId) campaign.flags[reward.targetId] = true;
      return { effect: "flag", label: reward.description ?? "A new chapter opens", tone: "neutral" };
    }
    case "unlock": {
      if (reward.targetId) campaign.flags[reward.targetId] = true;
      return { effect: "unlock", label: reward.description ?? "Something new is available", tone: "neutral" };
    }
    case "heal": {
      campaign.player.hp += reward.amount ?? 0;
      clampPlayerHp(campaign);
      return { effect: "heal", label: `Recovered ${reward.amount ?? 0} HP`, tone: "gain" };
    }
    default:
      return { effect: "flag", label: "Reward", tone: "neutral" };
  }
}

export function applyRewards(campaign: Campaign, rewards: Reward[]): AppliedEffect[] {
  return rewards.map((reward) => applyReward(campaign, reward));
}