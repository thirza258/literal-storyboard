import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import SEO from "../../components/SEO";
import Button from "../../components/ui/Button";
import Panel from "../../components/ui/Panel";
import CombatPanel from "./CombatPanel";
import { useGameStore } from "../../game/state/gameStore";
import { getLocationActivities } from "../../game/engine/activities";
import { meetsAllRequirements } from "../../game/engine/requirements";
import { skillName } from "../../game/data/skills";
import { THEMES } from "../../game/data/themes";
import type { Campaign, EncounterOption } from "../../game/domain/types";
import { cn, formatDuration, titleCase } from "../../lib/format";
import imageCityStreet from "../../assets/image_city_street.png";
import imageHall from "../../assets/image_hall.png";
import imageHarbour from "../../assets/image_harbour.png";
import imageHome from "../../assets/image_home.png";
import imageDining from "../../assets/image_dining.png";
import background from "../../assets/background.png";

const FALLBACK_ART = [imageCityStreet, imageHall, imageHarbour, imageHome, imageDining, background];

function fallbackArt(campaign: Campaign, locationType: string): string {
  if (locationType.includes("port")) return imageHarbour;
  if (locationType.includes("dungeon") || locationType.includes("cave") || locationType.includes("ruin")) return imageHall;
  if (locationType.includes("temple") || locationType.includes("castle") || locationType.includes("capital")) return imageHall;
  if (locationType.includes("tavern") || locationType.includes("market")) return imageDining;
  if (locationType.includes("forest") || locationType.includes("village")) return imageHome;
  const index = Math.abs(campaign.world.seed + campaign.world.day) % FALLBACK_ART.length;
  return FALLBACK_ART[index];
}

const TONE_ICON: Record<EncounterOption["tone"], string> = {
  kind: "🤝",
  neutral: "•",
  bold: "⚔️",
  cunning: "🕵️",
  hostile: "🔥",
};

function useTypewriter(text: string, speedSetting: "slow" | "normal" | "fast" | "instant", reducedMotion: boolean) {
  const instant = speedSetting === "instant" || reducedMotion;
  const [visible, setVisible] = useState(0);
  useEffect(() => {
    if (!text || instant) return;
    const interval = speedSetting === "slow" ? 22 : speedSetting === "fast" ? 5 : 10;
    const chunk = speedSetting === "slow" ? 1 : speedSetting === "fast" ? 4 : 2;
    const timer = window.setInterval(() => {
      setVisible((current) => {
        const next = current + chunk;
        if (next >= text.length) {
          window.clearInterval(timer);
          return text.length;
        }
        return next;
      });
    }, interval);
    return () => window.clearInterval(timer);
  }, [text, speedSetting, instant]);
  return {
    visibleText: instant ? text : text.slice(0, visible),
    complete: instant || visible >= text.length,
    skip: () => setVisible(text.length),
  };
}

function Typewriter({
  text,
  setting,
  reducedMotion,
}: {
  text: string;
  setting: "slow" | "normal" | "fast" | "instant";
  reducedMotion: boolean;
}) {
  const { visibleText, complete, skip } = useTypewriter(text, setting, reducedMotion);
  return (
    <div className="space-y-2">
      <div className="whitespace-pre-line text-sm leading-relaxed text-slate-100 sm:text-[15px] sm:leading-7">
        {visibleText}
        {!complete && <span className="ml-0.5 animate-pulse text-amber-300">▌</span>}
      </div>
      {!complete && (
        <button
          type="button"
          onClick={skip}
          className="rounded border border-slate-700 px-2 py-1 text-[10px] font-semibold text-slate-400 hover:border-amber-500/50 hover:text-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          Skip reveal
        </button>
      )}
      {complete && setting !== "instant" && (
        <span className="text-[10px] text-slate-500">
          Dialogue speed is adjustable in Settings.
        </span>
      )}
    </div>
  );
}

