import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useLocalizedPath } from "../i18n/useLocalizedNavigation";
import SEO from "./SEO";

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
  const { t } = useTranslation();
  const toLocalized = useLocalizedPath();

  const pillars = [
    {
      icon: "🌐",
      title: t("about.productPrinciple.pillars.possibilities.title"),
      body: t("about.productPrinciple.pillars.possibilities.body"),
    },
    {
      icon: "⚖️",
      title: t("about.productPrinciple.pillars.engineDecides.title"),
      body: t("about.productPrinciple.pillars.engineDecides.body"),
    },
    {
      icon: "🧭",
      title: t("about.productPrinciple.pillars.worldPersists.title"),
      body: t("about.productPrinciple.pillars.worldPersists.body"),
    },
  ];

  const features = [
    { icon: "🌍", key: "worlds" },
    { icon: "🎲", key: "engine" },
    { icon: "🧠", key: "memory" },
    { icon: "🏛️", key: "factions" },
    { icon: "⚔️", key: "parties" },
    { icon: "🪶", key: "consequences" },
    { icon: "💾", key: "persistence" },
    { icon: "🛟", key: "offline" },
  ] as const;

  const turnSteps = ["one", "two", "three", "four", "five"] as const;

  return (
    <div className="space-y-8 ls-fade-in">
      <SEO title={t("about.meta.title")} description={t("about.meta.description")} />

      <header className="space-y-3 text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-amber-400">
          {t("about.eyebrow")}
        </p>
        <h1 className="font-cinzel text-3xl font-bold text-gold-gradient sm:text-5xl">
          {t("about.title")}
        </h1>
        <p className="mx-auto max-w-2xl text-sm leading-relaxed text-slate-300">
          {t("about.intro")}
        </p>
      </header>

      <div className="space-y-8 rounded-2xl border border-amber-500/20 bg-slate-950/60 p-5 sm:p-8">
        <Section title={t("about.productPrinciple.title")} icon="⚔️">
          <div className="grid gap-3 md:grid-cols-3">
            {pillars.map((pillar) => (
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

        <Section title={t("about.whatYouCanDo.title")} icon="🗺️">
          <div className="grid gap-3 sm:grid-cols-2">
            {features.map((feature) => (
              <div key={feature.key} className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5">
                <div className="flex items-center gap-2 font-cinzel text-sm font-bold text-slate-100">
                  <span aria-hidden="true">{feature.icon}</span>
                  <span>{t(`about.whatYouCanDo.features.${feature.key}.title`)}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {t(`about.whatYouCanDo.features.${feature.key}.body`)}
                </p>
              </div>
            ))}
          </div>
        </Section>

        <Section title={t("about.howATurnWorks.title")} icon="🧩">
          <ol className="space-y-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
            {turnSteps.map((step, index) => (
              <li key={step}>
                <strong className="text-amber-200">{index + 1}.</strong>{" "}
                {t(`about.howATurnWorks.steps.${step}`)}
              </li>
            ))}
          </ol>
        </Section>

        <Section title={t("about.technology.title")} icon="🛠️">
          <div className="flex flex-wrap gap-2">
            {STACK.map((tech) => (
              <span
                key={tech}
                className="rounded-full border border-amber-500/25 bg-amber-500/5 px-3 py-1 text-xs font-semibold text-amber-200"
              >
                {tech}
              </span>
            ))}
          </div>
          <p className="text-xs leading-relaxed text-slate-400">{t("about.technology.note")}</p>
        </Section>

        <Section title={t("about.cartography.title")} icon="🗺️">
          <p className="text-sm leading-relaxed text-slate-300">{t("about.cartography.body")}</p>
        </Section>

        <Section title={t("about.acknowledgements.title")} icon="🤝">
          <p className="text-xs leading-relaxed text-slate-400 sm:text-sm">
            {t("about.acknowledgements.body")}
          </p>
        </Section>

        <div className="flex flex-wrap justify-center gap-3 border-t border-slate-800 pt-5">
          <Link
            to={toLocalized("/")}
            className="rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 px-6 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 hover:from-amber-300 hover:to-yellow-300"
          >
            {t("about.returnToHub")}
          </Link>
          <Link
            to={toLocalized("/new")}
            className="rounded-xl border border-amber-500/30 px-6 py-2.5 text-sm font-semibold text-amber-200 hover:bg-amber-500/10"
          >
            {t("about.createCampaign")}
          </Link>
        </div>
      </div>
    </div>
  );
}
