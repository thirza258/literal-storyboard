import type { AssetRecord, Campaign, CharacterVisualProfile, EncounterBlueprint, NPC } from "../game/domain/types";
import { THEMES } from "../game/data/themes";
import { hashString } from "../game/random";
import { makeId } from "../game/engine/core";
import { IMAGE_ROLE } from "./config";
import { generateImageWithBudget } from "./gateway";
import { getAssetData, putAssetData } from "../services/assetStore";

const inFlight = new Map<string, Promise<string | null>>();

function promptForScene(campaign: Campaign, blueprint: EncounterBlueprint): string {
  const theme = THEMES[campaign.theme];
  return [
    blueprint.scenePrompt,
    `World: ${campaign.world.name}. Theme: ${theme.label}.`,
    theme.artStyle,
    "Wide establishing shot, cinematic composition, painterly detail, atmospheric depth, no people, no text, no lettering, no UI.",
  ].join(" ");
}

export function characterPrompt(profile: CharacterVisualProfile, expression = "neutral"): string {
  return [
    `Character portrait of a ${profile.visualDescription}.`,
    `Art style: ${profile.artStyle}.`,
    `Clothing: ${profile.clothing}.`,
    `Physical features: ${profile.physicalFeatures.join(", ")}.`,
    `Accessories: ${profile.accessories.join(", ")}.`,
    `Colour palette: ${profile.colorPalette.join(", ")}.`,
    `Expression: ${expression}.`,
    "Head and shoulders, rich background, consistent character design, no text, no lettering.",
  ].join(" ");
}

function recordFor(
  campaign: Campaign,
  category: AssetRecord["category"],
  entityId: string,
  prompt: string,
  key: string
): AssetRecord | undefined {
  return campaign.assets.find(
    (asset) => asset.entityId === entityId && asset.category === category && asset.storageKey === key
  );
}

async function optimise(dataUrl: string): Promise<{ dataUrl: string; mimeType: string }> {
  if (typeof document === "undefined" || !dataUrl.startsWith("data:image/")) {
    return { dataUrl, mimeType: "image/png" };
  }
  try {
    const image = await new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = dataUrl;
    });
    if (!image) return { dataUrl, mimeType: "image/png" };
    const maxWidth = 1280;
    const scale = Math.min(1, maxWidth / Math.max(1, image.naturalWidth));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) return { dataUrl, mimeType: "image/png" };
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const webp = canvas.toDataURL("image/webp", 0.82);
    if (webp.startsWith("data:image/webp") && webp.length < dataUrl.length) {
      return { dataUrl: webp, mimeType: "image/webp" };
    }
    return { dataUrl, mimeType: "image/png" };
  } catch {
    return { dataUrl, mimeType: "image/png" };
  }
}

async function generateAndStore(
  campaign: Campaign,
  category: AssetRecord["category"],
  entityId: string,
  prompt: string,
  key: string,
  signal?: AbortSignal
): Promise<string | null> {
  const existing = recordFor(campaign, category, entityId, prompt, key);
  if (existing) {
    const data = await getAssetData(existing.storageKey);
    if (data) {
      existing.reuseCount += 1;
      return data;
    }
  }
  const pending = inFlight.get(key);
  if (pending) return pending;

  const promise = (async () => {
    const result = await generateImageWithBudget(prompt, signal);
    if (!result.dataUrl) return null;
    const optimised = await optimise(result.dataUrl);
    await putAssetData(key, optimised.dataUrl);
    const record = recordFor(campaign, category, entityId, prompt, key) ?? {
      id: makeId("asset"),
      campaignId: campaign.id,
      category,
      entityId,
      prompt,
      model: result.model,
      dimensions: `${IMAGE_ROLE.aspectRatio} @ ${IMAGE_ROLE.resolution}`,
      mimeType: optimised.mimeType,
      storageKey: key,
      createdAt: new Date().toISOString(),
      status: "ready" as const,
      reuseCount: 0,
    };
    if (!campaign.assets.some((asset) => asset.id === record.id)) {
      campaign.assets.push(record);
      if (campaign.assets.length > 80) {
        const removable = campaign.assets
          .slice()
          .sort((a, b) => a.reuseCount - b.reuseCount || a.createdAt.localeCompare(b.createdAt))[0];
        if (removable) {
          campaign.assets = campaign.assets.filter((asset) => asset.id !== removable.id);
        }
      }
    }
    return optimised.dataUrl;
  })()
    .catch((error) => {
      if (!signal?.aborted) console.warn("Asset generation failed:", error);
      return null;
    })
    .finally(() => {
      inFlight.delete(key);
    });

  inFlight.set(key, promise);
  return promise;
}

export async function sceneImage(
  campaign: Campaign,
  blueprint: EncounterBlueprint,
  signal?: AbortSignal
): Promise<string | null> {
  if (!campaign.aiEnabled || !campaign.imageGenerationEnabled) return null;
  const prompt = promptForScene(campaign, blueprint);
  const key = `scene_${hashString(prompt)}`;
  return generateAndStore(campaign, "scene", `scene_${blueprint.id}`, prompt, key, signal);
}

export async function npcPortrait(
  campaign: Campaign,
  npc: NPC,
  signal?: AbortSignal
): Promise<string | null> {
  if (!campaign.aiEnabled || !campaign.imageGenerationEnabled) return null;
  const prompt = characterPrompt(npc.visual);
  const key = `portrait_${hashString(prompt)}`;
  return generateAndStore(campaign, "portrait", npc.id, prompt, key, signal);
}

export async function playerPortrait(campaign: Campaign, signal?: AbortSignal): Promise<string | null> {
  if (!campaign.aiEnabled || !campaign.imageGenerationEnabled) return null;
  const prompt = characterPrompt(campaign.player.visual, "determined");
  const key = `portrait_player_${hashString(prompt)}`;
  return generateAndStore(campaign, "portrait", campaign.player.id, prompt, key, signal);
}

export function cachedPortraitKey(npc: NPC): string {
  return `portrait_${hashString(characterPrompt(npc.visual))}`;
}

export function buildAssetScenePrompt(campaign: Campaign, blueprint: EncounterBlueprint): string {
  return promptForScene(campaign, blueprint);
}

/** Removes generation metadata from the campaign without touching the blobs. */
export function clearAssetMetadata(campaign: Campaign): void {
  campaign.assets = [];
}