function ChoiceButton({
  campaign,
  option,
  onChoose,
  disabled,
}: {
  campaign: Campaign;
  option: EncounterOption;
  onChoose: () => void;
  disabled: boolean;
}) {
  const eligibility = meetsAllRequirements(campaign, option.requires);
  const blocked = !eligibility.met || disabled;
  return (
    <button
      type="button"
      data-testid="scene-choice"
      data-option-id={option.id}
      disabled={blocked}
      onClick={onChoose}
      className={cn(
        "flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400",
        blocked
          ? "cursor-not-allowed border-slate-800 bg-slate-900/30 opacity-65"
          : "border-slate-700 bg-slate-900/75 hover:border-amber-400/70 hover:bg-slate-900"
      )}
    >
      <span className="mt-0.5 text-base" aria-hidden="true">
        {TONE_ICON[option.tone]}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-slate-100">{option.label}</span>
        {option.description && <span className="mt-0.5 block text-[11px] text-slate-400">{option.description}</span>}
        <span className="mt-1 flex flex-wrap items-center gap-1.5">
          {option.check && (
            <span className="rounded border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
              🎲 {skillName(option.check.skill ?? option.check.attribute ?? "check")} · DC {option.check.difficulty}
            </span>
          )}
          {option.requires?.map((requirement, index) => {
            const result = eligibility.unmet.find((item) => item.requirement === requirement);
            return (
              <span
                key={`${option.id}-req-${index}`}
                className={cn(
                  "rounded border px-1.5 py-0.5 text-[10px]",
                  result ? "border-rose-500/30 bg-rose-500/10 text-rose-300" : "border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
                )}
              >
                {requirement.description ?? requirement.type}
              </span>
            );
          })}
        </span>
      </span>
      {option.next === "combat" && <span className="text-[10px] font-bold uppercase text-rose-300">Combat</span>}
    </button>
  );
}

function EffectsList({ effects }: { effects: { label: string; tone: "gain" | "loss" | "neutral" }[] }) {
  if (effects.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Applied effects">
      {effects.map((effect, index) => (
        <li
          key={`${effect.label}-${index}`}
          className={cn(
            "rounded-full border px-2 py-0.5 text-[10px] font-semibold",
            effect.tone === "gain" && "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
            effect.tone === "loss" && "border-rose-500/30 bg-rose-500/10 text-rose-200",
            effect.tone === "neutral" && "border-slate-600 bg-slate-800/60 text-slate-300"
          )}
        >
          {effect.label}
        </li>
      ))}
    </ul>
  );
}

function EndingPanel({ campaign }: { campaign: Campaign }) {
  const navigate = useNavigate();
  const ending = campaign.ending;
  const companions = campaign.npcs.filter((npc) => npc.companion?.recruited);
  return (
    <div className="relative overflow-hidden rounded-2xl border border-amber-500/40 bg-gradient-to-br from-amber-500/10 via-slate-950 to-slate-950 p-5 sm:p-8">
      <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-amber-400">Campaign ending</p>
      <h1 className="mt-2 font-cinzel text-3xl font-bold text-gold-gradient sm:text-5xl">
        {ending?.title ?? "The story closes"}
      </h1>
      <p className="mt-2 text-xs uppercase tracking-wider text-slate-500">{ending ? titleCase(ending.kind) : "Complete"}</p>
      <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
        {ending?.description ?? campaign.summary}
      </p>
      <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <p className="text-[10px] uppercase text-slate-500">Level</p>
          <p className="font-cinzel text-lg font-bold text-amber-200">{campaign.player.level}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <p className="text-[10px] uppercase text-slate-500">Days</p>
          <p className="font-cinzel text-lg font-bold text-amber-200">{campaign.world.day}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <p className="text-[10px] uppercase text-slate-500">Chronicle</p>
          <p className="font-cinzel text-lg font-bold text-amber-200">{campaign.chronicle.length}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <p className="text-[10px] uppercase text-slate-500">Companions</p>
          <p className="font-cinzel text-lg font-bold text-amber-200">{companions.length}</p>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <Button variant="gold" onClick={() => navigate("/")}>
          Return to the Game Hub
        </Button>
        <Button variant="secondary" onClick={() => navigate("/new")}>
          Start another campaign
        </Button>
        <Button variant="ghost" onClick={() => navigate(`/play/${campaign.id}/journal`)}>
          Read the chronicle
        </Button>
      </div>
    </div>
  );
}

