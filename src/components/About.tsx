import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import SEO from "./SEO";

const FEATURES: { icon: string; title: string; desc: string }[] = [
  {
    icon: "🌍",
    title: "Seeded living worlds",
    desc: "Regions, biomes, settlements, roads, factions, NPCs, shops, secrets, and quests are generated from a reproducible seed and validated as one connected world.",
  },
  {
    icon: "🎲",
    title: "Deterministic engine",
    desc: "d20 checks, combat, loot, economy, crafting, quest progress, and endings are resolved by the engine. AI prose cannot rewrite a roll.",
  },
  {
    icon: "🧠",
    title: "Characters with memory",
    desc: "Every important NPC tracks trust, affection, respect, loyalty, fear, and rivalry, plus memories that are retrieved by relevance, recency, and importance.",
  },
  {
    icon: "🏛️",
    title: "Faction simulation",
    desc: "Factions gain and lose power, take territory, escalate rivalries, issue contracts, and change leaders as in-world days pass.",
  },
  {
    icon: "⚔️",
    title: "Parties & progression",
    desc: "Recruit companions, manage an active party and reserve roster, spend attribute and skill points, craft gear, and fight turn-based battles.",
  },
  {
    icon: "🪶",
    title: "Persistent consequences",
    desc: "A world chronicle, living codex, quest journal, relationship changes, map notes, and multiple endings keep the campaign's history legible.",
  },
  {
    icon: "💾",
    title: "Local-first persistence",
    desc: "Versioned campaign snapshots, manual save slots, automatic backups, import/export, conflict detection, and IndexedDB artwork caching.",
  },
  {
    icon: "🛟",
    title: "Playable without AI",
    desc: "Bundled prose, deterministic encounters, offline art, and a complete rules engine keep every campaign playable if a model or key is unavailable.",
  },
];

const STACK = [
  "React 19",
  "TypeScript",
  "Vite 8",
  "Tailwind CSS 4",
  "Zustand",
  "React Router 7",
  "OpenRouter",
  "JSON-schema validation",
  "Vitest",
  "Playwright",
  "localStorage + IndexedDB",
];

const PILLARS = [
  {
    icon: "🌐",
    title: "AI creates possibilities",
    body: "The Narrative Director assembles tiered context, routes role-specific tasks, validates structured responses, and keeps prose consistent with the canonical registry.",
  },
  {
    icon: "⚖️",
    title: "The engine decides",
    body: "Effects proposed by an agent are checked against registered items, quests, locations, factions, and numeric limits. Invalid effects are rejected, not silently applied.",
  },
  {
    icon: "🧭",
    title: "The world persists",
    body: "Every consequential action is an engine event. Events advance quests, relationships, factions, and the chronicle, then autosave a versioned snapshot.",
  },
];

function Section({ title, icon, children }: { title: string; icon: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-2 border-b border-slate-800 pb-2 font-cinzel text-xl font-bold text-amber-300 sm:text-2xl">
        <span aria-hidden="true">{icon}</span> {title}
      </h2>
      {children}
    </section>
  );
}

