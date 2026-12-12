import type {
  Campaign,
  CampaignIndexEntry,
  CampaignSummary,
  SaveEnvelope,
  SaveSlotMeta,
} from "../domain/types";
import { summarizeCampaign } from "../campaignFactory";

export const CURRENT_SCHEMA_VERSION = 1;
const INDEX_KEY = "ls.campaign.index.v1";
const CAMPAIGN_KEY = (id: string) => `ls.campaign.${id}.v1`;
const SLOT_KEY = (id: string) => `ls.slots.${id}.v1`;

function storage(): Storage | undefined {
  try {
    return typeof localStorage !== "undefined" ? localStorage : undefined;
  } catch {
    return undefined;
  }
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = storage()?.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): { ok: boolean; error?: string } {
  try {
    const store = storage();
    if (!store) return { ok: false, error: "Browser storage is unavailable." };
    store.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? `Could not save: ${error.message}`
          : "Could not save the campaign.",
    };
  }
}

function isSummary(value: unknown): value is CampaignSummary {
  if (!value || typeof value !== "object") return false;
  const summary = value as Record<string, unknown>;
  return (
    typeof summary.id === "string" &&
    typeof summary.name === "string" &&
    typeof summary.worldName === "string" &&
    typeof summary.updatedAt === "string" &&
    typeof summary.lastPlayedAt === "string"
  );
}