export default function StoryPage() {
  const navigate = useNavigate();
  const campaign = useGameStore((state) => state.campaign);
  const settings = useGameStore((state) => state.settings);
  const sceneGenerating = useGameStore((state) => state.sceneGenerating);
  const sceneArt = useGameStore((state) => state.sceneArt);
  const portraits = useGameStore((state) => state.portraits);
  const portraitLoading = useGameStore((state) => state.portraitLoading);
  const resolveSceneOption = useGameStore((state) => state.resolveSceneOption);
  const submitFreeText = useGameStore((state) => state.submitFreeText);
  const dismissScene = useGameStore((state) => state.dismissScene);
  const startActivity = useGameStore((state) => state.startActivity);
  const ensureSceneArt = useGameStore((state) => state.ensureSceneArt);
  const ensurePortrait = useGameStore((state) => state.ensurePortrait);
  const freeTextBusy = useGameStore((state) => state.freeTextBusy);

  const [freeText, setFreeText] = useState("");
  const [ttsActive, setTtsActive] = useState(false);

  const scene = campaign?.activeScene;
  const npc = campaign && scene?.blueprint.npcId
    ? campaign.npcs.find((item) => item.id === scene.blueprint.npcId)
    : undefined;

  const sceneId = scene?.id;
  const sceneNpcId = scene?.blueprint.npcId;
  useEffect(() => {
    if (!sceneId) return;
    ensureSceneArt();
    if (sceneNpcId) ensurePortrait(sceneNpcId);
  }, [sceneId, sceneNpcId, ensureSceneArt, ensurePortrait]);

  const sceneStatus = scene?.status;
  useEffect(() => {
    if (sceneStatus === "combat" || sceneStatus === "result" || sceneStatus === "ended") {
      window.scrollTo({ top: 0, behavior: settings.reducedMotion ? "auto" : "smooth" });
    }
  }, [sceneStatus, settings.reducedMotion]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  const location = campaign?.world.locations.find((item) => item.id === campaign.world.currentLocationId);
  const region = campaign?.world.regions.find((item) => item.id === location?.regionId);
  const activities = useMemo(() => {
    if (!campaign || !location) return [];
    return getLocationActivities(campaign, location);
  }, [campaign, location]);

  if (!campaign) return null;

  const theme = THEMES[campaign.theme];
  const endingNow = campaign.ending && !scene;
  const artUrl = scene && sceneArt?.sceneId === scene.id ? sceneArt.url : null;
  const fallback = fallbackArt(campaign, location?.type ?? "town");
  const backgroundUrl = artUrl ?? fallback;
  const lastFreeTurn = scene?.freeTextTurns?.[(scene.freeTextTurns?.length ?? 0) - 1];
  const suggestedOption = lastFreeTurn?.suggestedOptionId
    ? scene?.blueprint.options.find((option) => option.id === lastFreeTurn.suggestedOptionId)
    : undefined;

  const speak = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    if (ttsActive) {
      setTtsActive(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = settings.dialogueSpeed === "slow" ? 0.85 : settings.dialogueSpeed === "fast" ? 1.15 : 1;
    utterance.onend = () => setTtsActive(false);
    utterance.onerror = () => setTtsActive(false);
    window.speechSynthesis.speak(utterance);
    setTtsActive(true);
  };

  if (endingNow) {
    return (
      <div className="space-y-3">
        <SEO title={`Ending — ${campaign.name}`} description={campaign.ending?.description} />
        <EndingPanel campaign={campaign} />
      </div>
    );
  }

  if (!scene) {
    return (
      <div className="space-y-3 ls-fade-in">
        <SEO
          title={`${campaign.name} — Story`}
          description={`The story waits at ${location?.name ?? "the road"} in ${campaign.world.name}.`}
        />
        <div className="relative overflow-hidden rounded-2xl border border-amber-500/25">
          <div className="absolute inset-0 bg-cover bg-center opacity-35" style={{ backgroundImage: `url(${fallback})` }} aria-hidden="true" />
          <div className="relative bg-gradient-to-t from-slate-950 via-slate-950/80 to-slate-950/40 p-5 sm:p-8">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-400">Story · {theme.label}</p>
            <h1 className="mt-1 font-cinzel text-2xl font-bold text-slate-100 sm:text-4xl">
              {location?.name ?? "The road"}
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              {region?.name} · Day {campaign.world.day}, {campaign.world.hour}:00 · {campaign.world.weather}
            </p>
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-300">{location?.description}</p>
            <p className="mt-3 max-w-3xl text-xs text-slate-400">
              There is no active scene. Choose something to do in {location?.name ?? "this place"}, or open the world map to travel.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="gold" onClick={() => navigate(`/play/${campaign.id}/world`)}>
                Open world map
              </Button>
              <Button variant="ghost" onClick={() => navigate(`/play/${campaign.id}/quests`)}>
                Quest journal
              </Button>
            </div>
          </div>
        </div>
        {activities.length > 0 && (
          <Panel title="Things you could do here">
            <div className="grid gap-2 sm:grid-cols-2">
              {activities.map((activity) => (
                <button
                  key={activity.id}
                  type="button"
                  disabled={Boolean(activity.lockedReason)}
                  onClick={() => {
                    if (activity.kind === "rest") {
                      useGameStore.getState().rest();
                      return;
                    }
                    if (activity.kind === "shop" || activity.kind === "craft" || activity.kind === "quests" || activity.kind === "travel") {
                      navigate(`/play/${campaign.id}/world`);
                      return;
                    }
                    startActivity(activity.id);
                  }}
                  className={cn(
                    "rounded-xl border p-3 text-left",
                    activity.lockedReason
                      ? "cursor-not-allowed border-slate-800 bg-slate-900/30 opacity-60"
                      : "border-slate-800 bg-slate-900/50 hover:border-amber-500/50"
                  )}
                >
                  <span className="text-xs font-bold text-slate-100">
                    {activity.icon} {activity.label}
                  </span>
                  <span className="mt-0.5 block text-[10px] text-slate-400">
                    {activity.lockedReason ?? activity.description}
                  </span>
                </button>
              ))}
            </div>
          </Panel>
        )}
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-xs text-slate-400">
          Tip: conversations, rumours, and quest scenes all live here. Your choices resolve through the engine,
          not through the model. Autosave runs after every consequential action.
        </div>
      </div>
    );
  }

  const blueprint = scene.blueprint;
  const narrativeText = blueprint.paragraphs.join("\n\n");
  const isPresented = scene.status === "presented";
  const isResult = scene.status === "result";
  const isCombat = scene.status === "combat";
  const isEnded = scene.status === "ended";
  const result = scene.result;
  const cleanDialogue = (value: string | undefined) =>
    (value ?? "").replace(/^["“]+|["”]+$/g, "").trim();
  const displayedDialogue = cleanDialogue(blueprint.npcDialogue);
  const ttsText = narrativeText + (displayedDialogue ? ` ${displayedDialogue}` : "");

  return (
    <div className="space-y-3 ls-fade-in">
      <SEO
        title={`${blueprint.title} — ${campaign.name}`}
        description={`A scene at ${location?.name ?? "the road"} in ${campaign.world.name}.`}
      />
      <div className="relative overflow-hidden rounded-2xl border border-amber-500/30 shadow-2xl">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${backgroundUrl})` }} aria-hidden="true" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#05060a] via-[#05060a]/80 to-[#05060a]/20" aria-hidden="true" />
        {!artUrl && (
          <div className="absolute right-2 top-2 rounded bg-black/60 px-2 py-1 text-[9px] text-slate-400">
            Bundled artwork
          </div>
        )}
        {artUrl && (
          <div className="absolute right-2 top-2 rounded border border-emerald-500/30 bg-black/60 px-2 py-1 text-[9px] text-emerald-300">
            ✨ AI-painted scene
          </div>
        )}

        <div className="relative flex flex-wrap items-center gap-2 p-3">
          <span className="rounded-lg border border-amber-500/30 bg-black/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
            📍 {location?.name ?? "the road"}
          </span>
          <span className="rounded-lg border border-slate-700/70 bg-black/60 px-2 py-1 text-[10px] text-slate-300">
            {titleCase(blueprint.kind)}
          </span>
          {npc && (
            <span className="rounded-lg border border-slate-700/70 bg-black/60 px-2 py-1 text-[10px] text-slate-300">
              {npc.name} · {npc.title ?? npc.role}
            </span>
          )}
          {scene.aiNarrated && (
            <span className="rounded-lg border border-emerald-500/30 bg-emerald-950/70 px-2 py-1 text-[10px] text-emerald-300">
              AI narrated · engine validated
            </span>
          )}
          {sceneGenerating && (
            <span className="flex items-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-950/70 px-2 py-1 text-[10px] text-sky-300">
              <span className="inline-block h-2.5 w-2.5 animate-spin rounded-full border border-sky-300 border-t-transparent" />
              Story Agent writing…
            </span>
          )}
          {settings.textToSpeech && "speechSynthesis" in window && (
            <button
              type="button"
              onClick={() => speak(ttsText)}
              className="ml-auto rounded-lg border border-slate-700 bg-black/60 px-2 py-1 text-[10px] text-slate-300 hover:border-amber-500/50 hover:text-amber-200"
            >
              {ttsActive ? "⏹ Stop" : "🔊 Read aloud"}
            </button>
          )}
        </div>

        <div className={cn("relative grid gap-3 p-3 sm:p-5", npc ? "grid-cols-1 lg:grid-cols-[120px_minmax(0,1fr)]" : "grid-cols-1")}>
          {npc && (
            <div className="hidden lg:block">
              <div className="relative aspect-[3/4] overflow-hidden rounded-xl border border-amber-500/30 bg-slate-900">
                {portraits[npc.id] ? (
                  <img src={portraits[npc.id]} alt={`Portrait of ${npc.name}`} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-800 to-slate-950 p-2 text-center">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full border border-amber-500/40 font-cinzel text-lg font-bold text-amber-300">
                      {npc.name.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="text-[10px] text-slate-400">{portraitLoading[npc.id] ? "Painting portrait…" : npc.title ?? npc.role}</span>
                  </div>
                )}
              </div>
              <p className="mt-1 text-center text-[10px] text-slate-400">{npc.personalityTraits.slice(0, 2).join(" · ")}</p>
            </div>
          )}

          <div className="space-y-3">
            <div className="rounded-xl border border-slate-700/60 bg-slate-950/80 p-3 sm:p-4">
              <h1 className="font-cinzel text-lg font-bold text-amber-200 sm:text-2xl">{blueprint.title}</h1>
              {isPresented && (
                <div className="mt-2">
                  <Typewriter
                    key={`${scene.id}:${narrativeText}:${settings.dialogueSpeed}:${settings.reducedMotion}`}
                    text={narrativeText}
                    setting={settings.dialogueSpeed}
                    reducedMotion={settings.reducedMotion}
                  />
                </div>
              )}
              {displayedDialogue && isPresented && (
                <div className="mt-3 rounded-lg border border-amber-500/25 bg-amber-500/5 p-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400">{npc?.name ?? "NPC"}</p>
                  <p className="mt-0.5 text-sm italic leading-relaxed text-amber-100">“{displayedDialogue}”</p>
                </div>
              )}
            </div>

            {isPresented && (
              <div className="space-y-2">
                {sceneGenerating && (
                  <div className="h-1 overflow-hidden rounded-full bg-slate-800">
                    <div className="h-full w-1/3 animate-pulse rounded-full bg-gradient-to-r from-sky-500 to-cyan-400" />
                  </div>
                )}
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">What do you do?</p>
                {blueprint.options.map((option) => (
                  <ChoiceButton
                    key={option.id}
                    campaign={campaign}
                    option={option}
                    disabled={freeTextBusy}
                    onChoose={() => resolveSceneOption(option.id)}
                  />
                ))}

                {blueprint.allowFreeText && (
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <label className="block">
                      <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Or say something in your own words
                      </span>
                      <textarea
                        value={freeText}
                        onChange={(event) => setFreeText(event.target.value)}
                        rows={2}
                        maxLength={400}
                        placeholder="Speak to them. The engine maps clear intent onto available actions."
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:border-amber-400 focus:outline-none"
                      />
                    </label>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-[10px] text-slate-500">
                        Free text changes the conversation, not the rules. Confirm a suggested action to resolve it.
                      </span>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={freeTextBusy || !freeText.trim()}
                        onClick={async () => {
                          const text = freeText.trim();
                          if (!text) return;
                          setFreeText("");
                          await submitFreeText(text);
                        }}
                      >
                        {freeTextBusy ? "Listening…" : "Say it"}
                      </Button>
                    </div>
                    {lastFreeTurn && (
                      <div className="mt-2 rounded-lg border border-sky-500/25 bg-sky-950/30 p-2.5">
                        <p className="text-[9px] uppercase tracking-wider text-sky-400">You said</p>
                        <p className="text-xs text-slate-300">{lastFreeTurn.input}</p>
                        <p className="mt-1.5 text-[9px] uppercase tracking-wider text-sky-400">{npc?.name ?? "The world"} responds</p>
                        <p className="text-xs leading-relaxed text-slate-100">{lastFreeTurn.reply}</p>
                        {suggestedOption && (
                          <button
                            type="button"
                            onClick={() => resolveSceneOption(suggestedOption.id)}
                            className="mt-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/20"
                          >
                            Act on this: {suggestedOption.label} →
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {campaign.dialogueHistory.length > 0 && (
                  <details className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                    <summary className="cursor-pointer text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Dialogue history ({campaign.dialogueHistory.length})
                    </summary>
                    <div className="mt-2 max-h-52 space-y-1.5 overflow-y-auto pr-1">
                      {campaign.dialogueHistory.slice(-14).map((turn) => (
                        <p key={turn.id} className="text-[11px] leading-relaxed text-slate-400">
                          <span className="font-semibold text-slate-300">{turn.speaker}:</span> {turn.text}
                        </p>
                      ))}
                    </div>
                  </details>
                )}
              </div>
            )}

            {scene.status === "resolving" && (
              <div className="flex items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
                <p className="text-xs font-semibold text-amber-200">The engine is resolving your action…</p>
              </div>
            )}

            {isCombat && campaign.combat && (
              <CombatPanel campaign={campaign} combat={campaign.combat} />
            )}

            {isResult && result && (
              <div className="space-y-3 rounded-xl border border-slate-700 bg-slate-950/80 p-3 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2
                    className={cn(
                      "font-cinzel text-lg font-bold",
                      result.outcome === "success" ? "text-emerald-300" : "text-rose-300"
                    )}
                  >
                    {result.title}
                  </h2>
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase",
                      result.outcome === "success"
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                        : "border-rose-500/40 bg-rose-500/10 text-rose-300"
                    )}
                  >
                    {result.outcome}
                  </span>
                </div>
                <div className="space-y-2 text-sm leading-relaxed text-slate-200">
                  {result.paragraphs.map((paragraph, index) => (
                    <p key={index} className="whitespace-pre-line">{paragraph}</p>
                  ))}
                </div>
                {result.check && (
                  <div className="rounded-lg border border-sky-500/25 bg-sky-950/30 p-2.5 text-[11px] text-sky-100">
                    <p className="font-mono">
                      d20 {result.check.roll} + attribute {result.check.attributeModifier} + skill {result.check.skillModifier} + situational{" "}
                      {result.check.situationalModifier} = <strong>{result.check.total}</strong> vs DC {result.check.difficulty}
                    </p>
                    <p className="mt-1">
                      {result.check.criticalSuccess
                        ? "Critical success."
                        : result.check.criticalFailure
                          ? "Critical failure."
                          : result.check.success
                            ? "Success."
                            : "Failure."}
                      {result.check.skill ? ` Skill: ${skillName(result.check.skill)}.` : ""}
                    </p>
                  </div>
                )}
                <EffectsList effects={result.effects} />
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="gold"
                    onClick={() => {
                      dismissScene();
                      navigate(`/play/${campaign.id}/world`);
                    }}
                  >
                    Continue →
                  </Button>
                  {campaign.ending && (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        dismissScene();
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                    >
                      View ending
                    </Button>
                  )}
                </div>
              </div>
            )}

            {isEnded && <EndingPanel campaign={campaign} />}

            {isResult && campaign.ending && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-100">
                The campaign has reached its ending. Continue to leave the scene, or read the ending below the result next time.
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/50 p-3 text-[11px] text-slate-400">
        <span>
          {campaign.name} · {campaign.chapterTitle} · Day {campaign.world.day} · Level {campaign.player.level}
        </span>
        <span className="flex flex-wrap gap-3">
          <Link to={`/play/${campaign.id}/world`} className="font-semibold text-amber-400 hover:text-amber-300">
            World map
          </Link>
          <Link to={`/play/${campaign.id}/character`} className="hover:text-amber-300">
            Character
          </Link>
          <Link to={`/play/${campaign.id}/journal`} className="hover:text-amber-300">
            Chronicle
          </Link>
          <span>{formatDuration(campaign.playTimeSeconds)} played</span>
        </span>
      </div>
    </div>
  );
}