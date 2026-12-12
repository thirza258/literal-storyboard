import { Link, useNavigate } from "react-router-dom";
import SEO from "../../components/SEO";
import Button from "../../components/ui/Button";
import Panel from "../../components/ui/Panel";
import ProgressBar from "../../components/ui/ProgressBar";
import { THEMES } from "../../game/data/themes";
import { useGameStore } from "../../game/state/gameStore";
import { formatDate, formatDuration, titleCase } from "../../lib/format";
import background from "../../assets/background.png";
import map from "../../assets/map.svg";

const PILLARS = [
  {
    icon: "🌍",
    title: "A living world",
    body: "Factions take territory, roads grow dangerous, and settlements remember what you did. Every change is recorded and persisted.",
  },
  {
    icon: "🧠",
    title: "Characters with memory",
    body: "NPCs keep six-dimensional relationships — trust, affection, respect, loyalty, fear, and rivalry — and recall what mattered.",
  },
  {
    icon: "🎲",
    title: "The engine decides",
    body: "Skill checks, combat, loot, and quest outcomes are deterministic. AI writes the scene; it cannot rewrite the rules.",
  },
  {
    icon: "📖",
    title: "A story that persists",
    body: "Campaigns autosave into versioned local snapshots. Close the tab and resume exactly where you stopped.",
  },
];

