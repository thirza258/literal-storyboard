import {
  DEFAULT_FREE_MODELS,
  IMAGE_MODEL,
  IMAGE_ASPECT_RATIO,
  IMAGE_RESOLUTION,
  TEXT_MODEL,
} from "../ai_handler/models";

export type AITask =
  | "narrative"
  | "dialogue"
  | "outcome"
  | "interpret"
  | "world"
  | "quest"
  | "summary"
  | "image";

export interface ModelRoleConfig {
  task: AITask;
  model: string;
  fallbacks: string[];
  temperature: number;
  maxTokens: number;
  timeoutMs: number;
  retries: number;
  description: string;
}

function env(name: string): string | undefined {
  const value = (import.meta.env as Record<string, string | undefined>)[name];
  return value?.trim() || undefined;
}

const MODEL_OVERRIDES: Record<Exclude<AITask, "image">, string | undefined> = {
  narrative: env("VITE_MODEL_NARRATIVE"),
  dialogue: env("VITE_MODEL_DIALOGUE"),
  outcome: env("VITE_MODEL_OUTCOME"),
  interpret: env("VITE_MODEL_INTERPRET"),
  world: env("VITE_MODEL_WORLD"),
  quest: env("VITE_MODEL_QUEST"),
  summary: env("VITE_MODEL_SUMMARY"),
};

function role(
  task: Exclude<AITask, "image">,
  config: Omit<ModelRoleConfig, "task" | "model" | "fallbacks">
): ModelRoleConfig {
  const primary = MODEL_OVERRIDES[task] ?? TEXT_MODEL;
  return {
    task,
    model: primary,
    fallbacks: [...new Set([TEXT_MODEL, ...DEFAULT_FREE_MODELS.slice(0, 2)])].filter((model) => model !== primary),
    ...config,
  };
}

/** Each AI task gets its own model, budget, timeout, and retry policy. */
export const MODEL_ROLES: Record<Exclude<AITask, "image">, ModelRoleConfig> = {
  narrative: role("narrative", {
    temperature: 0.9,
    maxTokens: 2600,
    timeoutMs: 32_000,
    retries: 1,
    description: "Main scene prose, dialogue, and choice flavour.",
  }),
  dialogue: role("dialogue", {
    temperature: 0.85,
    maxTokens: 1400,
    timeoutMs: 26_000,
    retries: 1,
    description: "In-character dialogue and free-text interpretation.",
  }),
  outcome: role("outcome", {
    temperature: 0.75,
    maxTokens: 900,
    timeoutMs: 22_000,
    retries: 1,
    description: "Narrating the engine's resolved outcome.",
  }),
  interpret: role("interpret", {
    temperature: 0.2,
    maxTokens: 700,
    timeoutMs: 18_000,
    retries: 1,
    description: "Mapping free-text player intent onto registered scene options.",
  }),
  world: role("world", {
    temperature: 0.85,
    maxTokens: 1800,
    timeoutMs: 28_000,
    retries: 1,
    description: "World lore, local legends, and codex prose.",
  }),
  quest: role("quest", {
    temperature: 0.8,
    maxTokens: 1600,
    timeoutMs: 28_000,
    retries: 1,
    description: "Validated quest proposals with real locations and NPCs.",
  }),
  summary: role("summary", {
    temperature: 0.3,
    maxTokens: 700,
    timeoutMs: 18_000,
    retries: 0,
    description: "Compact campaign summaries for long-run memory.",
  }),
};

export const IMAGE_ROLE = {
  task: "image" as const,
  model: env("VITE_IMAGE_MODEL") ?? IMAGE_MODEL,
  aspectRatio: IMAGE_ASPECT_RATIO,
  resolution: IMAGE_RESOLUTION,
  timeoutMs: 55_000,
  retries: 1,
  description: "Scene backgrounds and character portraits.",
};

export const AI_QUOTA = {
  /** Maximum AI requests per local day. Server-side budgets would be stricter. */
  dailyRequests: Number(env("VITE_AI_DAILY_LIMIT") ?? 400),
  /** Maximum image generations per local day. */
  dailyImages: Number(env("VITE_AI_DAILY_IMAGES") ?? 40),
  maxCacheEntries: 120,
};

/** Rough public list-price estimates, in USD per million tokens. */
const MODEL_RATES: { match: string; input: number; output: number }[] = [
  { match: "gemini-3.7-flash", input: 0.3, output: 2.5 },
  { match: "gemini", input: 0.3, output: 2.5 },
  { match: "gpt-5.4-mini", input: 0.25, output: 2.0 },
  { match: "claude-haiku", input: 1.0, output: 5.0 },
  { match: "claude-sonnet", input: 3.0, output: 15.0 },
  { match: "free", input: 0, output: 0 },
];

export function estimateCost(model: string, inputTokens: number, outputTokens: number): number {
  const rate =
    MODEL_RATES.find((entry) => model.toLowerCase().includes(entry.match)) ??
    MODEL_RATES[MODEL_RATES.length - 1];
  return (inputTokens / 1_000_000) * rate.input + (outputTokens / 1_000_000) * rate.output;
}

export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

export function modelForTask(task: Exclude<AITask, "image">): ModelRoleConfig {
  return MODEL_ROLES[task];
}

export const MODEL_REGISTRY = {
  roles: MODEL_ROLES,
  image: IMAGE_ROLE,
  capabilityNotes: {
    structuredOutput:
      "All text roles require a provider advertising structured_outputs in OpenRouter's model list.",
    images:
      "Image dimensions and aspect ratios are per-model enums; adjust IMAGE_ROLE when changing the image model.",
  },
};