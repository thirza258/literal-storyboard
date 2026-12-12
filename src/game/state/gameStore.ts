import { create } from "zustand";
import type {
  Campaign,
  CampaignCreationConfig,
  CampaignIndexEntry,
  EncounterBlueprint,
  SceneState,
  ToastMessage,
  UserSettings,
} from "../domain/types";
import { ACHIEVEMENTS, evaluateAchievements } from "../data/achievements";
import { RECIPE_MAP } from "../data/recipes";
import { createCampaign as buildCampaign, createSeededRngFor, previewAttributes, summarizeCampaign } from "../campaignFactory";
import { getLocationActivities } from "../engine/activities";
import { getItem } from "../data/items";
import { npcPortrait, playerPortrait, sceneImage } from "../../ai/assets";
import { narrativeDirector } from "../../ai/director";
import { fallbackSummary, type FreeTextInterpretation } from "../../ai/narrative";
import { buildActivityEncounter, buildClassicEncounter, buildQuestEncounter } from "../engine/encounters";
import { clearCombat, performPlayerCombatAction, type PlayerCombatAction } from "../engine/combat";
import { activeCompanions, checkCompanionDepartures, meetNpc, setCompanionActive } from "../engine/companions";
import { makeId, clamp, levelFromXp } from "../engine/core";
import { craft, type CraftResult } from "../engine/crafting";
import { buyFromShop, sellToShop, type TradeResult } from "../engine/economy";
import { addCodexEntry } from "../engine/chronicle";
import { consumeItem, equipItem, unequipItem } from "../engine/inventory";
import { allocateAttribute, allocateSkill } from "../engine/progression";
import {
  abandonQuest as abandonQuestEngine,
  acceptQuest as acceptQuestEngine,
  createSideQuests,
  getPursuitObjective,
  getQuestTargetLocationId,
  questById,
  recordObjectiveProgress,
  syncQuestCompletion,
  trackQuest as trackQuestEngine,
} from "../engine/quests";
import { resolveEncounterOption } from "../engine/resolve";
import { restAtCurrentLocation, travelTo } from "../engine/travel";
import {
  createSlot,
  deleteCampaignData,
  deleteSlot,
  downloadJson,
  exportCampaign,
  importCampaign,
  listSlots,
  loadCampaign,
  loadIndex,
  loadSlot,
  saveCampaign,
  type SaveResult,
} from "../state/persistence";

const SETTINGS_KEY = "ls.settings.v1";

export const DEFAULT_SETTINGS: UserSettings = {
  aiEnabled: true,
  imageGenerationEnabled: true,
  textScale: "md",
  contrast: "normal",
  reducedMotion: false,
  dialogueSpeed: "normal",
  textToSpeech: false,
  showHints: true,
  contentBoundaries: "",
  profileName: "Traveller",
};

export function loadUserSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<UserSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function saveUserSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* best-effort */
  }
}

const SESSION_ID = makeId("session");
let sceneAbort: AbortController | null = null;
let artAbort: AbortController | null = null;
let commitsSinceCheckpoint = 0;

export type SaveStatus = "idle" | "saving" | "saved" | "error" | "conflict";

interface QuestSnapshot {
  id: string;
  title: string;
  status: Campaign["quests"][number]["status"];
}

export interface GameStore {
  hydrated: boolean;
  library: CampaignIndexEntry[];
  campaign: Campaign | null;
  settings: UserSettings;
  sessionId: string;
  saveStatus: SaveStatus;
  saveError?: string;
  conflict?: { storedRevision: number };
  lastPersistedRevision: number;
  toast?: ToastMessage;
  busy: boolean;
  sceneGenerating: boolean;
  freeTextBusy: boolean;
  sceneArt: { sceneId: string; url: string } | null;
  sceneArtLoading: boolean;
  portraits: Record<string, string>;
  portraitLoading: Record<string, boolean>;

  initialize: () => void;
  refreshLibrary: () => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  notify: (toast: Omit<ToastMessage, "id">) => void;
  dismissToast: () => void;

  createNewCampaign: (config: CampaignCreationConfig) => Campaign;
  continueLatest: () => string | undefined;
  loadCampaignById: (id: string) => boolean;
  closeCampaign: () => void;
  saveNow: () => SaveResult | undefined;
  saveToSlot: (label: string) => { success: boolean; message: string };
  loadFromSlot: (slotId: string) => boolean;
  listSaveSlots: () => ReturnType<typeof listSlots>;
  deleteSaveSlot: (slotId: string) => void;
  reloadFromDisk: () => boolean;
  overwriteWithMine: () => void;

  renameCampaign: (id: string, name: string) => boolean;
  duplicateCampaign: (id: string) => string | undefined;
  archiveCampaign: (id: string, archived: boolean) => boolean;
  deleteCampaign: (id: string) => void;
  exportCampaignById: (id: string) => void;
  importCampaignFromText: (text: string) => { success: boolean; message: string; id?: string };

  travel: (destinationId: string, fast?: boolean) => boolean;
  rest: () => number;
  startActivity: (activityId: string) => boolean;
  beginScene: (blueprint: EncounterBlueprint) => void;
  resolveSceneOption: (optionId: string) => boolean;
  submitFreeText: (text: string) => Promise<FreeTextInterpretation | undefined>;
  dismissScene: () => void;
  combatAction: (action: PlayerCombatAction) => { success: boolean; message: string };
  ensureSceneArt: () => void;
  ensurePortrait: (npcId: string) => void;
  ensurePlayerPortrait: () => void;

  acceptQuest: (questId: string) => void;
  abandonQuest: (questId: string) => void;
  trackQuest: (questId: string) => void;
  pursueQuest: (questId: string) => boolean;
  seekQuestLead: () => Promise<string | undefined>;
  askWorldAgent: () => Promise<string | undefined>;

  buyItem: (shopId: string, itemId: string) => TradeResult;
  sellItem: (shopId: string, itemId: string) => TradeResult;
  craftRecipe: (recipeId: string) => CraftResult;
  consumeInventoryItem: (itemId: string) => { success: boolean; message: string };
  equip: (itemId: string) => { success: boolean; message: string };
  unequip: (slot: import("../domain/types").EquipmentSlot) => { success: boolean; message: string };