export default function GameHubPage() {
  const navigate = useNavigate();
  const library = useGameStore((state) => state.library);
  const campaign = useGameStore((state) => state.campaign);
  const settings = useGameStore((state) => state.settings);
  const continueLatest = useGameStore((state) => state.continueLatest);
  const loadCampaignById = useGameStore((state) => state.loadCampaignById);

  const activeEntries = library.filter((entry) => entry.summary.status !== "archived");
  const latest = activeEntries[0];
  const current =
    library.find((entry) => entry.summary.id === campaign?.id)?.summary ?? latest?.summary;
  const theme = current ? THEMES[current.theme] : THEMES["high-fantasy"];

  const resume = (id?: string) => {
    if (id) {
      if (loadCampaignById(id)) navigate(`/play/${id}/world`);
      return;
    }
    const loaded = continueLatest();
    if (loaded) navigate(`/play/${loaded}/world`);
    else navigate("/new");
  };

  return (
    <div className="space-y-12 ls-fade-in">
      <SEO
        title="Literal Storyboard — AI-Powered Living-World RPG"
        description="Create a character, generate a world, and play a persistent fantasy RPG where the deterministic engine controls the rules and AI brings the world to life."
      />

      <section className="relative overflow-hidden rounded-3xl border border-amber-500/30 shadow-2xl">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-45"
          style={{ backgroundImage: `url(${background})` }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-cover bg-center opacity-20 mix-blend-screen"
          style={{ backgroundImage: `url(${map})` }}
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#0a0a0f]/95 via-[#0a0a0f]/75 to-slate-950/90" aria-hidden="true" />
        <div className="relative grid gap-8 p-5 sm:p-10 lg:grid-cols-[1.4fr_0.9fr] lg:p-14">
          <div className="space-y-5">
            <p className="inline-flex items-center gap-2 rounded-full border border-amber-500/35 bg-amber-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-amber-300">
              ✦ AI-powered living-world RPG
            </p>
            <h1 className="font-cinzel text-3xl leading-tight sm:text-5xl lg:text-6xl">
              The realm is <span className="text-gold-gradient">already changing.</span>
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Literal Storyboard is a persistent fantasy RPG where every decision leaves a trace. Generate a
              world, build a character, recruit companions, navigate faction politics, and live with the
              consequences. The AI creates possibilities; the game engine determines what actually happens.
            </p>
            <div className="flex flex-wrap gap-3">
              {current ? (
                <Button variant="gold" size="lg" onClick={() => resume(current.id)}>
                  ▶ Continue Adventure
                </Button>
              ) : (
                <Button variant="gold" size="lg" onClick={() => navigate("/new")}>
                  ✦ Begin a New Campaign
                </Button>
              )}
              <Button variant="secondary" size="lg" onClick={() => navigate("/campaigns")}>
                My Campaigns
              </Button>
              <Button variant="ghost" size="lg" onClick={() => navigate("/creator")}>
                Adventure Creator
              </Button>
            </div>
            <div className="flex flex-wrap gap-4 pt-1 text-[11px] text-slate-400">
              <span>🎲 Deterministic checks</span>
              <span>🧠 Persistent NPC memory</span>
              <span>💾 Local-first saves</span>
              <span>🌐 OpenRouter models</span>
            </div>
          </div>

          <div className="relative">
            <div className="rounded-2xl border border-amber-500/25 bg-slate-950/80 p-4 shadow-xl backdrop-blur-md sm:p-5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                {current ? "Campaign in progress" : "No campaign yet"}
              </p>
              {current ? (
                <>
                  <h2 className="mt-1 font-cinzel text-xl font-bold text-amber-200">{current.name}</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    {current.worldName} · {titleCase(current.mode)} mode · {titleCase(current.theme)}
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                      <p className="text-[10px] uppercase text-slate-500">Chapter</p>
                      <p className="font-bold text-slate-100">Chapter {current.chapter}</p>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                      <p className="text-[10px] uppercase text-slate-500">Level</p>
                      <p className="font-bold text-slate-100">Level {current.level}</p>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                      <p className="text-[10px] uppercase text-slate-500">Location</p>
                      <p className="truncate font-bold text-slate-100">{current.locationName}</p>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                      <p className="text-[10px] uppercase text-slate-500">Playtime</p>
                      <p className="font-bold text-slate-100">{formatDuration(current.playTimeSeconds)}</p>
                    </div>
                  </div>
                  <div className="mt-4">
                    <ProgressBar
                      value={current.activeQuestCount}
                      max={Math.max(4, current.activeQuestCount)}
                      label="Active leads"
                      valueLabel={`${current.activeQuestCount}`}
                      height="sm"
                    />
                  </div>
                  <p className="mt-3 text-[11px] text-slate-500">
                    Last played {formatDate(current.lastPlayedAt)}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button variant="gold" size="sm" onClick={() => resume(current.id)}>
                      Resume
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => navigate("/campaigns")}>
                      Manage
                    </Button>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <p className="font-cinzel text-lg text-slate-200">Your first world is waiting.</p>
                  <p className="text-xs leading-relaxed text-slate-400">
                    Pick a template, generate a region, choose a background and class, and meet your first
                    companion. It takes about a minute.
                  </p>
                  <Button variant="gold" size="sm" onClick={() => navigate("/new")}>
                    Create a campaign
                  </Button>
                </div>
              )}
            </div>
            <div
              className="mt-3 rounded-2xl border p-4"
              style={{ borderColor: `${theme.palette[0]}55`, background: `linear-gradient(135deg, ${theme.palette[1]}33, #0a0a0f)` }}
            >
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Tonight's world</p>
              <p className="mt-1 font-cinzel text-base font-bold text-amber-100">
                {current ? current.worldName : "A realm not yet generated"}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                {current ? theme.tagline : theme.description}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="hub-actions">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="hub-actions" className="font-cinzel text-2xl font-bold text-slate-100">
              Game Hub
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Everything you need to start, resume, or build a living-world adventure.
            </p>
          </div>
          <p className="text-xs text-slate-500">Signed in locally as {settings.profileName}</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <Link
            to="/new"
            className="group rounded-2xl border border-amber-500/25 bg-gradient-to-br from-amber-500/10 to-slate-950 p-4 transition-all hover:-translate-y-1 hover:border-amber-400/60"
          >
            <span className="text-2xl" aria-hidden="true">✦</span>
            <h3 className="mt-2 font-cinzel font-bold text-amber-200">New Campaign</h3>
            <p className="mt-1 text-xs text-slate-400">Generate a world and create a character from a curated template.</p>
            <p className="mt-3 text-[11px] font-semibold text-amber-400 group-hover:text-amber-300">Create →</p>
          </Link>
          <Link
            to="/campaigns"
            className="group rounded-2xl border border-slate-800 bg-slate-950/70 p-4 transition-all hover:-translate-y-1 hover:border-amber-500/40"
          >
            <span className="text-2xl" aria-hidden="true">📚</span>
            <h3 className="mt-2 font-cinzel font-bold text-slate-100">My Campaigns</h3>
            <p className="mt-1 text-xs text-slate-400">Load, rename, duplicate, export, archive, or delete saved worlds.</p>
            <p className="mt-3 text-[11px] font-semibold text-amber-400 group-hover:text-amber-300">Manage →</p>
          </Link>
          <Link
            to="/creator"
            className="group rounded-2xl border border-slate-800 bg-slate-950/70 p-4 transition-all hover:-translate-y-1 hover:border-amber-500/40"
          >
            <span className="text-2xl" aria-hidden="true">🛠️</span>
            <h3 className="mt-2 font-cinzel font-bold text-slate-100">Adventure Creator</h3>
            <p className="mt-1 text-xs text-slate-400">Define your own premise, lore, restrictions, and starting point.</p>
            <p className="mt-3 text-[11px] font-semibold text-amber-400 group-hover:text-amber-300">Build →</p>
          </Link>
          <Link
            to={current ? `/play/${current.id}/codex` : "/campaigns"}
            className="group rounded-2xl border border-slate-800 bg-slate-950/70 p-4 transition-all hover:-translate-y-1 hover:border-amber-500/40"
          >
            <span className="text-2xl" aria-hidden="true">📖</span>
            <h3 className="mt-2 font-cinzel font-bold text-slate-100">Living Codex</h3>
            <p className="mt-1 text-xs text-slate-400">
              {current ? "Read the latest campaign's discoveries, factions, creatures, and lore." : "Load a campaign to read its progressively revealed codex."}
            </p>
            <p className="mt-3 text-[11px] font-semibold text-amber-400 group-hover:text-amber-300">Open →</p>
          </Link>
          <Link
            to="/achievements"
            className="group rounded-2xl border border-slate-800 bg-slate-950/70 p-4 transition-all hover:-translate-y-1 hover:border-amber-500/40"
          >
            <span className="text-2xl" aria-hidden="true">🏆</span>
            <h3 className="mt-2 font-cinzel font-bold text-slate-100">Achievements</h3>
            <p className="mt-1 text-xs text-slate-400">Track discoveries, relationships, battles, and campaign endings.</p>
            <p className="mt-3 text-[11px] font-semibold text-amber-400 group-hover:text-amber-300">View →</p>
          </Link>
        </div>
      </section>

      {activeEntries.length > 0 && (
        <section aria-labelledby="recent-campaigns">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <h2 id="recent-campaigns" className="font-cinzel text-2xl font-bold text-slate-100">
                Recent adventures
              </h2>
              <p className="mt-1 text-sm text-slate-400">Your last played campaigns, newest first.</p>
            </div>
            <Link to="/campaigns" className="text-xs font-semibold text-amber-400 hover:text-amber-300">
              View all →
            </Link>
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {activeEntries.slice(0, 3).map(({ summary }) => {
              const entryTheme = THEMES[summary.theme];
              return (
                <article key={summary.id} className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                  <div>
                    <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-slate-500">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: entryTheme.palette[0] }}
                        aria-hidden="true"
                      />
                      {entryTheme.label}
                      <span>·</span>
                      <span>{summary.activeQuestCount} leads</span>
                    </div>
                    <h3 className="mt-2 font-cinzel text-lg font-bold text-slate-100">{summary.name}</h3>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {summary.worldName} · Chapter {summary.chapter} · Level {summary.level}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      {summary.locationName}
                      {summary.companionNames.length > 0 ? ` · with ${summary.companionNames.join(", ")}` : ""}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <span className="text-[10px] text-slate-500">{formatDate(summary.lastPlayedAt)}</span>
                    <Button variant="secondary" size="sm" onClick={() => resume(summary.id)}>
                      Continue
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <section aria-labelledby="pillars">
        <h2 id="pillars" className="font-cinzel text-2xl font-bold text-slate-100">
          Not a story you watch. A world you change.
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((pillar) => (
            <Panel key={pillar.title} className="h-full">
              <span className="text-2xl" aria-hidden="true">
                {pillar.icon}
              </span>
              <h3 className="mt-2 font-cinzel text-base font-bold text-amber-200">{pillar.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">{pillar.body}</p>
            </Panel>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-amber-500/25 bg-gradient-to-r from-amber-500/10 via-slate-950 to-slate-950 p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="max-w-2xl">
            <h2 className="font-cinzel text-xl font-bold text-amber-200 sm:text-2xl">
              The engine is the referee. The AI is the storyteller.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Every check uses a seeded d20 plus your attribute and skill modifiers. AI agents handle scene
              prose, dialogue, lore, and quest suggestions — all validated against the campaign registry before
              anything can touch game state. If the model goes down, the game keeps playing.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="gold" onClick={() => navigate("/new")}>
              Start a campaign
            </Button>
            <Button variant="ghost" onClick={() => navigate("/settings")}>
              AI & accessibility
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}