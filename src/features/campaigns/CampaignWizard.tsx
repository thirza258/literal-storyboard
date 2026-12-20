import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import SEO from "../../components/SEO";
import { useLocalizedPath } from "../../i18n/useLocalizedNavigation";
import Button from "../../components/ui/Button";
import Panel from "../../components/ui/Panel";
import ProgressBar from "../../components/ui/ProgressBar";
import {
  ANCESTRIES,
  BACKGROUNDS,
  CAMPAIGN_TEMPLATES,
  CLASSES,
  COMPANION_ARCHETYPES,
  DIFFICULTY_CONFIG,
  PERSONALITY_TRAITS,
  blankAttributes,
} from "../../game/data/characterOptions";
import { NARRATIVE_STYLES, THEMES, THEME_OPTIONS } from "../../game/data/themes";
import { hasApiKey } from "../../ai_handler/client";
import { previewAttributes } from "../../game/campaignFactory";
import { useGameStore } from "../../game/state/gameStore";
import type {
  AttributeKey,
  Attributes,
  CampaignCreationConfig,
  Difficulty,
  GameMode,
  NarrativeStyleId,
  ThemeId,
  WorldSize,
} from "../../game/domain/types";
import { cn, titleCase } from "../../lib/format";

const ATTRIBUTE_LABELS: Record<AttributeKey, { label: string; description: string; icon: string }> = {
  strength: { label: "Strength", description: "Physical checks, carrying capacity, melee force.", icon: "💪" },
  dexterity: { label: "Dexterity", description: "Agility, stealth, ranged actions, initiative.", icon: "🏃" },
  intelligence: { label: "Intelligence", description: "Investigation, knowledge, puzzles, deduction.", icon: "🧠" },
  wisdom: { label: "Wisdom", description: "Perception, intuition, survival, first aid.", icon: "👁️" },
  charisma: { label: "Charisma", description: "Persuasion, negotiation, leadership.", icon: "🎭" },
  constitution: { label: "Constitution", description: "Health, endurance, resistance, carry weight.", icon: "❤️" },
  arcana: { label: "Arcana", description: "Magical knowledge and spell checks.", icon: "✨" },
};

const STEPS = ["World", "Character", "Party & Review"];
const BASE_TOTAL = 8 * 7;
const POINT_BUDGET = 12;

function recommendedAttributes(classId: string): Attributes {
  const attributes = blankAttributes(8);
  const klass = CLASSES.find((item) => item.id === classId) ?? CLASSES[0];
  const priorities: AttributeKey[] = [
    klass.primary[0],
    klass.primary[1],
    "constitution",
    "wisdom",
    "dexterity",
    "charisma",
  ];
  let remaining = POINT_BUDGET;
  let cursor = 0;
  while (remaining > 0) {
    const key = priorities[cursor % priorities.length];
    if (attributes[key] < 16) {
      attributes[key] += 1;
      remaining -= 1;
    }
    cursor += 1;
    if (cursor > 200) break;
  }
  return attributes;
}

function randomSeed(): string {
  const cryptoObj = typeof crypto !== "undefined" ? crypto : undefined;
  if (cryptoObj?.getRandomValues) {
    const values = new Uint32Array(1);
    cryptoObj.getRandomValues(values);
    return `seed-${values[0].toString(36)}`;
  }
  return `seed-${Math.random().toString(36).slice(2, 10)}`;
}

interface CampaignWizardProps {
  customPreset?: boolean;
}

