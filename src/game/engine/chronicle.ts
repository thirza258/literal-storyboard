import type {
  Campaign,
  ChronicleCategory,
  ChronicleEntry,
  CodexCategory,
  CodexEntry,
} from "../domain/types";
import { makeId, slugify } from "./core";

export interface ChronicleInput {
  category: ChronicleCategory;
  title: string;
  description: string;
  participants?: string[];
  locationId?: string;
  consequences?: string;
  relatedEntityIds?: string[];
  importance?: number;
}

export function addChronicle(campaign: Campaign, input: ChronicleInput): ChronicleEntry {
  const location = campaign.world.locations.find((item) => item.id === (input.locationId ?? campaign.world.currentLocationId));
  const entry: ChronicleEntry = {
    id: makeId("chron"),
    day: campaign.world.day,
    hour: campaign.world.hour,
    category: input.category,
    title: input.title,
    description: input.description,
    participants: input.participants ?? [campaign.player.name],
    locationId: input.locationId ?? campaign.world.currentLocationId,
    consequences: input.consequences ?? (location ? `At ${location.name}.` : undefined),
    relatedEntityIds: input.relatedEntityIds ?? [],
    importance: input.importance ?? 2,
    createdAt: new Date().toISOString(),
  };
  campaign.chronicle.push(entry);
  // Keep the chronicle bounded; old entries are summarised rather than dropped
  // silently from the player's view (the UI shows the most recent 300).
  if (campaign.chronicle.length > 400) {
    campaign.chronicle = campaign.chronicle
      .sort((a, b) => b.importance - a.importance)
      .slice(0, 320)
      .sort((a, b) => a.day - b.day || a.hour - b.hour);
  }
  return entry;
}

export interface CodexInput {
  category: CodexCategory;
  title: string;
  summary: string;
  body: string;
  relatedIds?: string[];
  hidden?: boolean;
  tags?: string[];
}

export function addCodexEntry(campaign: Campaign, input: CodexInput): CodexEntry {
  const id = `codex_${input.category}_${slugify(input.title)}`;
  const existing = campaign.codex.find((entry) => entry.id === id);
  if (existing) {
    if (existing.hidden && input.hidden !== true) {
      existing.hidden = false;
      existing.discoveredAt = new Date().toISOString();
    }
    if (input.body && input.body.length > existing.body.length) existing.body = input.body;
    return existing;
  }
  const entry: CodexEntry = {
    id,
    category: input.category,
    title: input.title,
    summary: input.summary,
    body: input.body,
    relatedIds: input.relatedIds ?? [],
    discoveredAt: new Date().toISOString(),
    hidden: input.hidden ?? false,
    tags: input.tags ?? [],
  };
  campaign.codex.push(entry);
  return entry;
}

export function revealCodexEntry(campaign: Campaign, id: string): boolean {
  const entry = campaign.codex.find((item) => item.id === id);
  if (!entry || !entry.hidden) return false;
  entry.hidden = false;
  entry.discoveredAt = new Date().toISOString();
  return true;
}

export function visibleCodex(campaign: Campaign): CodexEntry[] {
  return campaign.codex.filter((entry) => !entry.hidden);
}