  allocateAttributePoint: (attribute: import("../domain/types").AttributeKey) => void;
  allocateSkillPoint: (skillId: string) => void;
  setCompanionActive: (npcId: string, active: boolean) => void;
  setLocationNote: (locationId: string, note: string) => void;
  refreshSummary: () => Promise<void>;
  addPlaytime: (seconds: number) => void;
  classicRoll: (steps: number) => boolean;
  clearConflict: () => void;
}

export const useGameStore = create<GameStore>((set, get) => {
  const notify = (toast: Omit<ToastMessage, "id">) => {
    const message: ToastMessage = { ...toast, id: makeId("toast") };
    set({ toast: message });
    if (typeof window !== "undefined") {
      window.setTimeout(() => {
        if (get().toast?.id === message.id) set({ toast: undefined });
      }, 6000);
    }
  };

  const commit = (options: {
    increment?: boolean;
    checkpoint?: boolean;
    quiet?: boolean;
  } = {}) => {
    const campaign = get().campaign;
    if (!campaign) return;
    if (options.increment !== false) campaign.revision += 1;
    campaign.updatedAt = new Date().toISOString();
    campaign.lastPlayedAt = campaign.updatedAt;
    campaign.player.level = Math.max(campaign.player.level, levelFromXp(campaign.player.xp));
    const departed = checkCompanionDepartures(campaign);
    if (departed.length > 0) {
      notify({
        title: "A companion has left",
        detail: "Their loyalty or trust ran out. You may be able to earn it back later.",
        tone: "warning",
      });
    }

    const newAchievements = evaluateAchievements({
      campaign,
      library: get().library.map((entry) => entry.summary),
    }).filter((id) => !campaign.achievements.includes(id));
    if (newAchievements.length > 0) {
      campaign.achievements.push(...newAchievements);
      const definition = ACHIEVEMENTS.find((achievement) => achievement.id === newAchievements[0]);
      if (definition) {
        notify({
          title: `Achievement: ${definition.title}`,
          detail:
            newAchievements.length > 1
              ? `${definition.description} +${newAchievements.length - 1} more`
              : definition.description,
          tone: "success",
        });
      }
    }

    // The engine mutates the campaign in place. Publish a fresh top-level
    // reference so every Zustand selector that reads `campaign` re-renders.
    set({ saveStatus: "saving", campaign: { ...campaign } });
    const result = saveCampaign(campaign, {
      sessionId: get().sessionId,
      lastKnownRevision: get().lastPersistedRevision,
    });
    if (result.status === "conflict") {
      set({
        saveStatus: "conflict",
        campaign: { ...campaign },
        conflict: { storedRevision: result.stored?.revision ?? get().lastPersistedRevision },
        saveError: "This campaign was saved in another tab. Choose which version to keep.",
      });
      return;
    }
    if (result.status === "error") {
      set({ saveStatus: "error", saveError: result.error, campaign: { ...campaign } });
      if (!options.quiet) notify({ title: "Save failed", detail: result.error, tone: "danger" });
      return;
    }
    set({
      saveStatus: "saved",
      saveError: undefined,
      conflict: undefined,
      campaign: { ...campaign },
      lastPersistedRevision: result.envelope?.revision ?? campaign.revision,
      library: loadIndex(),
    });

    commitsSinceCheckpoint += 1;
    if (options.checkpoint || commitsSinceCheckpoint >= 12) {
      commitsSinceCheckpoint = 0;
      const slot = createSlot(campaign, {
        label: options.checkpoint ? "Manual checkpoint" : "Automatic checkpoint",
        kind: "checkpoint",
        sessionId: get().sessionId,
      });
      if (slot.error) {
        set({ saveError: slot.error });
      }
    }
  };

  const withCompanionBanter = (campaign: Campaign, blueprint: EncounterBlueprint): EncounterBlueprint => {
    const companions = activeCompanions(campaign);
    if (companions.length === 0) return blueprint;
    const index = Array.from(blueprint.id).reduce((sum, character) => sum + character.charCodeAt(0), 0) % companions.length;
    const companion = companions[index];
    const location = campaign.world.locations.find((item) => item.id === blueprint.locationId);
    const danger = location?.dangerLevel ?? 0;
    const traits = companion.personalityTraits;
    let line: string;
    if (blueprint.tags.includes("combat")) {
      line = `${companion.name} checks their weapon and takes the flank. "Say when."`;
    } else if (traits.includes("Suspicious")) {
      line = `${companion.name} hangs back, watching the exits. "I do not like how quiet this is."`;
    } else if (traits.includes("Humorous")) {
      line = `${companion.name} leans in. "If this goes badly, I am telling the story my way."`;
    } else if (danger >= 5) {
      line = `${companion.name} keeps a hand near their weapon. "Careful. This place has teeth."`;
    } else if (traits.includes("Compassionate")) {
      line = `${companion.name} studies the people around you. "They are frightened. That matters."`;
    } else if (blueprint.npcId) {
      line = `${companion.name} lets you take the lead, but stays close enough to intervene.`;
    } else {
      line = `${companion.name} takes in the surroundings and waits for your call.`;
    }
    return { ...blueprint, paragraphs: [...blueprint.paragraphs, line] };
  };

  const beginScene = (blueprint: EncounterBlueprint, options: { announce?: boolean } = {}) => {
    const campaign = get().campaign;
    if (!campaign) return;
    blueprint = withCompanionBanter(campaign, blueprint);
    if (campaign.combat && campaign.combat.status !== "active") campaign.combat = null;
    sceneAbort?.abort();
    artAbort?.abort();
    sceneAbort = new AbortController();
    const scene: SceneState = {
      id: makeId("scene"),
      blueprint,
      status: "presented",
      aiNarrated: false,
      freeTextTurns: [],
      createdAt: new Date().toISOString(),
    };
    campaign.activeScene = scene;
    set({ sceneArt: null, sceneArtLoading: false });
    if (blueprint.npcId) {
      meetNpc(campaign, blueprint.npcId);
      recordObjectiveProgress(campaign, "talk_npc", blueprint.npcId, 1);
    }
    syncQuestCompletion(campaign);
    commit();
    if (options.announce !== false) {
      const canUseAI = Boolean(campaign.aiEnabled && get().settings.aiEnabled);
      set({ sceneGenerating: canUseAI });
      if (canUseAI) {
        const controller = sceneAbort;
        void narrativeDirector
          .narrateScene(campaign, blueprint, {
            signal: controller.signal,
            contentBoundaries: get().settings.contentBoundaries,
          })
          .then((narration) => {
            if (!narration || controller.signal.aborted) return;
            const current = get().campaign;
            if (!current?.activeScene || current.activeScene.id !== scene.id) return;
            if (current.activeScene.status !== "presented") return;
            const merged = {
              ...current.activeScene,
              blueprint: {
                ...current.activeScene.blueprint,
                title: narration.title,
                paragraphs: narration.paragraphs,
                npcDialogue: narration.npcDialogue || current.activeScene.blueprint.npcDialogue,
                scenePrompt: narration.scenePrompt,
                source: "ai" as const,
              },
              aiNarrated: true,
            };
            current.activeScene = merged;
            if (narration.npcDialogue) {
              current.dialogueHistory.push({
                id: makeId("turn"),
                speaker: blueprint.npcId
                  ? current.npcs.find((npc) => npc.id === blueprint.npcId)?.name ?? "NPC"
                  : "Narrator",
                text: narration.npcDialogue,
                createdAt: new Date().toISOString(),
              });
              current.dialogueHistory = current.dialogueHistory.slice(-40);
            }
            set({ sceneGenerating: false });
            commit();
          })
          .catch(() => {
            set({ sceneGenerating: false });
          })
          .finally(() => {
            if (get().sceneGenerating) set({ sceneGenerating: false });
          });
      }
    }
  };

  const questSnapshots = (campaign: Campaign): QuestSnapshot[] =>
    campaign.quests.map((quest) => ({ id: quest.id, title: quest.title, status: quest.status }));

  const announceQuestChanges = (before: QuestSnapshot[], campaign: Campaign): void => {
    for (const snapshot of before) {
      const quest = campaign.quests.find((item) => item.id === snapshot.id);
      if (quest && quest.status === "completed" && snapshot.status !== "completed") {
        notify({ title: "Quest complete", detail: quest.title, tone: "success" });
        campaign.summary = fallbackSummary(campaign);
      }
    }
    const newMain = campaign.quests.find(
      (quest) => quest.isMain && quest.status === "active" && !before.some((snapshot) => snapshot.id === quest.id)
    );
    if (newMain && campaign.status === "active") {
      notify({
        title: `Chapter ${campaign.chapter}`,
        detail: newMain.title,
        tone: "info",
      });
    }
    if (campaign.ending) {
      notify({ title: campaign.ending.title, detail: "Your campaign has reached an ending.", tone: "info" });
    }
  };

  return {
    hydrated: false,
    library: [],
    campaign: null,
    settings: DEFAULT_SETTINGS,
    sessionId: SESSION_ID,
    saveStatus: "idle",
    lastPersistedRevision: 0,
    busy: false,
    sceneGenerating: false,
    freeTextBusy: false,
    sceneArt: null,
    sceneArtLoading: false,
    portraits: {},
    portraitLoading: {},

    initialize: () => {
      if (get().hydrated) return;
      const settings = loadUserSettings();
      set({ hydrated: true, library: loadIndex(), settings });
    },

    refreshLibrary: () => set({ library: loadIndex() }),

    updateSettings: (patch) => {
      const settings = { ...get().settings, ...patch };
      saveUserSettings(settings);
      set({ settings });
    },

    notify,
    dismissToast: () => set({ toast: undefined }),

    createNewCampaign: (config) => {
      const campaign = buildCampaign(config);
      campaign.revision = 1;
      set({
        campaign,
        lastPersistedRevision: 0,
        saveStatus: "idle",
        conflict: undefined,
        sceneArt: null,
        portraits: {},
      });
      const result = saveCampaign(campaign, {
        sessionId: get().sessionId,
        lastKnownRevision: 0,
        force: true,
      });
      if (result.status === "saved") {
        set({
          saveStatus: "saved",
          lastPersistedRevision: result.envelope?.revision ?? campaign.revision,
          library: loadIndex(),
        });
      } else {
        set({ saveStatus: "error", saveError: result.error });
      }
      addCodexEntry(campaign, {
        category: "lore",
        title: "How to Play",
        summary: "The engine owns the rules; the AI writes the story.",
        body: "Explore the world map, talk to people, and pursue quests. Choices resolve through deterministic d20 checks (d20 + attribute + skill + situational modifier vs. difficulty). The AI can narrate and suggest, but it cannot change outcomes. Save often; autosaves happen after every consequential action.",
        relatedIds: [],
      });
      commit({ increment: false, quiet: true });
      return campaign;
    },

    continueLatest: () => {
      const entry = get().library.find((item) => item.summary.status !== "archived");
      if (!entry) return undefined;
      return get().loadCampaignById(entry.summary.id) ? entry.summary.id : undefined;
    },

    loadCampaignById: (id) => {
      if (get().campaign?.id === id) return true;
      const result = loadCampaign(id);
      if (!result.campaign) {
        notify({ title: "Could not load campaign", detail: result.error, tone: "danger" });
        return false;
      }
      const campaign = result.campaign;
      campaign.lastPlayedAt = new Date().toISOString();
      sceneAbort?.abort();
      artAbort?.abort();
      set({
        campaign,
        lastPersistedRevision: result.envelope?.revision ?? campaign.revision,
        saveStatus: result.recovered ? "saved" : "idle",
        conflict: undefined,
        saveError: undefined,
        sceneArt: null,
        portraits: {},
        sceneGenerating: false,
        freeTextBusy: false,
      });
      if (result.recovered) {
        notify({
          title: "Recovered a backup",
          detail: "The primary save was damaged. A backup has been loaded.",
          tone: "warning",
        });
      }
      return true;
    },

    closeCampaign: () => {
      const campaign = get().campaign;
      if (campaign) {
        commit({ increment: false, quiet: true });
      }
      sceneAbort?.abort();
      artAbort?.abort();
      set({ campaign: null, sceneGenerating: false, sceneArt: null, lastPersistedRevision: 0 });
    },

    saveNow: () => {
      const campaign = get().campaign;
      if (!campaign) return undefined;
      commit({ increment: false });
      return undefined;
    },

    saveToSlot: (label) => {
      const campaign = get().campaign;
      if (!campaign) return { success: false, message: "No active campaign." };
      commit({ increment: true });
      if (get().saveStatus === "conflict" || get().saveStatus === "error") {
        return { success: false, message: get().saveError ?? "The campaign could not be saved." };
      }
      const result = createSlot(campaign, {
        label: label || `Save · ${campaign.world.name}`,
        kind: "manual",
        sessionId: get().sessionId,
      });
      if (result.error) return { success: false, message: result.error };
      return { success: true, message: "Campaign saved." };
    },

    loadFromSlot: (slotId) => {
      const campaign = get().campaign;
      if (!campaign) return false;
      const result = loadSlot(campaign.id, slotId);
      if (!result.campaign) {
        notify({ title: "Could not load save", detail: result.error, tone: "danger" });
        return false;
      }
      sceneAbort?.abort();
      artAbort?.abort();
      set({
        campaign: result.campaign,
        lastPersistedRevision: result.envelope?.revision ?? result.campaign.revision,
        saveStatus: "saved",
        conflict: undefined,
        sceneArt: null,
        portraits: {},
      });
      notify({ title: "Save loaded", detail: "The campaign has been restored.", tone: "success" });
      return true;
    },

    listSaveSlots: () => {
      const campaign = get().campaign;
      return campaign ? listSlots(campaign.id) : [];
    },

    deleteSaveSlot: (slotId) => {
      const campaign = get().campaign;
      if (campaign) deleteSlot(campaign.id, slotId);
    },

    reloadFromDisk: () => {
      const id = get().campaign?.id;
      if (!id) return false;
      set({ campaign: null });
      return get().loadCampaignById(id);
    },

    overwriteWithMine: () => {
      const campaign = get().campaign;
      if (!campaign) return;
      const result = saveCampaign(campaign, {
        sessionId: get().sessionId,
        lastKnownRevision: get().lastPersistedRevision,
        force: true,
      });
      if (result.status === "saved") {
        set({
          saveStatus: "saved",
          conflict: undefined,
          saveError: undefined,
          lastPersistedRevision: result.envelope?.revision ?? campaign.revision,
          library: loadIndex(),
        });
        notify({ title: "Your version was saved", tone: "success" });
      } else {
        set({ saveStatus: "error", saveError: result.error });
      }
    },

    renameCampaign: (id, name) => {
      const trimmed = name.trim();
      if (!trimmed) return false;
      const active = get().campaign?.id === id ? get().campaign : undefined;
      if (active) {
        active.name = trimmed;
        commit({ increment: true });
        return true;
      }
      const loaded = loadCampaign(id);
      if (!loaded.campaign) {
        notify({ title: "Could not rename", detail: loaded.error, tone: "danger" });
        return false;
      }
      const campaign = loaded.campaign;
      campaign.name = trimmed;
      campaign.revision += 1;
      const result = saveCampaign(campaign, {
        sessionId: get().sessionId,
        lastKnownRevision: loaded.envelope?.revision ?? 0,
      });
      if (result.status !== "saved") {
        notify({ title: "Rename failed", detail: result.error ?? "Another session changed this campaign.", tone: "danger" });
        return false;
      }
      set({ library: loadIndex() });
      return true;
    },

    duplicateCampaign: (id) => {
      const loaded = get().campaign?.id === id ? { campaign: get().campaign!, envelope: undefined } : loadCampaign(id);
      if (!loaded.campaign) return undefined;
      const copy = JSON.parse(JSON.stringify(loaded.campaign)) as Campaign;
      copy.id = makeId("campaign");
      copy.name = `${copy.name} (copy)`;
      copy.createdAt = new Date().toISOString();
      copy.updatedAt = copy.createdAt;
      copy.lastPlayedAt = copy.createdAt;
      copy.revision = 0;
      copy.status = "active";
      copy.assets = [];
      copy.achievements = [];
      const result = saveCampaign(copy, {
        sessionId: get().sessionId,
        lastKnownRevision: 0,
        force: true,
      });
      if (result.status !== "saved") {
        notify({ title: "Could not duplicate", detail: result.error, tone: "danger" });
        return undefined;
      }
      set({ library: loadIndex() });
      notify({ title: "Campaign duplicated", detail: copy.name, tone: "success" });
      return copy.id;
    },

    archiveCampaign: (id, archived) => {
      const active = get().campaign?.id === id ? get().campaign : undefined;
      const loaded = active ? { campaign: active, envelope: undefined } : loadCampaign(id);
      if (!loaded.campaign) return false;
      const campaign = loaded.campaign;
      campaign.status = archived ? "archived" : campaign.ending ? "completed" : "active";
      campaign.revision += 1;
      const result = saveCampaign(campaign, {
        sessionId: get().sessionId,
        lastKnownRevision: loaded.envelope?.revision ?? get().lastPersistedRevision,
        force: active ? false : true,
      });
      if (result.status !== "saved") {
        notify({ title: "Could not archive", detail: result.error ?? "Save conflict", tone: "danger" });
        return false;
      }
      if (active) set({ campaign });
      set({ library: loadIndex() });
      return true;
    },

    deleteCampaign: (id) => {
      deleteCampaignData(id);
      if (get().campaign?.id === id) set({ campaign: null, sceneArt: null, portraits: {} });
      set({ library: loadIndex() });
      notify({ title: "Campaign deleted", tone: "info" });
    },

    exportCampaignById: (id) => {
      const campaign = get().campaign?.id === id ? get().campaign : loadCampaign(id).campaign;
      if (!campaign) {
        notify({ title: "Could not export", detail: "The campaign could not be loaded.", tone: "danger" });
        return;
      }
      downloadJson(`${campaign.name.replace(/[^a-z0-9-_]+/gi, "-").toLowerCase()}.ls.json`, exportCampaign(campaign));
      notify({ title: "Campaign exported", tone: "success" });
    },

    importCampaignFromText: (text) => {
      const result = importCampaign(text);
      if (!result.campaign) return { success: false, message: result.error ?? "Import failed." };
      const campaign = result.campaign;
      campaign.revision = 1;
      const saved = saveCampaign(campaign, {
        sessionId: get().sessionId,
        lastKnownRevision: 0,
        force: true,
      });
      if (saved.status !== "saved") {
        return { success: false, message: saved.error ?? "The campaign could not be saved." };
      }
      set({
        campaign,
        lastPersistedRevision: saved.envelope?.revision ?? 1,
        saveStatus: "saved",
        library: loadIndex(),
        sceneArt: null,
        portraits: {},
      });
      return { success: true, message: "Campaign imported.", id: campaign.id };
    },

    travel: (destinationId, fast = false) => {
      const campaign = get().campaign;
      if (!campaign || campaign.combat?.status === "active") return false;
      const result = travelTo(campaign, destinationId, { fast });
      if (!result.arrived) {
        notify({ title: "Cannot travel", detail: result.events[0], tone: "warning" });
        return false;
      }
      if (result.encounter) {
        beginScene(result.encounter);
      } else {
        campaign.activeScene = null;
        commit();
      }
      const location = campaign.world.locations.find((item) => item.id === destinationId);
      notify({
        title: `Arrived at ${location?.name ?? "your destination"}`,
        detail: result.events.find((event) => !event.includes("encounter")) ?? undefined,
        tone: "info",
      });
      return true;
    },

    rest: () => {
      const campaign = get().campaign;
      if (!campaign) return 0;
      if (campaign.combat?.status === "active") {
        notify({ title: "Not during a battle", detail: "Finish the fight before resting.", tone: "warning" });
        return 0;
      }
      const result = restAtCurrentLocation(campaign);
      commit();
      notify({
        title: "Rested",
        detail: `Recovered ${result.healed} HP over ${result.hours} hours.`,
        tone: "success",
      });
      return result.healed;
    },

    startActivity: (activityId) => {
      const campaign = get().campaign;
      if (!campaign || campaign.combat?.status === "active" || campaign.status === "completed") return false;
      const location = campaign.world.locations.find((item) => item.id === campaign.world.currentLocationId);
      if (!location) return false;
      const activity = getLocationActivities(campaign, location).find((item) => item.id === activityId);
      if (!activity) return false;
      if (activity.lockedReason) {
        notify({ title: "Not available", detail: activity.lockedReason, tone: "warning" });
        return false;
      }
      const blueprint = buildActivityEncounter(campaign, activityId);
      if (!blueprint) {
        notify({ title: "Nothing happens", detail: "There is no encounter here right now.", tone: "info" });
        return false;
      }
      beginScene(blueprint);
      return true;
    },

    beginScene,

    resolveSceneOption: (optionId) => {
      const campaign = get().campaign;
      const scene = campaign?.activeScene;
      if (!campaign || !scene || scene.status !== "presented") return false;
      const option = scene.blueprint.options.find((item) => item.id === optionId);
      if (!option) return false;
      sceneAbort?.abort();
      const before = questSnapshots(campaign);
      const levelBefore = campaign.player.level;
      set({ busy: true, sceneGenerating: false });
      scene.status = "resolving";
      let resolution;
      try {
        resolution = resolveEncounterOption(campaign, scene.blueprint, option);
      } catch (error) {
        scene.status = "presented";
        set({ busy: false });
        notify({
          title: "The engine could not resolve that action",
          detail: error instanceof Error ? error.message : "An unexpected error occurred.",
          tone: "danger",
        });
        return false;
      }

      campaign.dialogueHistory.push({
        id: makeId("turn"),
        speaker: campaign.player.name,
        text: option.label,
        tone: option.tone,
        createdAt: new Date().toISOString(),
      });
      campaign.dialogueHistory = campaign.dialogueHistory.slice(-40);

      const resultParagraphs = [resolution.text];
      scene.result = {
        title: resolution.success ? "It works" : "It does not go as planned",
        paragraphs: resultParagraphs,
        outcome: resolution.success ? "success" : "failure",
        check: resolution.check,
        effects: resolution.effects,
        combat: resolution.combat,
        ended: Boolean(resolution.ending) || campaign.status === "completed",
      };
      campaign.dialogueHistory.push({
        id: makeId("turn"),
        speaker: "Narrator",
        text: resolution.text,
        createdAt: new Date().toISOString(),
      });
      campaign.dialogueHistory = campaign.dialogueHistory.slice(-40);

      if (resolution.combat) {
        scene.status = "combat";
      } else {
        scene.status = "result";
      }

      if (resolution.levelUp) {
        notify({
          title: `Level ${resolution.levelUp.to}`,
          detail: "You gained an attribute point and a skill point.",
          tone: "success",
        });
      }
      announceQuestChanges(before, campaign);
      if (campaign.player.level > levelBefore) {
        // The toast above covers the level-up; this keeps the branch explicit.
      }
      commit();
      set({ busy: false });

      if (campaign.aiEnabled && get().settings.aiEnabled && !resolution.combat) {
        void narrativeDirector
          .narrateOutcome(campaign, scene.blueprint, option.label, resolution.success, resolution.check, resolution.effects.map((effect) => effect.label), {
            contentBoundaries: get().settings.contentBoundaries,
          })
          .then((text) => {
            if (!text) return;
            const current = get().campaign;
            if (!current?.activeScene || current.activeScene.id !== scene.id) return;
            const currentResult = current.activeScene.result;
            if (!currentResult) return;
            currentResult.paragraphs = [resolution.text, text];
            current.dialogueHistory.push({
              id: makeId("turn"),
              speaker: "Narrator",
              text,
              createdAt: new Date().toISOString(),
            });
            current.dialogueHistory = current.dialogueHistory.slice(-40);
            commit();
          })
          .catch(() => undefined);
      }

      return true;
    },

    submitFreeText: async (text) => {
      const campaign = get().campaign;
      const scene = campaign?.activeScene;
      const trimmed = text.trim();
      if (!campaign || !scene || !trimmed || scene.status !== "presented") return undefined;
      set({ freeTextBusy: true });
      let interpretation;
      try {
        interpretation = await narrativeDirector.interpret(campaign, scene.blueprint, trimmed, {
          contentBoundaries: get().settings.contentBoundaries,
        });
      } catch {
        interpretation = narrativeDirector.fallbackInterpretation(campaign, scene.blueprint, trimmed);
      }
      const current = get().campaign;
      if (!current?.activeScene || current.activeScene.id !== scene.id) {
        set({ freeTextBusy: false });
        return undefined;
      }
      const currentScene = current.activeScene;
      currentScene.freeTextTurns = currentScene.freeTextTurns ?? [];
      currentScene.freeTextTurns.push({
        id: makeId("freetext"),
        input: trimmed,
        reply: interpretation.reply,
        suggestedOptionId: interpretation.optionId,
        createdAt: new Date().toISOString(),
      });
      currentScene.freeTextTurns = currentScene.freeTextTurns.slice(-8);
      current.dialogueHistory.push(
        {
          id: makeId("turn"),
          speaker: current.player.name,
          text: trimmed,
          createdAt: new Date().toISOString(),
        },
        {
          id: makeId("turn"),
          speaker: scene.blueprint.npcId
            ? current.npcs.find((npc) => npc.id === scene.blueprint.npcId)?.name ?? "NPC"
            : "Narrator",
          text: interpretation.reply,
          createdAt: new Date().toISOString(),
        }
      );
      current.dialogueHistory = current.dialogueHistory.slice(-40);
      commit();
      set({ freeTextBusy: false });
      return interpretation;
    },

    dismissScene: () => {
      const campaign = get().campaign;
      if (!campaign) return;
      if (campaign.combat?.status === "active") {
        notify({ title: "The battle is not over", detail: "Finish the fight before leaving.", tone: "warning" });
        return;
      }
      campaign.activeScene = null;
      if (campaign.combat) clearCombat(campaign);
      sceneAbort?.abort();
      artAbort?.abort();
      set({ sceneArt: null, sceneGenerating: false });
      commit();
    },

    combatAction: (action) => {
      const campaign = get().campaign;
      if (!campaign?.combat) return { success: false, message: "No battle is in progress." };
      const before = questSnapshots(campaign);
      const result = performPlayerCombatAction(campaign, action);
      if (result.success && campaign.combat.status !== "active") {
        const combat = campaign.combat;
        const label =
          combat.status === "victory" ? "Victory" : combat.status === "defeat" ? "Defeat" : "Retreated";
        const paragraphs =
          combat.status === "victory"
            ? [
                `The fight ends. ${combat.rewardXp} XP earned.`,
                combat.lootItemIds.length > 0
                  ? `Recovered: ${combat.lootItemIds.map((id) => getItem(id)?.name ?? id).join(", ")}.`
                  : "Nothing worth carrying was left behind.",
              ]
            : combat.status === "defeat"
              ? [
                  "You wake somewhere safer, lighter in coin and heavier in scars.",
                  "The campaign continues, but the cost of this defeat will be remembered.",
                ]
              : ["You break away from the fight and take the long road around."];
        if (campaign.activeScene) {
          campaign.activeScene.status = campaign.ending ? "ended" : "result";
          campaign.activeScene.result = {
            title: label,
            paragraphs,
            outcome: combat.status === "victory" ? "success" : "failure",
            effects: [],
            combat,
            ended: Boolean(campaign.ending),
          };
        }
        checkCompanionDepartures(campaign);
        syncQuestCompletion(campaign);
        announceQuestChanges(before, campaign);
        notify({ title: label, detail: `Round ${combat.round}`, tone: combat.status === "victory" ? "success" : "warning" });
      }
      commit();
      return result;
    },

    ensureSceneArt: () => {
      const campaign = get().campaign;
      const scene = campaign?.activeScene;
      if (!campaign || !scene) return;
      if (!campaign.aiEnabled || !campaign.imageGenerationEnabled || !get().settings.aiEnabled || !get().settings.imageGenerationEnabled) return;
      const existing = get().sceneArt;
      if (existing?.sceneId === scene.id || get().sceneArtLoading) return;
      artAbort?.abort();
      artAbort = new AbortController();
      const controller = artAbort;
      set({ sceneArtLoading: true });
      void sceneImage(campaign, scene.blueprint, controller.signal)
        .then((url) => {
          if (!url || controller.signal.aborted) {
            set({ sceneArtLoading: false });
            return;
          }
          const current = get().campaign;
          if (!current?.activeScene || current.activeScene.id !== scene.id) {
            set({ sceneArtLoading: false });
            return;
          }
          set({ sceneArt: { sceneId: scene.id, url }, sceneArtLoading: false });
          commit();
        })
        .catch(() => set({ sceneArtLoading: false }));
    },

    ensurePortrait: (npcId) => {
      const campaign = get().campaign;
      if (!campaign) return;
      if (get().portraits[npcId] || get().portraitLoading[npcId]) return;
      if (!campaign.aiEnabled || !campaign.imageGenerationEnabled || !get().settings.imageGenerationEnabled) return;
      const npc = campaign.npcs.find((item) => item.id === npcId);
      if (!npc) return;
      set({ portraitLoading: { ...get().portraitLoading, [npcId]: true } });
      void npcPortrait(campaign, npc)
        .then((url) => {
          const loading = { ...get().portraitLoading };
          delete loading[npcId];
          if (url) set({ portraits: { ...get().portraits, [npcId]: url }, portraitLoading: loading });
          else set({ portraitLoading: loading });
          if (url) commit();
        })
        .catch(() => {
          const loading = { ...get().portraitLoading };
          delete loading[npcId];
          set({ portraitLoading: loading });
        });
    },

    ensurePlayerPortrait: () => {
      const campaign = get().campaign;
      if (!campaign) return;
      if (get().portraits[campaign.player.id]) return;
      if (!campaign.aiEnabled || !campaign.imageGenerationEnabled || !get().settings.imageGenerationEnabled) return;
      void playerPortrait(campaign).then((url) => {
        if (url) {
          set({ portraits: { ...get().portraits, [campaign.player.id]: url } });
          commit();
        }
      });
    },

    acceptQuest: (questId) => {
      const campaign = get().campaign;
      if (!campaign) return;
      const result = acceptQuestEngine(campaign, questId);
      notify({
        title: result.success ? "Quest accepted" : "Cannot accept quest",
        detail: result.message,
        tone: result.success ? "success" : "warning",
      });
      if (result.success) commit();
    },

    abandonQuest: (questId) => {
      const campaign = get().campaign;
      if (!campaign) return;
      const result = abandonQuestEngine(campaign, questId);
      notify({
        title: result.success ? "Quest abandoned" : "Cannot abandon quest",
        detail: result.message,
        tone: result.success ? "info" : "warning",
      });
      if (result.success) commit();
    },

    trackQuest: (questId) => {
      const campaign = get().campaign;
      if (!campaign) return;
      trackQuestEngine(campaign, questId);
      commit();
    },

    pursueQuest: (questId) => {
      const campaign = get().campaign;
      if (!campaign) return false;
      if (campaign.combat?.status === "active") {
        notify({ title: "Not during a battle", detail: "Finish the fight before pursuing a lead.", tone: "warning" });
        return false;
      }
      let quest = questById(campaign, questId);
      if (!quest) return false;
      if (quest.status === "available") {
        const accepted = acceptQuestEngine(campaign, questId);
        if (!accepted.success) {
          notify({ title: "Cannot accept quest", detail: accepted.message, tone: "warning" });
          return false;
        }
        quest = questById(campaign, questId);
        if (!quest) return false;
      }
      if (quest.status !== "active") {
        notify({ title: "Quest is not active", tone: "info" });
        return false;
      }
      trackQuestEngine(campaign, questId);
      const objective = getPursuitObjective(quest);
      const targetLocationId = getQuestTargetLocationId(campaign, quest);
      if (objective && (objective.type === "reach_location" || objective.type === "discover_location") && targetLocationId === campaign.world.currentLocationId) {
        recordObjectiveProgress(campaign, objective.type, objective.targetId, 1);
        syncQuestCompletion(campaign);
        commit();
        return true;
      }
      if (targetLocationId && targetLocationId !== campaign.world.currentLocationId) {
        const target = campaign.world.locations.find((location) => location.id === targetLocationId);
        notify({
          title: `Travel to ${target?.name ?? "the target"}`,
          detail: "Open the world map and choose the route, then pursue the quest again.",
          tone: "info",
        });
        commit();
        return false;
      }
      const blueprint = buildQuestEncounter(campaign, questId);
      if (!blueprint) {
        notify({ title: "Nothing to pursue", detail: "The next step will resolve in the world.", tone: "info" });
        return false;
      }
      beginScene(blueprint);
      return true;
    },

    seekQuestLead: async () => {
      const campaign = get().campaign;
      if (!campaign) return undefined;
      set({ busy: true });
      let questTitle: string | undefined;
      try {
        if (campaign.aiEnabled && get().settings.aiEnabled) {
          const proposal = await narrativeDirector.proposeQuest(campaign, {
            contentBoundaries: get().settings.contentBoundaries,
          });
          if (proposal) questTitle = proposal.title;
        }
        if (!questTitle) {
          const created = createSideQuests(campaign, 1);
          questTitle = created[0]?.title;
        }
      } catch (error) {
        notify({
          title: "No new lead",
          detail: error instanceof Error ? error.message : "The world is quiet right now.",
          tone: "warning",
        });
      }
      set({ busy: false });
      if (questTitle) {
        notify({ title: "New quest lead", detail: questTitle, tone: "success" });
        commit();
      } else {
        notify({ title: "No new leads", detail: "The world has no obvious work right now.", tone: "info" });
      }
      return questTitle;
    },

    askWorldAgent: async () => {
      const campaign = get().campaign;
      if (!campaign) return undefined;
      set({ busy: true });
      let lore;
      try {
        lore = await narrativeDirector.generateLore(campaign, campaign.world.currentLocationId, {
          contentBoundaries: get().settings.contentBoundaries,
        });
      } catch {
        lore = undefined;
      }
      set({ busy: false });
      const location = campaign.world.locations.find((item) => item.id === campaign.world.currentLocationId);
      if (lore) {
        addCodexEntry(campaign, {
          category: "lore",
          title: lore.title,
          summary: lore.summary,
          body: lore.body,
          relatedIds: [campaign.world.currentLocationId, location?.regionId].filter(
            (id): id is string => Boolean(id)
          ),
          tags: ["world-agent"],
        });
        campaign.dialogueHistory.push({
          id: makeId("turn"),
          speaker: "World Agent",
          text: lore.summary,
          createdAt: new Date().toISOString(),
        });
        commit();
        return lore.title;
      }
      const fallbackTitle = `Legends of ${location?.name ?? "the Road"}`;
      addCodexEntry(campaign, {
        category: "lore",
        title: fallbackTitle,
        summary: location?.description ?? "The road keeps its own stories.",
        body: [
          location?.description ?? "",
          "The people here tell a version of the story that changes with the listener. The version written down is shorter, and less useful.",
          `Travellers are advised to ask ${campaign.npcs.find((npc) => npc.locationId === location?.id)?.name ?? "someone local"} before trusting the official account.`,
        ].join("\n\n"),
        relatedIds: location ? [location.id, location.regionId] : [],
        tags: ["offline"],
      });
      commit();
      notify({ title: "Lore recorded", detail: fallbackTitle, tone: "success" });
      return fallbackTitle;
    },

    buyItem: (shopId, itemId) => {
      const campaign = get().campaign;
      if (!campaign) return { success: false, message: "No active campaign." };
      const result = buyFromShop(campaign, shopId, itemId);
      notify({ title: result.success ? "Purchase complete" : "Purchase failed", detail: result.message, tone: result.success ? "success" : "warning" });
      if (result.success) commit();
      return result;
    },

    sellItem: (shopId, itemId) => {
      const campaign = get().campaign;
      if (!campaign) return { success: false, message: "No active campaign." };
      const result = sellToShop(campaign, shopId, itemId);
      notify({ title: result.success ? "Item sold" : "Sale failed", detail: result.message, tone: result.success ? "success" : "warning" });
      if (result.success) commit();
      return result;
    },

    craftRecipe: (recipeId) => {
      const campaign = get().campaign;
      if (!campaign) return { success: false, message: "No active campaign." };
      if (campaign.combat?.status === "active") {
        notify({ title: "Not during a battle", detail: "Finish the fight before crafting.", tone: "warning" });
        return { success: false, message: "You cannot craft during a battle." };
      }
      const recipe = RECIPE_MAP[recipeId];
      if (!recipe) return { success: false, message: "Unknown recipe." };
      const result = craft(campaign, recipe);
      notify({ title: result.success ? "Crafted" : "Crafting failed", detail: result.message, tone: result.success ? "success" : "warning" });
      commit();
      return result;
    },

    consumeInventoryItem: (itemId) => {
      const campaign = get().campaign;
      if (!campaign) return { success: false, message: "No active campaign." };
      if (campaign.combat?.status === "active") {
        notify({ title: "Use items from the battle panel", detail: "Consumables must be used as a combat action.", tone: "warning" });
        return { success: false, message: "Use consumables from the battle panel." };
      }
      const result = consumeItem(campaign, itemId);
      notify({ title: result.success ? "Item used" : "Cannot use item", detail: result.message, tone: result.success ? "success" : "warning" });
      if (result.success) commit();
      return result;
    },

    equip: (itemId) => {
      const campaign = get().campaign;
      if (!campaign) return { success: false, message: "No active campaign." };
      const result = equipItem(campaign, itemId);
      notify({ title: result.success ? "Equipped" : "Cannot equip", detail: result.message, tone: result.success ? "success" : "warning" });
      if (result.success) commit();
      return result;
    },

    unequip: (slot) => {
      const campaign = get().campaign;
      if (!campaign) return { success: false, message: "No active campaign." };
      const result = unequipItem(campaign, slot);
      notify({ title: result.success ? "Unequipped" : "Cannot unequip", detail: result.message, tone: result.success ? "success" : "warning" });
      if (result.success) commit();
      return result;
    },

    allocateAttributePoint: (attribute) => {
      const campaign = get().campaign;
      if (!campaign) return;
      const result = allocateAttribute(campaign, attribute);
      notify({ title: result.success ? "Attribute increased" : "No points", detail: result.message, tone: result.success ? "success" : "info" });
      if (result.success) commit();
    },

    allocateSkillPoint: (skillId) => {
      const campaign = get().campaign;
      if (!campaign) return;
      const result = allocateSkill(campaign, skillId);
      notify({ title: result.success ? "Skill increased" : "No points", detail: result.message, tone: result.success ? "success" : "info" });
      if (result.success) commit();
    },

    setCompanionActive: (npcId, active) => {
      const campaign = get().campaign;
      if (!campaign) return;
      const result = setCompanionActive(campaign, npcId, active);
      notify({ title: result.success ? "Party updated" : "Party unchanged", detail: result.message, tone: result.success ? "success" : "warning" });
      if (result.success) commit();
    },

    setLocationNote: (locationId, note) => {
      const campaign = get().campaign;
      const location = campaign?.world.locations.find((item) => item.id === locationId);
      if (!campaign || !location) return;
      location.notes = note.slice(0, 500);
      commit();
    },

    refreshSummary: async () => {
      const campaign = get().campaign;
      if (!campaign) return;
      set({ busy: true });
      let summary: string | undefined;
      try {
        if (campaign.aiEnabled && get().settings.aiEnabled) {
          summary = await narrativeDirector.summarize(campaign);
        }
      } catch {
        summary = undefined;
      }
      campaign.summary = summary ?? fallbackSummary(campaign);
      set({ busy: false });
      commit();
      notify({ title: "Campaign summary updated", tone: "success" });
    },

    addPlaytime: (seconds) => {
      const campaign = get().campaign;
      if (!campaign) return;
      campaign.playTimeSeconds += Math.max(0, Math.min(120, seconds));
      campaign.lastPlayedAt = new Date().toISOString();
      if (campaign.playTimeSeconds > 0 && Math.floor(campaign.playTimeSeconds) % 60 < seconds) {
        commit({ increment: false, quiet: true });
      }
    },

    classicRoll: (steps) => {
      const campaign = get().campaign;
      if (!campaign?.classic || campaign.combat?.status === "active") return false;
      const route = campaign.classic.routeLocationIds;
      if (route.length === 0) return false;
      campaign.classic.position = (campaign.classic.position + clamp(steps, 1, 6)) % route.length;
      const locationId = route[campaign.classic.position];
      const location = campaign.world.locations.find((item) => item.id === locationId);
      if (!location) return false;
      campaign.world.currentLocationId = locationId;
      location.discovered = true;
      location.visited = true;
      recordObjectiveProgress(campaign, "reach_location", locationId, 1);
      const blueprint = buildClassicEncounter(campaign);
      beginScene(blueprint);
      notify({
        title: `The road reaches ${location.name}`,
        detail: `Allies ${campaign.classic.allies} · Enemies ${campaign.classic.enemies}`,
        tone: "info",
      });
      return true;
    },

    clearConflict: () => set({ conflict: undefined, saveStatus: "idle", saveError: undefined }),
  };
});

/* Re-exported helpers the UI reads without subscribing to the store. */
export { previewAttributes, createSeededRngFor, summarizeCampaign };