export function loadIndex(): CampaignIndexEntry[] {
  const raw = readJson<unknown>(INDEX_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((entry): entry is CampaignIndexEntry => {
      if (!entry || typeof entry !== "object") return false;
      return isSummary((entry as CampaignIndexEntry).summary);
    })
    .sort((a, b) => b.summary.lastPlayedAt.localeCompare(a.summary.lastPlayedAt));
}

export function saveIndex(entries: CampaignIndexEntry[]): void {
  writeJson(INDEX_KEY, entries);
}

export function upsertIndex(campaign: Campaign): CampaignIndexEntry[] {
  const entries = loadIndex().filter((entry) => entry.summary.id !== campaign.id);
  entries.unshift({
    summary: summarizeCampaign(campaign),
    savedAt: new Date().toISOString(),
  });
  const sorted = entries.sort((a, b) => b.summary.lastPlayedAt.localeCompare(a.summary.lastPlayedAt));
  saveIndex(sorted);
  return sorted;
}

export function removeFromIndex(campaignId: string): CampaignIndexEntry[] {
  const entries = loadIndex().filter((entry) => entry.summary.id !== campaignId);
  saveIndex(entries);
  return entries;
}

function isCampaignLike(value: unknown): value is Campaign {
  if (!value || typeof value !== "object") return false;
  const campaign = value as Record<string, unknown>;
  return (
    typeof campaign.id === "string" &&
    typeof campaign.name === "string" &&
    typeof campaign.schemaVersion === "number" &&
    Boolean(campaign.player) &&
    Boolean(campaign.world) &&
    Array.isArray(campaign.factions) &&
    Array.isArray(campaign.npcs) &&
    Array.isArray(campaign.quests) &&
    Boolean(campaign.inventory) &&
    Array.isArray(campaign.chronicle) &&
    Array.isArray(campaign.codex)
  );
}

/** Migrates older snapshots and fills fields introduced after the save was made. */
export function migrateCampaign(raw: unknown): Campaign | null {
  if (!isCampaignLike(raw)) return null;
  const campaign = raw as Campaign;
  if (campaign.schemaVersion > CURRENT_SCHEMA_VERSION) return null;
  campaign.schemaVersion = CURRENT_SCHEMA_VERSION;
  campaign.activeScene = campaign.activeScene ?? null;
  campaign.combat = campaign.combat ?? null;
  campaign.dialogueHistory = Array.isArray(campaign.dialogueHistory) ? campaign.dialogueHistory : [];
  campaign.assets = Array.isArray(campaign.assets) ? campaign.assets : [];
  campaign.diagnostics = Array.isArray(campaign.diagnostics) ? campaign.diagnostics : [];
  campaign.achievements = Array.isArray(campaign.achievements) ? campaign.achievements : [];
  campaign.flags = campaign.flags ?? {};
  campaign.party = campaign.party ?? { activeIds: [], reserveIds: [], maxActive: 3 };
  campaign.party.maxActive = 3;
  campaign.world.shops = Array.isArray(campaign.world.shops) ? campaign.world.shops : [];
  campaign.world.rumors = Array.isArray(campaign.world.rumors) ? campaign.world.rumors : [];
  campaign.world.history = Array.isArray(campaign.world.history) ? campaign.world.history : [];
  campaign.inventory.equipment = campaign.inventory.equipment ?? {};
  campaign.inventory.entries = Array.isArray(campaign.inventory.entries) ? campaign.inventory.entries : [];
  campaign.player.progression = campaign.player.progression ?? {
    unspentAttributePoints: 0,
    unspentSkillPoints: 0,
    milestones: [],
  };
  for (const npc of campaign.npcs) {
    npc.memories = Array.isArray(npc.memories) ? npc.memories : [];
    npc.revealedSecrets = Array.isArray(npc.revealedSecrets) ? npc.revealedSecrets : [];
  }
  for (const quest of campaign.quests) {
    quest.journal = Array.isArray(quest.journal) ? quest.journal : [];
    quest.hints = Array.isArray(quest.hints) ? quest.hints : [];
    quest.rewards = Array.isArray(quest.rewards) ? quest.rewards : [];
    quest.failureConditions = Array.isArray(quest.failureConditions) ? quest.failureConditions : [];
  }
  campaign.revision = Number.isFinite(campaign.revision) ? campaign.revision : 0;
  campaign.rngCounter = Number.isFinite(campaign.rngCounter) ? campaign.rngCounter : 0;
  campaign.playTimeSeconds = Number.isFinite(campaign.playTimeSeconds) ? campaign.playTimeSeconds : 0;
  return campaign;
}

export interface SaveResult {
  status: "saved" | "conflict" | "error";
  envelope?: SaveEnvelope;
  error?: string;
  stored?: SaveEnvelope;
}

export interface SaveOptions {
  sessionId: string;
  lastKnownRevision: number;
  force?: boolean;
}

function readEnvelope(campaignId: string): { envelope?: SaveEnvelope; error?: string } {
  const raw = storage()?.getItem(CAMPAIGN_KEY(campaignId));
  if (!raw) return {};
  try {
    const envelope = JSON.parse(raw) as SaveEnvelope;
    if (!envelope || typeof envelope !== "object" || !isCampaignLike(envelope.campaign)) {
      return { error: "The save file is damaged." };
    }
    return { envelope };
  } catch {
    return { error: "The save file is not valid JSON." };
  }
}

function readSlotIndex(campaignId: string): SaveSlotMeta[] {
  const raw = readJson<unknown>(SLOT_KEY(campaignId), []);
  return Array.isArray(raw)
    ? (raw.filter((slot) => slot && typeof (slot as SaveSlotMeta).id === "string") as SaveSlotMeta[])
    : [];
}

function writeSlotIndex(campaignId: string, slots: SaveSlotMeta[]): void {
  writeJson(SLOT_KEY(campaignId), slots);
}

interface SlotContent {
  meta: SaveSlotMeta;
  envelope: SaveEnvelope;
}

function readSlots(campaignId: string): SlotContent[] {
  return readJson<SlotContent[]>(`${SLOT_KEY(campaignId)}.content`, []);
}

function writeSlots(campaignId: string, slots: SlotContent[]): void {
  writeJson(`${SLOT_KEY(campaignId)}.content`, slots);
}

export function saveCampaign(campaign: Campaign, options: SaveOptions): SaveResult {
  const stored = readEnvelope(campaign.id);
  if (
    !options.force &&
    stored.envelope &&
    stored.envelope.sessionId !== options.sessionId &&
    stored.envelope.revision !== options.lastKnownRevision
  ) {
    return { status: "conflict", stored: stored.envelope };
  }
  campaign.updatedAt = new Date().toISOString();
  campaign.schemaVersion = CURRENT_SCHEMA_VERSION;
  const envelope: SaveEnvelope = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    revision: campaign.revision,
    sessionId: options.sessionId,
    savedAt: new Date().toISOString(),
    campaign,
  };
  const result = writeJson(CAMPAIGN_KEY(campaign.id), envelope);
  if (!result.ok) return { status: "error", error: result.error };

  // Keep a rolling automatic backup of the previous envelope.
  if (stored.envelope) {
    const existing = readSlots(campaign.id).filter((slot) => slot.meta.kind !== "backup");
    const backups = readSlots(campaign.id).filter((slot) => slot.meta.kind === "backup");
    const backup: SlotContent = {
      meta: {
        id: `backup_${Date.now().toString(36)}`,
        campaignId: campaign.id,
        campaignName: stored.envelope.campaign.name,
        label: "Automatic backup",
        kind: "backup",
        createdAt: stored.envelope.savedAt,
        revision: stored.envelope.revision,
        day: stored.envelope.campaign.world?.day ?? 1,
        locationName:
          stored.envelope.campaign.world?.locations.find(
            (location) => location.id === stored.envelope?.campaign.world.currentLocationId
          )?.name ?? "the road",
        chapter: stored.envelope.campaign.chapter ?? 1,
      },
      envelope: stored.envelope,
    };
    writeSlots(campaign.id, [...existing.slice(0, 8), ...backups.slice(-3), backup]);
  }

  upsertIndex(campaign);
  return { status: "saved", envelope };
}