export default function About() {
  return (
    <div className="space-y-8 ls-fade-in">
      <SEO
        title="About Literal Storyboard — Engine & AI Architecture"
        description="How Literal Storyboard combines a seeded procedural world, a deterministic RPG engine, persistent local saves, and validated AI narrative agents."
      />

      <header className="space-y-3 text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-amber-400">About the project</p>
        <h1 className="font-cinzel text-3xl font-bold text-gold-gradient sm:text-5xl">Literal Storyboard</h1>
        <p className="mx-auto max-w-2xl text-sm leading-relaxed text-slate-300">
          An AI-powered living-world RPG where every decision changes the story. The project began at the AWS Game
          Builder Hackathon as a dice-and-dialogue prototype. It has since evolved into a persistent, modular RPG:
          procedural worlds, faction politics, companion relationships, turn-based combat, and a deterministic engine
          underneath an AI narrative layer.
        </p>
      </header>

      <div className="space-y-8 rounded-2xl border border-amber-500/20 bg-slate-950/60 p-5 sm:p-8">
        <Section title="The product principle" icon="⚔️">
          <div className="grid gap-3 md:grid-cols-3">
            {PILLARS.map((pillar) => (
              <div key={pillar.title} className="rounded-xl border border-amber-500/20 bg-slate-900/60 p-4">
                <span className="text-2xl" aria-hidden="true">
                  {pillar.icon}
                </span>
                <h3 className="mt-2 font-cinzel text-sm font-bold text-amber-200">{pillar.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{pillar.body}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section title="What you can do" icon="🗺️">
          <div className="grid gap-3 sm:grid-cols-2">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5">
                <div className="flex items-center gap-2 font-cinzel text-sm font-bold text-slate-100">
                  <span aria-hidden="true">{feature.icon}</span>
                  <span>{feature.title}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">{feature.desc}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section title="How a turn works" icon="🧩">
          <ol className="space-y-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
            <li><strong className="text-amber-200">1.</strong> The player takes a validated action: travel, talk, investigate, fight, craft, use an item, or pursue a quest.</li>
            <li><strong className="text-amber-200">2.</strong> The engine resolves checks, costs, effects, combat, relationships, and quest progress. Save snapshots are updated.</li>
            <li><strong className="text-amber-200">3.</strong> The Narrative Director builds immediate, local, campaign, historical, and canonical context, then routes the scene to the story, dialogue, world, quest, or summary model role.</li>
            <li><strong className="text-amber-200">4.</strong> Structured AI output is schema-validated. Choice IDs must match engine-registered options; lore must stay within the world registry; invalid effects are discarded.</li>
            <li><strong className="text-amber-200">5.</strong> The validated prose is presented while the mechanical outcome remains exactly what the engine decided.</li>
          </ol>
        </Section>

        <Section title="Technology" icon="🛠️">
          <div className="flex flex-wrap gap-2">
            {STACK.map((tech) => (
              <span key={tech} className="rounded-full border border-amber-500/25 bg-amber-500/5 px-3 py-1 text-xs font-semibold text-amber-200">
                {tech}
              </span>
            ))}
          </div>
          <p className="text-xs leading-relaxed text-slate-400">
            Campaigns and settings live in localStorage; generated artwork lives in IndexedDB. There is no required
            account or cloud backend for local play. AI requests go directly from the browser to OpenRouter when a key
            is configured and AI generation is enabled.
          </p>
        </Section>

        <Section title="Cartography & simulation" icon="🗺️">
          <p className="text-sm leading-relaxed text-slate-300">
            World geography is generated deterministically from a seed. The renderer draws a parchment-style map with
            region washes, terrain clusters, rivers, roads, fog of war, faction overlays, quest markers, danger
            indicators, and player notes. The travel graph is validated for symmetry and connectivity. Factions
            simulate turns as in-world days pass, and every territorial or political change is recorded in the world
            chronicle.
          </p>
        </Section>

        <Section title="Acknowledgements" icon="🤝">
          <p className="text-xs leading-relaxed text-slate-400 sm:text-sm">
            Thanks to OpenRouter for model routing; the Google Gemini model family for text and image generation; the
            original AWS Game Builder Hackathon community; and the open-source React, Vite, Tailwind, Zustand, Vitest,
            and Playwright ecosystems. The game's fictional worlds and cultures are generated content, not depictions
            of real places or peoples.
          </p>
        </Section>

        <div className="flex flex-wrap justify-center gap-3 border-t border-slate-800 pt-5">
          <Link
            to="/"
            className="rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 px-6 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 hover:from-amber-300 hover:to-yellow-300"
          >
            Return to the Game Hub
          </Link>
          <Link
            to="/new"
            className="rounded-xl border border-amber-500/30 px-6 py-2.5 text-sm font-semibold text-amber-200 hover:bg-amber-500/10"
          >
            Create a campaign
          </Link>
        </div>
      </div>
    </div>
  );
}