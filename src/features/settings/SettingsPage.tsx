import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import SEO from "../../components/SEO";
import { LOCALES, type Locale } from "../../i18n/languages";
import { useLocale, useLocalizedPath, useSwitchLocale } from "../../i18n/useLocalizedNavigation";
import Button from "../../components/ui/Button";
import Panel from "../../components/ui/Panel";
import ProgressBar from "../../components/ui/ProgressBar";
import { hasApiKey } from "../../ai_handler/client";
import { AI_QUOTA, IMAGE_ROLE, MODEL_ROLES } from "../../ai/config";
import {
  clearAIDiagnostics,
  getAIDiagnostics,
  getAIUsage,
  quotaStatus,
  resetAIUsage,
} from "../../ai/gateway";
import { useGameStore } from "../../game/state/gameStore";
import { listSlots, storageEstimate } from "../../game/state/persistence";
import { cn, formatDate, titleCase } from "../../lib/format";
import type { UserSettings } from "../../game/domain/types";

function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description: string;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/40 p-3">
      <span>
        <span className="block text-sm font-semibold text-slate-200">{label}</span>
        <span className="mt-0.5 block text-[11px] leading-relaxed text-slate-500">{description}</span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 h-6 w-11 shrink-0 rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400",
          checked ? "border-amber-400 bg-amber-400/80" : "border-slate-600 bg-slate-800"
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-4.5 w-4.5 rounded-full bg-white transition-all",
            checked ? "left-[1.35rem]" : "left-0.5"
          )}
          style={{ height: "1.125rem", width: "1.125rem" }}
        />
      </button>
    </label>
  );
}