export interface LoadResult {
  campaign?: Campaign;
  error?: string;
  recovered?: boolean;
  envelope?: SaveEnvelope;
}

export function loadCampaign(campaignId: string): LoadResult {
  const primary = readEnvelope(campaignId);
  if (primary.envelope) {
    const migrated = migrateCampaign(primary.envelope.campaign);
    if (migrated) {
      return { campaign: migrated, envelope: { ...primary.envelope, campaign: migrated } };
    }
  }

  // Recovery path: try automatic backups newest-first, then manual slots.
  const slots = readSlots(campaignId)
    .filter((slot) => slot.meta.kind === "backup")
    .sort((a, b) => b.envelope.savedAt.localeCompare(a.envelope.savedAt));
  for (const slot of slots) {
    const migrated = migrateCampaign(slot.envelope.campaign);
    if (migrated) {
      return {
        campaign: migrated,
        recovered: true,
        envelope: { ...slot.envelope, campaign: migrated },
      };
    }
  }
  for (const slot of readSlots(campaignId)) {
    if (slot.meta.kind === "backup") continue;
    const migrated = migrateCampaign(slot.envelope.campaign);
    if (migrated) {
      return {
        campaign: migrated,
        recovered: true,
        envelope: { ...slot.envelope, campaign: migrated },
      };
    }
  }
  return {
    error:
      primary.error ??
      "No valid save could be found for this campaign. A backup may have been overwritten.",
  };
}

