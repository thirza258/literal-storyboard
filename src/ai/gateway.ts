import { chatJson, generateImage, hasApiKey } from "../ai_handler/client";
import { AI_QUOTA, estimateCost, estimateTokens, IMAGE_ROLE, modelForTask, type AITask } from "./config";
import { hashString } from "../game/random";

const USAGE_KEY = "ls.ai.usage.v1";
const DIAGNOSTICS_KEY = "ls.ai.diagnostics.v1";
const CACHE_LIMIT = AI_QUOTA.maxCacheEntries;

export interface AIUsage {
  date: string;
  requests: number;
  images: number;
  inputTokens: number;
  outputTokens: number;
  estimatedCost: number;
}

export interface AIDiagnosticRecord {
  id: string;
  task: string;
  model: string;
  error: string;
  createdAt: string;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function storage(): Storage | undefined {
  try {
    return typeof localStorage !== "undefined" ? localStorage : undefined;
  } catch {
    return undefined;
  }
}

function emptyUsage(): AIUsage {
  return { date: today(), requests: 0, images: 0, inputTokens: 0, outputTokens: 0, estimatedCost: 0 };
}

export function getAIUsage(): AIUsage {
  const store = storage();
  if (!store) return emptyUsage();
  try {
    const parsed = JSON.parse(store.getItem(USAGE_KEY) ?? "null") as AIUsage | null;
    if (!parsed || parsed.date !== today()) {
      const fresh = emptyUsage();
      store.setItem(USAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    return { ...emptyUsage(), ...parsed };
  } catch {
    return emptyUsage();
  }
}

function saveUsage(usage: AIUsage): void {
  try {
    storage()?.setItem(USAGE_KEY, JSON.stringify(usage));
  } catch {
    /* storage can be unavailable; usage is best-effort. */
  }
}

function recordTextUsage(model: string, inputTokens: number, outputTokens: number): void {
  const usage = getAIUsage();
  usage.requests += 1;
  usage.inputTokens += inputTokens;
  usage.outputTokens += outputTokens;
  usage.estimatedCost += estimateCost(model, inputTokens, outputTokens);
  saveUsage(usage);
}

function recordImageUsage(): void {
  const usage = getAIUsage();
  usage.images += 1;
  saveUsage(usage);
}

export function resetAIUsage(): void {
  saveUsage(emptyUsage());
}

export interface QuotaStatus {
  requestsUsed: number;
  requestsLimit: number;
  imagesUsed: number;
  imagesLimit: number;
  requestsExceeded: boolean;
  imagesExceeded: boolean;
}

export function quotaStatus(): QuotaStatus {
  const usage = getAIUsage();
  return {
    requestsUsed: usage.requests,
    requestsLimit: AI_QUOTA.dailyRequests,
    imagesUsed: usage.images,
    imagesLimit: AI_QUOTA.dailyImages,
    requestsExceeded: usage.requests >= AI_QUOTA.dailyRequests,
    imagesExceeded: usage.images >= AI_QUOTA.dailyImages,
  };
}

export function recordAIDiagnostic(task: string, model: string, error: unknown): void {
  const record: AIDiagnosticRecord = {
    id: `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    task,
    model,
    error: (error instanceof Error ? error.message : String(error)).slice(0, 400),
    createdAt: new Date().toISOString(),
  };
  try {
    const store = storage();
    if (!store) return;
    const parsed = JSON.parse(store.getItem(DIAGNOSTICS_KEY) ?? "[]") as AIDiagnosticRecord[];
    const next = [record, ...(Array.isArray(parsed) ? parsed : [])].slice(0, 30);
    store.setItem(DIAGNOSTICS_KEY, JSON.stringify(next));
  } catch {
    /* best-effort */
  }
}

export function getAIDiagnostics(): AIDiagnosticRecord[] {
  try {
    const parsed = JSON.parse(storage()?.getItem(DIAGNOSTICS_KEY) ?? "[]");
    return Array.isArray(parsed) ? (parsed as AIDiagnosticRecord[]) : [];
  } catch {
    return [];
  }
}

export function clearAIDiagnostics(): void {
  try {
    storage()?.removeItem(DIAGNOSTICS_KEY);
  } catch {
    /* best-effort */
  }
}

/* ------------------------------------------------------------------ */
/* Cache                                                               */
/* ------------------------------------------------------------------ */

const cache = new Map<string, unknown>();

function cacheKey(task: AITask, system: string, user: string, schemaName: string): string {
  return `${task}:${hashString(`${system}\n${user}\n${schemaName}`)}`;
}

function cacheGet(key: string): unknown | undefined {
  return cache.get(key);
}

function cacheSet(key: string, value: unknown): void {
  if (cache.size >= CACHE_LIMIT) {
    const first = cache.keys().next().value;
    if (first) cache.delete(first);
  }
  cache.set(key, value);
}

/* ------------------------------------------------------------------ */
/* Text generation                                                     */
/* ------------------------------------------------------------------ */

export interface StructuredRequest {
  task: Exclude<AITask, "image">;
  system: string;
  user: string;
  schemaName: string;
  schema: Record<string, unknown>;
  signal?: AbortSignal;
  useCache?: boolean;
}

export interface StructuredResult<T = unknown> {
  data: T | null;
  model: string;
  cached: boolean;
  error?: string;
}

function abortError(): Error {
  const error = new Error("AI request cancelled");
  error.name = "AbortError";
  return error;
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError());
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(abortError());
      },
      { once: true }
    );
  });
}

/**
 * One structured text generation with role-specific model routing, timeout,
 * retry/fallback, per-day quota, and an in-session cache. Never throws; callers
 * receive `data: null` and decide whether to use curated fallback content.
 */
export async function generateStructured<T = unknown>(request: StructuredRequest): Promise<StructuredResult<T>> {
  const config = modelForTask(request.task);
  if (!hasApiKey) {
    return { data: null, model: config.model, cached: false, error: "No OpenRouter API key configured" };
  }
  const quota = quotaStatus();
  if (quota.requestsExceeded) {
    return {
      data: null,
      model: config.model,
      cached: false,
      error: `Daily AI request limit reached (${quota.requestsLimit}).`,
    };
  }

  const key = cacheKey(request.task, request.system, request.user, request.schemaName);
  if (request.useCache !== false) {
    const cached = cacheGet(key);
    if (cached !== undefined) {
      return { data: cached as T, model: config.model, cached: true };
    }
  }

  const models = [config.model, ...config.fallbacks];
  const maxAttempts = Math.min(models.length, 1 + config.retries);
  let lastError: unknown;
  const inputTokens = estimateTokens(request.system) + estimateTokens(request.user);

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (request.signal?.aborted) {
      return { data: null, model: config.model, cached: false, error: "AI request cancelled" };
    }
    const model = models[attempt % models.length];
    const controller = new AbortController();
    const onAbort = () => controller.abort();
    request.signal?.addEventListener("abort", onAbort, { once: true });
    const timer = setTimeout(() => controller.abort(), config.timeoutMs);
    try {
      if (attempt > 0) await wait(220 * attempt, request.signal);
      const data = await chatJson({
        model,
        system: request.system,
        user: request.user,
        schemaName: request.schemaName,
        schema: request.schema,
        temperature: config.temperature,
        maxTokens: config.maxTokens,
        signal: controller.signal,
      });
      clearTimeout(timer);
      request.signal?.removeEventListener("abort", onAbort);
      recordTextUsage(model, inputTokens, estimateTokens(JSON.stringify(data)));
      cacheSet(key, data);
      return { data: data as T, model, cached: false };
    } catch (error) {
      clearTimeout(timer);
      request.signal?.removeEventListener("abort", onAbort);
      if (request.signal?.aborted) {
        return { data: null, model, cached: false, error: "AI request cancelled" };
      }
      lastError = error;
      recordAIDiagnostic(request.task, model, error);
    }
  }

  return {
    data: null,
    model: config.model,
    cached: false,
    error: lastError instanceof Error ? lastError.message : "AI generation failed",
  };
}

/* ------------------------------------------------------------------ */
/* Image generation                                                    */
/* ------------------------------------------------------------------ */

export interface ImageGenerationResult {
  dataUrl: string | null;
  model: string;
  error?: string;
}

export async function generateImageWithBudget(
  prompt: string,
  signal?: AbortSignal
): Promise<ImageGenerationResult> {
  if (!hasApiKey) return { dataUrl: null, model: IMAGE_ROLE.model, error: "No API key configured" };
  const quota = quotaStatus();
  if (quota.imagesExceeded) {
    return {
      dataUrl: null,
      model: IMAGE_ROLE.model,
      error: `Daily image limit reached (${quota.imagesLimit}).`,
    };
  }

  let lastError: unknown;
  for (let attempt = 0; attempt <= IMAGE_ROLE.retries; attempt++) {
    const controller = new AbortController();
    const onAbort = () => controller.abort();
    signal?.addEventListener("abort", onAbort, { once: true });
    const timer = setTimeout(() => controller.abort(), IMAGE_ROLE.timeoutMs);
    try {
      if (attempt > 0) await wait(350 * attempt, signal);
      const dataUrl = await generateImage({
        model: IMAGE_ROLE.model,
        prompt,
        aspectRatio: IMAGE_ROLE.aspectRatio,
        resolution: IMAGE_ROLE.resolution,
        signal: controller.signal,
      });
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
      if (!dataUrl) throw new Error("The image provider returned no image");
      recordImageUsage();
      return { dataUrl, model: IMAGE_ROLE.model };
    } catch (error) {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
      if (signal?.aborted) return { dataUrl: null, model: IMAGE_ROLE.model, error: "Image request cancelled" };
      lastError = error;
      recordAIDiagnostic("image", IMAGE_ROLE.model, error);
    }
  }
  return {
    dataUrl: null,
    model: IMAGE_ROLE.model,
    error: lastError instanceof Error ? lastError.message : "Image generation failed",
  };
}