export default function SettingsPage() {
  const { t } = useTranslation();
  const locale = useLocale();
  const toLocalized = useLocalizedPath();
  const switchLocale = useSwitchLocale();
  const settings = useGameStore((state) => state.settings);
  const updateSettings = useGameStore((state) => state.updateSettings);
  const campaign = useGameStore((state) => state.campaign);
  const saveToSlot = useGameStore((state) => state.saveToSlot);
  const exportCampaignById = useGameStore((state) => state.exportCampaignById);
  const refreshSummary = useGameStore((state) => state.refreshSummary);
  const busy = useGameStore((state) => state.busy);
  const [, setRefreshKey] = useState(0);
  const [saveMessage, setSaveMessage] = useState("");

  const usage = getAIUsage();
  const quota = quotaStatus();
  const diagnostics = getAIDiagnostics();
  const storage = storageEstimate();
  const slots = campaign ? listSlots(campaign.id) : [];
  const activeCampaignAi = campaign?.aiEnabled ?? true;
  const activeCampaignImages = campaign?.imageGenerationEnabled ?? true;

  const storageMb = (storage.used / (1024 * 1024)).toFixed(2);

  const set = <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => {
    updateSettings({ [key]: value } as Partial<UserSettings>);
  };

  return (
    <div className="space-y-6 ls-fade-in">
      <SEO
        title={t("pagesMeta.settings.title")}
        description={t("pagesMeta.settings.description")}
      />
      <div>
        <p className="text-[11px] font-bold uppercase tracking-widest text-amber-400">Preferences</p>
        <h1 className="mt-1 font-cinzel text-3xl font-bold text-slate-100 sm:text-4xl">{t("common.settings")}</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-400">
          All settings are stored in this browser. The game is local-first: no account, no cloud sync, and no AWS
          configuration is required.
        </p>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Narrative AI" subtitle="AI writes prose and proposals. The deterministic engine owns every rule.">
          <div className="space-y-2">
            <Toggle
              checked={settings.aiEnabled}
              onChange={(value) => set("aiEnabled", value)}
              label="Enable AI generation"
              description="Scene prose, dialogue, lore, quest leads, and outcome narration. When off, the full bundled engine and fallback prose keep the game playable."
            />
            <Toggle
              checked={settings.imageGenerationEnabled}
              onChange={(value) => set("imageGenerationEnabled", value)}
              label="Generate scene artwork and portraits"
              description="Uses the image model on demand and caches results in IndexedDB. Bundled artwork is always used as a fallback."
            />
            <Toggle
              checked={settings.showHints}
              onChange={(value) => set("showHints", value)}
              label="Show quest hints and guidance"
              description="Displays hint blocks in the quest journal and action hints during scenes."
            />
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-slate-400">OpenRouter connection</span>
                <span className={hasApiKey ? "font-semibold text-emerald-300" : "font-semibold text-amber-300"}>
                  {hasApiKey ? "API key detected" : "No API key — offline mode"}
                </span>
              </div>
              <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
                {hasApiKey
                  ? "Text and image requests route through OpenRouter. The key is read from VITE_OPENROUTER_API_KEY at build time and is visible to the browser. Set a spend limit."
                  : "Add VITE_OPENROUTER_API_KEY to .env to enable live AI. The engine remains fully playable without it."}
              </p>
              {campaign && (!activeCampaignAi || !activeCampaignImages) && (
                <p className="mt-2 rounded-lg border border-amber-500/25 bg-amber-500/5 p-2 text-[10px] text-amber-200">
                  This campaign was created with {!activeCampaignAi ? "AI narrative disabled" : "AI artwork disabled"}.
                  Those choices are stored on the campaign and override the global toggles above.
                </p>
              )}
            </div>
          </div>
        </Panel>

        <Panel title={t("settings.language.title")} subtitle={t("settings.language.subtitle")}>
          <div className="space-y-3">
            <label className="block rounded-xl border border-slate-800 bg-slate-900/40 p-3">
              <span className="block text-xs font-semibold text-slate-200">{t("common.selectLanguage")}</span>
              <select
                value={locale}
                onChange={(event) => switchLocale(event.target.value as Locale)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
              >
                {LOCALES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.nativeName} ({item.label})
                  </option>
                ))}
              </select>
            </label>
            <p className="text-[11px] leading-relaxed text-slate-400">{t("settings.language.description")}</p>
          </div>
        </Panel>

        <Panel title="Accessibility & reading">
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block rounded-xl border border-slate-800 bg-slate-900/40 p-3">
                <span className="block text-xs font-semibold text-slate-200">Text size</span>
                <select
                  value={settings.textScale}
                  onChange={(event) => set("textScale", event.target.value as UserSettings["textScale"])}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-200 focus:border-amber-400 focus:outline-none"
                >
                  <option value="sm">Compact</option>
                  <option value="md">Default</option>
                  <option value="lg">Large</option>
                </select>
              </label>
              <label className="block rounded-xl border border-slate-800 bg-slate-900/40 p-3">
                <span className="block text-xs font-semibold text-slate-200">Contrast</span>
                <select
                  value={settings.contrast}
                  onChange={(event) => set("contrast", event.target.value as UserSettings["contrast"])}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-200 focus:border-amber-400 focus:outline-none"
                >
                  <option value="normal">Standard</option>
                  <option value="high">High contrast</option>
                </select>
              </label>
              <label className="block rounded-xl border border-slate-800 bg-slate-900/40 p-3">
                <span className="block text-xs font-semibold text-slate-200">Dialogue speed</span>
                <select
                  value={settings.dialogueSpeed}
                  onChange={(event) => set("dialogueSpeed", event.target.value as UserSettings["dialogueSpeed"])}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-200 focus:border-amber-400 focus:outline-none"
                >
                  <option value="slow">Slow typewriter</option>
                  <option value="normal">Normal typewriter</option>
                  <option value="fast">Fast typewriter</option>
                  <option value="instant">Instant text</option>
                </select>
              </label>
              <Toggle
                checked={settings.reducedMotion}
                onChange={(value) => set("reducedMotion", value)}
                label="Reduce motion"
                description="Disables typewriter reveal, large transitions, and decorative animation."
              />
            </div>
            <Toggle
              checked={settings.textToSpeech}
              onChange={(value) => set("textToSpeech", value)}
              label="Show text-to-speech controls"
              description="Adds a read-aloud button to story scenes when the browser supports speech synthesis."
            />
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3 text-[11px] leading-relaxed text-slate-400">
              Keyboard navigation and screen-reader labels are enabled throughout. Status indicators use icons and
              text, not colour alone. All critical actions also work on touch screens.
            </div>
          </div>
        </Panel>

        <Panel title="Player profile & content boundaries">
          <div className="space-y-3">
            <label className="block">
              <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-amber-300">Local display name</span>
              <input
                value={settings.profileName}
                onChange={(event) => set("profileName", event.target.value.slice(0, 60))}
                maxLength={60}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
              />
              <span className="mt-1 block text-[10px] text-slate-500">
                Used in the hub and profile only. Character names are stored per campaign.
              </span>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-amber-300">AI content boundaries</span>
              <textarea
                value={settings.contentBoundaries}
                onChange={(event) => set("contentBoundaries", event.target.value.slice(0, 1000))}
                rows={4}
                maxLength={1000}
                placeholder="e.g. no explicit sexual content; keep violence non-graphic; avoid cruelty to children or animals"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-amber-400 focus:outline-none"
              />
              <span className="mt-1 block text-[10px] text-slate-500">
                Injected into every AI context alongside each campaign's own restrictions. It does not retroactively
                rewrite existing saves.
              </span>
            </label>
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Applied immediately</p>
              <p className="mt-1 text-[11px] text-slate-400">
                Text size: {titleCase(settings.textScale)} · Contrast: {settings.contrast} · Dialogue:{" "}
                {settings.dialogueSpeed} · Motion: {settings.reducedMotion ? "reduced" : "standard"}
              </p>
            </div>
          </div>
        </Panel>

        <Panel title="Save data & storage">
          <div className="space-y-3">
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Local storage used</span>
                <span className="font-mono text-slate-200">{storageMb} MB</span>
              </div>
              <ProgressBar
                className="mt-1.5"
                value={Math.min(storage.used, 5 * 1024 * 1024)}
                max={5 * 1024 * 1024}
                tone={storage.used > 4 * 1024 * 1024 ? "rose" : "amber"}
                height="sm"
              />
              <p className="mt-1 text-[10px] text-slate-500">
                Campaign snapshots live in localStorage. Generated artwork is stored separately in IndexedDB.
              </p>
            </div>
            {campaign ? (
              <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3">
                <p className="text-sm font-semibold text-slate-200">{campaign.name}</p>
                <p className="text-[11px] text-slate-500">
                  {campaign.world.name} · {campaign.chronicle.length} chronicle entries · {slots.length} save slots ·
                  revision {campaign.revision}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      const result = saveToSlot("Settings save");
                      setSaveMessage(result.message);
                    }}
                  >
                    💾 Manual save
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => exportCampaignById(campaign.id)}>
                    Export campaign
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => void refreshSummary()} disabled={busy}>
                    Re-summarise
                  </Button>
                  <Link
                    to={toLocalized("/campaigns")}
                    className="inline-flex items-center rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-amber-500/40"
                  >
                    Manage saves
                  </Link>
                </div>
                {saveMessage && <p className="mt-2 text-[11px] text-slate-400">{saveMessage}</p>}
                <p className="mt-2 text-[10px] text-slate-500">Last played {formatDate(campaign.lastPlayedAt)}.</p>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                No campaign is currently loaded. Open My Campaigns to load a save or create a new one.
              </p>
            )}
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3 text-[10px] leading-relaxed text-slate-500">
              Saves are versioned. Outdated snapshots are migrated on load. A damaged primary save falls back to the
              newest automatic backup. Concurrent tabs are detected and paused rather than overwriting each other.
            </div>
          </div>
        </Panel>
      </div>

      <Panel title="AI usage & model routing" subtitle="Each task has its own model, temperature, token budget, timeout, and retry policy.">
        <div className="grid gap-3 lg:grid-cols-2">
          <div className="space-y-3">
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-300">Daily text requests</span>
                <span className="font-mono text-slate-200">{usage.requests}/{AI_QUOTA.dailyRequests}</span>
              </div>
              <ProgressBar className="mt-1" value={usage.requests} max={AI_QUOTA.dailyRequests} tone={quota.requestsExceeded ? "rose" : "amber"} height="sm" />
              <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-300">Daily images</span>
                <span className="font-mono text-slate-200">{usage.images}/{AI_QUOTA.dailyImages}</span>
              </div>
              <ProgressBar className="mt-1" value={usage.images} max={AI_QUOTA.dailyImages} tone={quota.imagesExceeded ? "rose" : "sky"} height="sm" />
              <p className="mt-2 text-[10px] text-slate-500">
                Estimated spend today: ${usage.estimatedCost.toFixed(4)} · input {usage.inputTokens} tokens · output {usage.outputTokens} tokens.
                Cost is an estimate based on public list prices.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    resetAIUsage();
                    setRefreshKey((value) => value + 1);
                  }}
                >
                  Reset usage counter
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    clearAIDiagnostics();
                    setRefreshKey((value) => value + 1);
                  }}
                >
                  Clear diagnostics
                </Button>
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-800 bg-slate-900/40 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Recent AI failures</p>
              {diagnostics.length === 0 ? (
                <p className="mt-1 text-[11px] text-slate-500">No failures recorded. Failures never block the game; curated fallbacks are used.</p>
              ) : (
                <ul className="mt-1 space-y-1">
                  {diagnostics.slice(0, 8).map((diagnostic) => (
                    <li key={diagnostic.id} className="rounded border border-slate-800 bg-slate-950/60 p-1.5 text-[10px]">
                      <p className="font-semibold text-slate-300">{diagnostic.task} · {diagnostic.model}</p>
                      <p className="text-slate-500">{diagnostic.error}</p>
                      <p className="text-[9px] text-slate-600">{formatDate(diagnostic.createdAt)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full min-w-[420px] text-left text-[11px]">
              <caption className="sr-only">AI model roles and routing configuration</caption>
              <thead className="bg-slate-900 text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-2 py-2">Task</th>
                  <th className="px-2 py-2">Model</th>
                  <th className="px-2 py-2">Temp</th>
                  <th className="px-2 py-2">Tokens</th>
                  <th className="px-2 py-2">Timeout</th>
                </tr>
              </thead>
              <tbody>
                {Object.values(MODEL_ROLES).map((role) => (
                  <tr key={role.task} className="border-t border-slate-800 align-top">
                    <td className="px-2 py-2">
                      <p className="font-semibold capitalize text-slate-200">{role.task}</p>
                      <p className="text-[9px] text-slate-500">{role.description}</p>
                    </td>
                    <td className="px-2 py-2 font-mono text-[10px] text-amber-200">{role.model}</td>
                    <td className="px-2 py-2 font-mono text-slate-400">{role.temperature}</td>
                    <td className="px-2 py-2 font-mono text-slate-400">{role.maxTokens}</td>
                    <td className="px-2 py-2 font-mono text-slate-400">{Math.round(role.timeoutMs / 1000)}s</td>
                  </tr>
                ))}
                <tr className="border-t border-slate-800">
                  <td className="px-2 py-2">
                    <p className="font-semibold text-slate-200">image</p>
                    <p className="text-[9px] text-slate-500">{IMAGE_ROLE.description}</p>
                  </td>
                  <td className="px-2 py-2 font-mono text-[10px] text-amber-200">{IMAGE_ROLE.model}</td>
                  <td className="px-2 py-2 text-slate-500">—</td>
                  <td className="px-2 py-2 text-slate-500">—</td>
                  <td className="px-2 py-2 font-mono text-slate-400">{Math.round(IMAGE_ROLE.timeoutMs / 1000)}s</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
          Override models with VITE_MODEL_NARRATIVE, VITE_MODEL_DIALOGUE, VITE_MODEL_OUTCOME, VITE_MODEL_INTERPRET,
          VITE_MODEL_WORLD, VITE_MODEL_QUEST, VITE_MODEL_SUMMARY, VITE_IMAGE_MODEL, VITE_AI_DAILY_LIMIT, and
          VITE_AI_DAILY_IMAGES. Text models must support structured outputs on OpenRouter.
        </p>
      </Panel>

      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-[11px] leading-relaxed text-slate-500">
        Literal Storyboard is an educational, local-first RPG. It does not create an account, upload campaigns, or
        require AWS services. AI requests go directly from this browser to OpenRouter and are subject to that
        provider's policies. Use the content boundaries control and your OpenRouter spend limits.
      </div>
    </div>
  );
}