export function createSlot(
  campaign: Campaign,
  options: { label: string; kind: SaveSlotMeta["kind"]; sessionId: string }
): { slot?: SaveSlotMeta; error?: string } {
  const location = campaign.world.locations.find(
    (item) => item.id === campaign.world.currentLocationId
  );
  const envelope: SaveEnvelope = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    revision: campaign.revision,
    sessionId: options.sessionId,
    savedAt: new Date().toISOString(),
    campaign,
  };
  const meta: SaveSlotMeta = {
    id: `slot_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    campaignId: campaign.id,
    campaignName: campaign.name,
    label: options.label.slice(0, 80) || "Manual save",
    kind: options.kind,
    createdAt: envelope.savedAt,
    revision: campaign.revision,
    day: campaign.world.day,
    locationName: location?.name ?? "the road",
    chapter: campaign.chapter,
  };
  const slots = readSlots(campaign.id);
  const manual = slots.filter((slot) => slot.meta.kind !== "backup");
  const backups = slots.filter((slot) => slot.meta.kind === "backup");
  const nextManual = [ ...manual, { meta, envelope } ]
    .sort((a, b) => b.meta.createdAt.localeCompare(a.meta.createdAt))
    .slice(0, 10);
  const keptBackups = backups.slice(-4);
  writeSlots(campaign.id, [...nextManual, ...keptBackups]);
  writeSlotIndex(campaign.id, [...nextManual, ...keptBackups].map((slot) => slot.meta));
  return { slot: meta };
}

export function listSlots(campaignId: string): SaveSlotMeta[] {
  // Metadata can be rebuilt from content if the index was interrupted.
  const slots = readSlots(campaignId);
  if (slots.length > 0) return slots.map((slot) => slot.meta);
  return readSlotIndex(campaignId);
}

export function loadSlot(campaignId: string, slotId: string): LoadResult {
  const slot = readSlots(campaignId).find((item) => item.meta.id === slotId);
  if (!slot) return { error: "That save slot no longer exists." };
  const migrated = migrateCampaign(slot.envelope.campaign);
  if (!migrated) return { error: "That save slot is damaged or from a newer version." };
  return { campaign: migrated, envelope: { ...slot.envelope, campaign: migrated } };
}

export function deleteSlot(campaignId: string, slotId: string): void {
  const slots = readSlots(campaignId).filter((slot) => slot.meta.id !== slotId);
  writeSlots(campaignId, slots);
  writeSlotIndex(campaignId, slots.map((slot) => slot.meta));
}

export function deleteCampaignData(campaignId: string): void {
  try {
    const store = storage();
    store?.removeItem(CAMPAIGN_KEY(campaignId));
    store?.removeItem(SLOT_KEY(campaignId));
    store?.removeItem(`${SLOT_KEY(campaignId)}.content`);
  } catch {
    /* best-effort */
  }
  removeFromIndex(campaignId);
}

export function exportCampaign(campaign: Campaign): string {
  const envelope: SaveEnvelope = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    revision: campaign.revision,
    sessionId: "export",
    savedAt: new Date().toISOString(),
    campaign,
  };
  return JSON.stringify(envelope, null, 2);
}

export function importCampaign(text: string): { campaign?: Campaign; error?: string } {
  try {
    const parsed = JSON.parse(text) as unknown;
    const candidate =
      parsed && typeof parsed === "object" && "campaign" in parsed
        ? (parsed as SaveEnvelope).campaign
        : parsed;
    const campaign = migrateCampaign(candidate);
    if (!campaign) return { error: "That file is not a valid Literal Storyboard campaign." };
    // Import as a new campaign id so it cannot overwrite an existing save.
    campaign.id = `campaign_imported_${Date.now().toString(36)}`;
    campaign.name = `${campaign.name} (imported)`;
    campaign.revision = 0;
    campaign.lastPlayedAt = new Date().toISOString();
    campaign.updatedAt = campaign.lastPlayedAt;
    campaign.assets = [];
    return { campaign };
  } catch {
    return { error: "The file could not be read as JSON." };
  }
}

export function downloadJson(filename: string, text: string): void {
  if (typeof document === "undefined") return;
  const blob = new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function storageEstimate(): { used: number; available: boolean } {
  let used = 0;
  try {
    const store = storage();
    if (!store) return { used: 0, available: false };
    for (let index = 0; index < store.length; index++) {
      const key = store.key(index);
      if (!key) continue;
      used += (store.getItem(key)?.length ?? 0) * 2;
    }
    return { used, available: true };
  } catch {
    return { used: 0, available: false };
  }
}