export default function CampaignWizard({ customPreset = false }: CampaignWizardProps) {
  const { t } = useTranslation();
  const toLocalized = useLocalizedPath();
  const navigate = useNavigate();
  const createNewCampaign = useGameStore((state) => state.createNewCampaign);
  const startingTemplate = customPreset
    ? CAMPAIGN_TEMPLATES.find((template) => template.id === "custom") ?? CAMPAIGN_TEMPLATES[0]
    : CAMPAIGN_TEMPLATES[0];

  const [step, setStep] = useState(0);
  const [templateId, setTemplateId] = useState(startingTemplate.id);
  const [name, setName] = useState("");
  const [worldName, setWorldName] = useState("");
  const [mode, setMode] = useState<GameMode>(startingTemplate.mode);
  const [theme, setTheme] = useState<ThemeId>(startingTemplate.theme);
  const [narrativeStyle, setNarrativeStyle] = useState<NarrativeStyleId>(startingTemplate.narrativeStyle);
  const [worldSize, setWorldSize] = useState<WorldSize>("medium");
  const [difficulty, setDifficulty] = useState<Difficulty>(startingTemplate.difficulty);
  const [aiEnabled, setAiEnabled] = useState(true);
  const [imageGenerationEnabled, setImageGenerationEnabled] = useState(true);
  const [customLore, setCustomLore] = useState(customPreset ? "" : startingTemplate.premise);
  const [restrictions, setRestrictions] = useState(
    customPreset ? "" : startingTemplate.restrictions
  );
  const [seed, setSeed] = useState(randomSeed);
  const [companionId, setCompanionId] = useState(
    startingTemplate.startingCompanionArchetypeId ?? COMPANION_ARCHETYPES[0].id
  );
  const [startingLocationType, setStartingLocationType] = useState<CampaignCreationConfig["startingLocationType"]>("capital");

  const [playerName, setPlayerName] = useState("");
  const [ancestry, setAncestry] = useState(ANCESTRIES[0].id);
  const [background, setBackground] = useState("adventurer");
  const [classId, setClassId] = useState(CLASSES[0].id);
  const [traits, setTraits] = useState<string[]>(["Honest", "Curious", "Pragmatic"]);
  const [attributes, setAttributes] = useState<Attributes>(recommendedAttributes(CLASSES[0].id));
  const [history, setHistory] = useState(BACKGROUNDS.find((item) => item.id === "adventurer")?.history ?? "");
  const [error, setError] = useState("");

  const selectedTemplate = CAMPAIGN_TEMPLATES.find((template) => template.id === templateId);
  const ancestryDef = ANCESTRIES.find((item) => item.id === ancestry) ?? ANCESTRIES[0];
  const backgroundDef = BACKGROUNDS.find((item) => item.id === background) ?? BACKGROUNDS[7];
  const classDef = CLASSES.find((item) => item.id === classId) ?? CLASSES[0];
  const companion = COMPANION_ARCHETYPES.find((item) => item.id === companionId) ?? COMPANION_ARCHETYPES[0];
  const themeDef = THEMES[theme];

  const spent = useMemo(
    () => Object.values(attributes).reduce((sum, value) => sum + value, 0) - BASE_TOTAL,
    [attributes]
  );
  const finalAttributes = useMemo(
    () => previewAttributes({
      name,
      worldName,
      mode,
      theme,
      narrativeStyle,
      worldSize,
      difficulty,
      templateId,
      aiEnabled,
      imageGenerationEnabled,
      customLore,
      restrictions,
      seed,
      player: {
        name: playerName,
        ancestry,
        background,
        classId,
        personalityTraits: traits,
        attributes,
        history,
      },
      startingCompanionArchetypeId: companionId,
      startingLocationType,
    }),
    [ancestry, attributes, background, classId, customLore, difficulty, history, imageGenerationEnabled, mode, narrativeStyle, playerName, restrictions, seed, templateId, theme, traits, worldName, worldSize, aiEnabled, name, companionId, startingLocationType]
  );

  const chooseTemplate = (id: string) => {
    const template = CAMPAIGN_TEMPLATES.find((item) => item.id === id);
    if (!template) return;
    setTemplateId(id);
    setMode(template.mode);
    setTheme(template.theme);
    setNarrativeStyle(template.narrativeStyle);
    setDifficulty(template.difficulty);
    setCustomLore(template.premise);
    setRestrictions(template.restrictions);
    if (template.startingCompanionArchetypeId) setCompanionId(template.startingCompanionArchetypeId);
    if (id === "custom") setStep(0);
  };

  const chooseBackground = (id: string) => {
    const next = BACKGROUNDS.find((item) => item.id === id);
    if (!next) return;
    const previous = BACKGROUNDS.find((item) => item.id === background);
    if (!history.trim() || history === previous?.history) setHistory(next.history);
    setBackground(id);
    if (customPreset) setStartingLocationType("town");
  };

  const chooseClass = (id: string) => {
    setClassId(id);
    setAttributes(recommendedAttributes(id));
  };

  const adjustAttribute = (key: AttributeKey, delta: number) => {
    setAttributes((current) => {
      const next = { ...current };
      const proposed = next[key] + delta;
      if (proposed < 8 || proposed > 16) return current;
      const nextSpent = Object.values(next).reduce((sum, value) => sum + value, 0) - BASE_TOTAL + delta;
      if (nextSpent > POINT_BUDGET) return current;
      next[key] = proposed;
      return next;
    });
  };

  const toggleTrait = (trait: string) => {
    setTraits((current) => {
      if (current.includes(trait)) return current.filter((item) => item !== trait);
      if (current.length >= 4) return current;
      return [...current, trait];
    });
  };

  const validate = (): string | undefined => {
    if (!name.trim()) return "Give your campaign a name.";
    if (!playerName.trim()) return "Give your adventurer a name.";
    if (spent !== POINT_BUDGET) return `Spend all ${POINT_BUDGET} attribute points (${POINT_BUDGET - spent} remaining).`;
    if (traits.length === 0) return "Choose at least one personality trait.";
    if (!seed.trim()) return "A world seed is required.";
    return undefined;
  };

  const create = () => {
    const problem = validate();
    if (problem) {
      setError(problem);
      setStep(step === 0 ? 1 : step);
      return;
    }
    setError("");
    const config: CampaignCreationConfig = {
      name: name.trim(),
      worldName: worldName.trim(),
      mode,
      theme,
      narrativeStyle,
      worldSize,
      difficulty,
      templateId,
      aiEnabled,
      imageGenerationEnabled,
      customLore,
      restrictions,
      seed: seed.trim(),
      player: {
        name: playerName.trim(),
        ancestry,
        background,
        classId,
        personalityTraits: traits,
        attributes,
        history,
      },
      startingCompanionArchetypeId: companionId,
      startingLocationType,
    };
    try {
      const campaign = createNewCampaign(config);
      navigate(toLocalized(`/play/${campaign.id}/world`));
    } catch (error) {
      setError(
        error instanceof Error
          ? `The world could not be generated: ${error.message}`
          : "The world could not be generated. Try a different seed."
      );
    }
  };

  const goNext = () => {
    if (step === 0) {
      if (!name.trim()) {
        setError("Give your campaign a name before continuing.");
        return;
      }
      setError("");
      setStep(1);
      return;
    }
    if (step === 1) {
      if (!playerName.trim()) {
        setError("Give your adventurer a name.");
        return;
      }
      if (spent !== POINT_BUDGET) {
        setError(`Spend all ${POINT_BUDGET} attribute points.`);
        return;
      }
      setError("");
      setStep(2);
      return;
    }
    create();
  };

  return (
    <div className="space-y-6 ls-fade-in">
      <SEO
        title={customPreset ? t("pagesMeta.creator.title") : t("pagesMeta.new.title")}
        description={customPreset ? t("pagesMeta.creator.description") : t("pagesMeta.new.description")}
      />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
            {customPreset ? "Adventure Creator" : "Campaign creation"}
          </p>
          <h1 className="mt-1 font-cinzel text-3xl font-bold text-slate-100 sm:text-4xl">
            {customPreset ? "Build your own adventure" : "Generate a new world"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            {customPreset
              ? "Start from your own premise and restrictions. The engine will still generate a valid, connected world around it."
              : "Pick a template or customise every layer. World generation is seeded and reproducible; all mechanics remain deterministic."}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs">
          <span className="text-slate-500">OpenRouter</span>{" "}
          <span className={hasApiKey ? "text-emerald-300" : "text-amber-300"}>
            {hasApiKey ? "connected" : "offline mode"}
          </span>
        </div>
      </div>

      <ol className="grid gap-2 sm:grid-cols-3" aria-label="Campaign creation steps">
        {STEPS.map((label, index) => (
          <li key={label}>
            <button
              type="button"
              onClick={() => setStep(index)}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400",
                index === step
                  ? "border-amber-400/60 bg-amber-500/10"
                  : index < step
                    ? "border-emerald-500/30 bg-emerald-500/5"
                    : "border-slate-800 bg-slate-950/60"
              )}
              aria-current={index === step ? "step" : undefined}
            >
              <span
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold",
                  index === step
                    ? "bg-amber-400 text-slate-950"
                    : index < step
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-slate-800 text-slate-400"
                )}
              >
                {index < step ? "✓" : index + 1}
              </span>
              <span className="text-sm font-semibold">{label}</span>
            </button>
          </li>
        ))}
      </ol>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-950/60 p-3 text-sm text-rose-100">
          {error}
        </div>
      )}

      {step === 0 && (
        <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-5">
            <Panel title="Start from a template" subtitle="Templates preset the world and tone. You can change everything afterward.">
              <div className="grid gap-2 sm:grid-cols-2">
                {CAMPAIGN_TEMPLATES.map((template) => (
                  <button
                    key={template.id}
                    type="button"
                    onClick={() => chooseTemplate(template.id)}
                    className={cn(
                      "rounded-xl border p-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400",
                      template.id === templateId
                        ? "border-amber-400/70 bg-amber-500/10"
                        : "border-slate-800 bg-slate-900/50 hover:border-amber-500/40"
                    )}
                    aria-pressed={template.id === templateId}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-cinzel text-sm font-bold text-amber-200">{template.label}</span>
                      <span className="rounded bg-black/40 px-1.5 py-0.5 text-[10px] uppercase text-slate-400">
                        {template.mode}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{template.description}</p>
                  </button>
                ))}
              </div>
            </Panel>

            <Panel title="Campaign basics">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-amber-300">Campaign name *</span>
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="The Crown of Ash"
                    maxLength={80}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-amber-300">World name</span>
                  <input
                    value={worldName}
                    onChange={(event) => setWorldName(event.target.value)}
                    placeholder="Leave blank to generate"
                    maxLength={80}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-amber-300">Game mode</span>
                  <select
                    value={mode}
                    onChange={(event) => setMode(event.target.value as GameMode)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                  >
                    <option value="story">Story Campaign</option>
                    <option value="open">Open World Adventure</option>
                    <option value="classic">Classic Journey</option>
                    <option value="custom">Custom Adventure</option>
                  </select>
                  <span className="mt-1 block text-[11px] text-slate-500">
                    {mode === "story"
                      ? "Three chapters, a main quest, and multiple endings."
                      : mode === "open"
                        ? "No forced main line. Explore and build your own goals."
                        : mode === "classic"
                          ? "The original dice route, upgraded with checks and progression."
                          : "Your premise and restrictions, built into a playable world."}
                  </span>
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-amber-300">World theme</span>
                  <select
                    value={theme}
                    onChange={(event) => setTheme(event.target.value as ThemeId)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                  >
                    {THEME_OPTIONS.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-amber-300">Narrative style</span>
                  <select
                    value={narrativeStyle}
                    onChange={(event) => setNarrativeStyle(event.target.value as NarrativeStyleId)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                  >
                    {NARRATIVE_STYLES.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <span className="mt-1 block text-[11px] text-slate-500">
                    {NARRATIVE_STYLES.find((item) => item.id === narrativeStyle)?.description}
                  </span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-amber-300">World size</span>
                    <select
                      value={worldSize}
                      onChange={(event) => setWorldSize(event.target.value as WorldSize)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                    >
                      <option value="small">Small · 14 locations</option>
                      <option value="medium">Medium · 22 locations</option>
                      <option value="large">Large · 32 locations</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-amber-300">Difficulty</span>
                    <select
                      value={difficulty}
                      onChange={(event) => setDifficulty(event.target.value as Difficulty)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                    >
                      {Object.entries(DIFFICULTY_CONFIG).map(([id, config]) => (
                        <option key={id} value={id}>
                          {config.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className="block">
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-amber-300">Starting location</span>
                  <select
                    value={startingLocationType}
                    onChange={(event) => setStartingLocationType(event.target.value as CampaignCreationConfig["startingLocationType"])}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                  >
                    <option value="capital">Capital city</option>
                    <option value="town">Market town</option>
                    <option value="village">Village</option>
                    <option value="port">Harbour</option>
                    <option value="fortress">Fortress</option>
                    <option value="forest-camp">Forest camp</option>
                    <option value="temple">Temple</option>
                  </select>
                </label>
                <div className="sm:col-span-2">
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-amber-300">World seed</span>
                  <div className="flex gap-2">
                    <input
                      value={seed}
                      onChange={(event) => setSeed(event.target.value)}
                      maxLength={120}
                      className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 font-mono text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
                    />
                    <Button variant="ghost" size="sm" onClick={() => setSeed(randomSeed())}>
                      🎲 New seed
                    </Button>
                  </div>
                  <span className="mt-1 block text-[11px] text-slate-500">
                    The same seed and settings reproduce the same base geography, factions, and NPC identities.
                  </span>
                </div>
              </div>
            </Panel>

            <Panel title="AI & content preferences">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-800 bg-slate-900/40 p-3">
                  <input
                    type="checkbox"
                    checked={aiEnabled}
                    onChange={(event) => setAiEnabled(event.target.checked)}
                    className="mt-1 h-4 w-4 accent-amber-400"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-slate-200">AI narrative generation</span>
                    <span className="mt-0.5 block text-[11px] text-slate-500">
                      Scene prose, dialogue, lore, and quest leads. Turn off for a fully offline bundled experience.
                    </span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-800 bg-slate-900/40 p-3">
                  <input
                    type="checkbox"
                    checked={imageGenerationEnabled}
                    onChange={(event) => setImageGenerationEnabled(event.target.checked)}
                    className="mt-1 h-4 w-4 accent-amber-400"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-slate-200">AI scene artwork</span>
                    <span className="mt-0.5 block text-[11px] text-slate-500">
                      Generates backgrounds and portraits on demand. Uses extra model credits; bundled art always remains.
                    </span>
                  </span>
                </label>
                <label className="sm:col-span-2">
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-amber-300">Custom lore / premise</span>
                  <textarea
                    value={customLore}
                    onChange={(event) => setCustomLore(event.target.value)}
                    rows={3}
                    maxLength={2000}
                    placeholder="The world's history, central conflict, or the premise you want the engine to honour."
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-amber-400 focus:outline-none"
                  />
                </label>
                <label className="sm:col-span-2">
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-amber-300">Content boundaries</span>
                  <input
                    value={restrictions}
                    onChange={(event) => setRestrictions(event.target.value)}
                    maxLength={500}
                    placeholder="e.g. no explicit content; keep violence non-graphic; romance is fine"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-amber-400 focus:outline-none"
                  />
                </label>
              </div>
            </Panel>
          </div>

          <aside className="space-y-4">
            <Panel title="World preview" className="sticky top-20">
              <div
                className="rounded-xl border p-4"
                style={{
                  borderColor: `${themeDef.palette[0]}55`,
                  background: `linear-gradient(135deg, ${themeDef.palette[1]}33, #0b0b12)`,
                }}
              >
                <p className="text-[10px] uppercase tracking-widest text-slate-400">{themeDef.label}</p>
                <h3 className="mt-1 font-cinzel text-xl font-bold text-amber-100">
                  {worldName.trim() || "A generated realm"}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">{themeDef.description}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {themeDef.palette.map((colour) => (
                    <span
                      key={colour}
                      className="h-5 w-5 rounded-full border border-white/20"
                      style={{ backgroundColor: colour }}
                      aria-label={`Theme colour ${colour}`}
                    />
                  ))}
                </div>
              </div>
              <dl className="mt-4 space-y-2 text-xs">
                <div className="flex justify-between gap-3 border-b border-slate-800/70 pb-2">
                  <dt className="text-slate-500">Mode</dt>
                  <dd className="text-slate-200">{titleCase(mode)}</dd>
                </div>
                <div className="flex justify-between gap-3 border-b border-slate-800/70 pb-2">
                  <dt className="text-slate-500">Tone</dt>
                  <dd className="text-slate-200">{NARRATIVE_STYLES.find((item) => item.id === narrativeStyle)?.label}</dd>
                </div>
                <div className="flex justify-between gap-3 border-b border-slate-800/70 pb-2">
                  <dt className="text-slate-500">Difficulty</dt>
                  <dd className="text-slate-200">{DIFFICULTY_CONFIG[difficulty].label}</dd>
                </div>
                <div className="flex justify-between gap-3 border-b border-slate-800/70 pb-2">
                  <dt className="text-slate-500">Size</dt>
                  <dd className="text-slate-200">{titleCase(worldSize)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">AI</dt>
                  <dd className={aiEnabled ? "text-emerald-300" : "text-amber-300"}>
                    {aiEnabled ? "Narrative + validation" : "Offline library"}
                  </dd>
                </div>
              </dl>
              <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
                {selectedTemplate?.description}
              </p>
            </Panel>
          </aside>
        </div>
      )}

      {step === 1 && (
        <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-5">
            <Panel title="Who are you?" subtitle="Your background and class shape starting skills, abilities, and equipment.">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-amber-300">Adventurer name *</span>
                  <input
                    value={playerName}
                    onChange={(event) => setPlayerName(event.target.value)}
                    maxLength={60}
                    placeholder="A name the realm will remember"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-amber-400 focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-amber-300">Ancestry</span>
                  <select
                    value={ancestry}
                    onChange={(event) => setAncestry(event.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                  >
                    {ANCESTRIES.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                  <span className="mt-1 block text-[11px] text-slate-500">{ancestryDef.description}</span>
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-amber-300">Background</span>
                  <select
                    value={background}
                    onChange={(event) => chooseBackground(event.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                  >
                    {BACKGROUNDS.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                  <span className="mt-1 block text-[11px] text-slate-500">{backgroundDef.description}</span>
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-amber-300">Personal history</span>
                  <textarea
                    value={history}
                    onChange={(event) => setHistory(event.target.value)}
                    rows={3}
                    maxLength={1200}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
                  />
                </label>
              </div>
            </Panel>

            <Panel
              title="Class"
              subtitle="Classes determine your starting abilities, skill focus, and combat role."
              actions={
                <Button variant="ghost" size="sm" onClick={() => setAttributes(recommendedAttributes(classId))}>
                  Reset recommended stats
                </Button>
              }
            >
              <div className="grid gap-2 sm:grid-cols-2">
                {CLASSES.map((klass) => (
                  <button
                    key={klass.id}
                    type="button"
                    onClick={() => chooseClass(klass.id)}
                    className={cn(
                      "rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400",
                      klass.id === classId
                        ? "border-amber-400/70 bg-amber-500/10"
                        : "border-slate-800 bg-slate-900/40 hover:border-amber-500/40"
                    )}
                    aria-pressed={klass.id === classId}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-cinzel text-sm font-bold text-amber-200">{klass.label}</span>
                      <span className="rounded bg-black/40 px-1.5 py-0.5 text-[10px] uppercase text-slate-400">
                        {klass.primary.map(titleCase).join(" / ")}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">{klass.description}</p>
                    <p className="mt-1.5 text-[10px] text-slate-500">{klass.combatRole}</p>
                  </button>
                ))}
              </div>
            </Panel>

            <Panel
              title="Attributes"
              subtitle={`Base 8, up to 16 at creation. ${spent}/${POINT_BUDGET} points allocated. Ancestry and background bonuses apply on top.`}
            >
              <div className="space-y-2">
                {(Object.keys(ATTRIBUTE_LABELS) as AttributeKey[]).map((key) => {
                  const info = ATTRIBUTE_LABELS[key];
                  const base = attributes[key];
                  const final = finalAttributes[key];
                  return (
                    <div key={key} className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/40 p-2.5">
                      <span className="text-lg" aria-hidden="true">{info.icon}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="text-sm font-semibold text-slate-200">{info.label}</p>
                          <p className="font-mono text-xs text-slate-400">
                            {base} base → <span className="font-bold text-amber-200">{final}</span>
                            <span className="ml-1 text-[10px] text-slate-500">({final >= 10 ? "+" : ""}{Math.floor((final - 10) / 2)})</span>
                          </p>
                        </div>
                        <p className="text-[10px] text-slate-500">{info.description}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => adjustAttribute(key, -1)}
                          disabled={base <= 8}
                          className="h-7 w-7 rounded border border-slate-700 text-sm text-slate-300 hover:border-amber-500 disabled:opacity-30"
                          aria-label={`Decrease ${info.label}`}
                        >
                          −
                        </button>
                        <button
                          type="button"
                          onClick={() => adjustAttribute(key, 1)}
                          disabled={base >= 16 || spent >= POINT_BUDGET}
                          className="h-7 w-7 rounded border border-slate-700 text-sm text-slate-300 hover:border-amber-500 disabled:opacity-30"
                          aria-label={`Increase ${info.label}`}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <ProgressBar
                className="mt-4"
                value={spent}
                max={POINT_BUDGET}
                tone={spent === POINT_BUDGET ? "emerald" : "amber"}
                label="Attribute points"
                valueLabel={`${spent} / ${POINT_BUDGET}`}
              />
            </Panel>

            <Panel title="Personality" subtitle="Choose up to four traits. NPCs and companions react to how consistently you play them.">
              <div className="flex flex-wrap gap-2">
                {PERSONALITY_TRAITS.map((trait) => {
                  const selected = traits.includes(trait);
                  return (
                    <button
                      key={trait}
                      type="button"
                      onClick={() => toggleTrait(trait)}
                      aria-pressed={selected}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400",
                        selected
                          ? "border-amber-400/70 bg-amber-400/20 text-amber-100"
                          : "border-slate-700 bg-slate-900/60 text-slate-400 hover:border-slate-500"
                      )}
                    >
                      {trait}
                    </button>
                  );
                })}
              </div>
            </Panel>
          </div>

          <aside className="space-y-4">
            <Panel title="Character sheet" className="sticky top-20">
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-amber-500/40 bg-slate-900 font-cinzel text-lg font-bold text-amber-300">
                  {playerName.trim().slice(0, 2).toUpperCase() || "??"}
                </div>
                <div>
                  <p className="font-cinzel text-lg font-bold text-slate-100">{playerName.trim() || "Unnamed adventurer"}</p>
                  <p className="text-xs text-slate-400">
                    {ancestryDef.label} · {backgroundDef.label} · {classDef.label}
                  </p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-2">
                  <p className="text-[10px] uppercase text-slate-500">HP</p>
                  <p className="font-bold text-slate-100">
                    {classDef.hpBase + Math.max(0, Math.floor((finalAttributes.constitution - 10) / 2)) * 2}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-2">
                  <p className="text-[10px] uppercase text-slate-500">Gold</p>
                  <p className="font-bold text-slate-100">{Math.round(backgroundDef.gold * DIFFICULTY_CONFIG[difficulty].goldModifier)}</p>
                </div>
                <div className="col-span-2 rounded-lg border border-slate-800 bg-slate-900/50 p-2">
                  <p className="text-[10px] uppercase text-slate-500">Abilities</p>
                  <p className="mt-0.5 text-slate-200">{classDef.abilities.map((id) => id.replace(/-/g, " ")).join(", ")}</p>
                </div>
                <div className="col-span-2 rounded-lg border border-slate-800 bg-slate-900/50 p-2">
                  <p className="text-[10px] uppercase text-slate-500">Starting kit</p>
                  <p className="mt-0.5 text-slate-200">{[...new Set([...classDef.startingItems, ...backgroundDef.items])].map((id) => id.replace(/-/g, " ")).join(", ")}</p>
                </div>
              </div>
            </Panel>
          </aside>
        </div>
      )}

      {step === 2 && (
        <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-5">
            <Panel title="Choose a starting companion" subtitle="Each companion has their own history, skills, relationship, and personal quest.">
              <div className="grid gap-3 sm:grid-cols-2">
                {COMPANION_ARCHETYPES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCompanionId(item.id)}
                    className={cn(
                      "rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400",
                      item.id === companionId
                        ? "border-amber-400/70 bg-amber-500/10"
                        : "border-slate-800 bg-slate-900/40 hover:border-amber-500/40"
                    )}
                    aria-pressed={item.id === companionId}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-cinzel text-sm font-bold text-amber-200">{item.name}</span>
                      <span className="rounded bg-black/40 px-1.5 py-0.5 text-[10px] uppercase text-slate-400">{item.role}</span>
                    </div>
                    <p className="text-[11px] text-slate-500">{item.title}</p>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">{item.description}</p>
                    <p className="mt-2 text-[10px] text-slate-500">{item.combatRole}</p>
                  </button>
                ))}
              </div>
            </Panel>

            <Panel title="Review" subtitle="This is what the engine will generate. You can change visual and accessibility settings later.">
              <div className="grid gap-3 sm:grid-cols-2">
                <ReviewRow label="Campaign" value={name.trim() || "—"} />
                <ReviewRow label="World" value={worldName.trim() || "Generated from seed"} />
                <ReviewRow label="Template" value={selectedTemplate?.label ?? "Custom"} />
                <ReviewRow label="Mode" value={titleCase(mode)} />
                <ReviewRow label="Theme" value={themeDef.label} />
                <ReviewRow label="Narrative style" value={NARRATIVE_STYLES.find((item) => item.id === narrativeStyle)?.label ?? narrativeStyle} />
                <ReviewRow label="World size" value={titleCase(worldSize)} />
                <ReviewRow label="Difficulty" value={DIFFICULTY_CONFIG[difficulty].label} />
                <ReviewRow label="Player" value={`${playerName.trim() || "—"} · ${ancestryDef.label} ${classDef.label}`} />
                <ReviewRow label="Background" value={backgroundDef.label} />
                <ReviewRow label="Companion" value={`${companion.name} · ${companion.combatRole}`} />
                <ReviewRow label="Starting location" value={titleCase(startingLocationType ?? "capital")} />
                <ReviewRow label="Seed" value={seed} mono />
                <ReviewRow label="AI" value={aiEnabled ? (imageGenerationEnabled ? "Narrative + art" : "Narrative only") : "Offline library"} />
              </div>
              {customLore.trim() && (
                <div className="mt-4 rounded-xl border border-slate-800 bg-slate-900/50 p-3">
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">Premise / lore</p>
                  <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-300">{customLore.trim()}</p>
                </div>
              )}
            </Panel>

            <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-4 text-xs leading-relaxed text-slate-300">
              <p className="font-semibold text-amber-200">What happens when you press Create?</p>
              <p className="mt-1">
                The engine generates a connected travel graph, regions, factions, NPCs, shops, secrets, main and
                side quests, and a personal quest for your companion. It then saves a versioned snapshot in this
                browser. Creation is synchronous; AI narration begins with your first scene.
              </p>
            </div>
          </div>

          <aside className="space-y-4">
            <Panel title="Final check" className="sticky top-20">
              <p className="text-sm text-slate-300">
                {name.trim() ? `“${name.trim()}”` : "Your campaign"} will begin at{" "}
                {startingLocationType ? titleCase(startingLocationType) : "the capital"} with {companion.name}.
              </p>
              <div className="mt-4 space-y-2 text-xs text-slate-400">
                <p>✓ 3 main chapters</p>
                <p>✓ Faction simulation</p>
                <p>✓ Companion relationships and personal quests</p>
                <p>✓ Autosave into versioned local snapshots</p>
                <p>✓ Offline playable if AI is unavailable</p>
              </div>
              <div className="mt-5 space-y-2">
                <Button variant="gold" className="w-full" onClick={create}>
                  ⚔️ Create campaign
                </Button>
                <Button variant="ghost" className="w-full" onClick={() => setStep(1)}>
                  ← Back to character
                </Button>
              </div>
            </Panel>
          </aside>
        </div>
      )}

      {step < 2 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
          <Button variant="ghost" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}>
            ← Back
          </Button>
          <Button variant="gold" onClick={goNext}>
            Continue →
          </Button>
        </div>
      )}
    </div>
  );
}

function ReviewRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border border-slate-800 bg-slate-900/40 px-3 py-2">
      <span className="text-[11px] text-slate-500">{label}</span>
      <span className={cn("max-w-[60%] break-words text-right text-xs font-semibold text-slate-200", mono && "font-mono text-[11px]")}>
        {value}
      </span>
    </div>
  );
}