import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import SEO from "../../components/SEO";
import Button from "../../components/ui/Button";
import Panel from "../../components/ui/Panel";
import ProgressBar from "../../components/ui/ProgressBar";
import { THEMES } from "../../game/data/themes";
import { useGameStore } from "../../game/state/gameStore";
import { useLocalizedPath } from "../../i18n/useLocalizedNavigation";
import { formatDate, formatDuration, titleCase } from "../../lib/format";
import background from "../../assets/background.png";
import map from "../../assets/map.svg";

export default function GameHubPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const toLocalized = useLocalizedPath();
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

  const pillars = [
    {
      icon: "🌍",
      title: t("hub.pillars.world.title"),
      body: t("hub.pillars.world.body"),
    },
    {
      icon: "🧠",
      title: t("hub.pillars.memory.title"),
      body: t("hub.pillars.memory.body"),
    },
    {
      icon: "🎲",
      title: t("hub.pillars.engine.title"),
      body: t("hub.pillars.engine.body"),
    },
    {
      icon: "📖",
      title: t("hub.pillars.persistence.title"),
      body: t("hub.pillars.persistence.body"),
    },
  ];

  const resume = (id?: string) => {
    if (id) {
      if (loadCampaignById(id)) navigate(toLocalized(`/play/${id}/world`));
      return;
    }
    const loaded = continueLatest();
    if (loaded) navigate(toLocalized(`/play/${loaded}/world`));
    else navigate(toLocalized("/new"));
  };

  return (
    <div className="space-y-12 ls-fade-in">
      <SEO title={t("hub.meta.title")} description={t("hub.meta.description")} />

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
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#0a0a0f]/95 via-[#0a0a0f]/75 to-slate-950/90"
          aria-hidden="true"
        />
        <div className="relative grid gap-8 p-5 sm:p-10 lg:grid-cols-[1.4fr_0.9fr] lg:p-14">
          <div className="space-y-5">
            <p className="inline-flex items-center gap-2 rounded-full border border-amber-500/35 bg-amber-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-amber-300">
              {t("hub.hero.badge")}
            </p>
            <h1 className="font-cinzel text-3xl leading-tight sm:text-5xl lg:text-6xl">
              {t("hub.hero.titleBefore")}
              <span className="text-gold-gradient">{t("hub.hero.titleHighlight")}</span>
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
              {t("hub.hero.body")}
            </p>
            <div className="flex flex-wrap gap-3">
              {current ? (
                <Button variant="gold" size="lg" onClick={() => resume(current.id)}>
                  {t("hub.hero.continue")}
                </Button>
              ) : (
                <Button variant="gold" size="lg" onClick={() => navigate(toLocalized("/new"))}>
                  {t("hub.hero.begin")}
                </Button>
              )}
              <Button variant="secondary" size="lg" onClick={() => navigate(toLocalized("/campaigns"))}>
                {t("hub.hero.myCampaigns")}
              </Button>
              <Button variant="ghost" size="lg" onClick={() => navigate(toLocalized("/creator"))}>
                {t("hub.hero.creator")}
              </Button>
            </div>
            <div className="flex flex-wrap gap-4 pt-1 text-[11px] text-slate-400">
              <span>{t("hub.hero.badges.checks")}</span>
              <span>{t("hub.hero.badges.memory")}</span>
              <span>{t("hub.hero.badges.saves")}</span>
              <span>{t("hub.hero.badges.models")}</span>
            </div>
          </div>

          <div className="relative">
            <div className="rounded-2xl border border-amber-500/25 bg-slate-950/80 p-4 shadow-xl backdrop-blur-md sm:p-5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                {current ? t("hub.hero.card.inProgress") : t("hub.hero.card.noCampaign")}
              </p>
              {current ? (
                <>
                  <h2 className="mt-1 font-cinzel text-xl font-bold text-amber-200">{current.name}</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    {current.worldName} · {titleCase(current.mode)} · {titleCase(current.theme)}
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                      <p className="text-[10px] uppercase text-slate-500">{t("hub.hero.card.chapter")}</p>
                      <p className="font-bold text-slate-100">
                        {t("hub.hero.card.chapter")} {current.chapter}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                      <p className="text-[10px] uppercase text-slate-500">{t("hub.hero.card.level")}</p>
                      <p className="font-bold text-slate-100">
                        {t("hub.hero.card.level")} {current.level}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                      <p className="text-[10px] uppercase text-slate-500">{t("hub.hero.card.location")}</p>
                      <p className="truncate font-bold text-slate-100">{current.locationName}</p>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                      <p className="text-[10px] uppercase text-slate-500">{t("hub.hero.card.playtime")}</p>
                      <p className="font-bold text-slate-100">{formatDuration(current.playTimeSeconds)}</p>
                    </div>
                  </div>
                  <div className="mt-4">
                    <ProgressBar
                      value={current.activeQuestCount}
                      max={Math.max(4, current.activeQuestCount)}
                      label={t("hub.hero.card.activeLeads")}
                      valueLabel={`${current.activeQuestCount}`}
                      height="sm"
                    />
                  </div>
                  <p className="mt-3 text-[11px] text-slate-500">
                    {t("hub.hero.card.lastPlayed", { date: formatDate(current.lastPlayedAt) })}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button variant="gold" size="sm" onClick={() => resume(current.id)}>
                      {t("hub.hero.card.resume")}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => navigate(toLocalized("/campaigns"))}>
                      {t("hub.hero.card.manage")}
                    </Button>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <p className="font-cinzel text-lg text-slate-200">{t("hub.hero.card.firstWorld")}</p>
                  <p className="text-xs leading-relaxed text-slate-400">
                    {t("hub.hero.card.firstWorldBody")}
                  </p>
                  <Button variant="gold" size="sm" onClick={() => navigate(toLocalized("/new"))}>
                    {t("hub.hero.card.createCampaign")}
                  </Button>
                </div>
              )}
            </div>
            <div
              className="mt-3 rounded-2xl border p-4"
              style={{
                borderColor: `${theme.palette[0]}55`,
                background: `linear-gradient(135deg, ${theme.palette[1]}33, #0a0a0f)`,
              }}
            >
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                {t("hub.hero.card.tonightsWorld")}
              </p>
              <p className="mt-1 font-cinzel text-base font-bold text-amber-100">
                {current ? current.worldName : t("hub.hero.card.notGenerated")}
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
              {t("hub.section.title")}
            </h2>
            <p className="mt-1 text-sm text-slate-400">{t("hub.section.subtitle")}</p>
          </div>
          <p className="text-xs text-slate-500">
            {t("hub.section.signedIn", { name: settings.profileName })}
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <Link
            to={toLocalized("/new")}
            className="group rounded-2xl border border-amber-500/25 bg-gradient-to-br from-amber-500/10 to-slate-950 p-4 transition-all hover:-translate-y-1 hover:border-amber-400/60"
          >
            <span className="text-2xl" aria-hidden="true">✦</span>
            <h3 className="mt-2 font-cinzel font-bold text-amber-200">{t("hub.actions.new.title")}</h3>
            <p className="mt-1 text-xs text-slate-400">{t("hub.actions.new.body")}</p>
            <p className="mt-3 text-[11px] font-semibold text-amber-400 group-hover:text-amber-300">
              {t("hub.actions.new.cta")}
            </p>
          </Link>
          <Link
            to={toLocalized("/campaigns")}
            className="group rounded-2xl border border-slate-800 bg-slate-950/70 p-4 transition-all hover:-translate-y-1 hover:border-amber-500/40"
          >
            <span className="text-2xl" aria-hidden="true">📚</span>
            <h3 className="mt-2 font-cinzel font-bold text-slate-100">{t("hub.actions.campaigns.title")}</h3>
            <p className="mt-1 text-xs text-slate-400">{t("hub.actions.campaigns.body")}</p>
            <p className="mt-3 text-[11px] font-semibold text-amber-400 group-hover:text-amber-300">
              {t("hub.actions.campaigns.cta")}
            </p>
          </Link>
          <Link
            to={toLocalized("/creator")}
            className="group rounded-2xl border border-slate-800 bg-slate-950/70 p-4 transition-all hover:-translate-y-1 hover:border-amber-500/40"
          >
            <span className="text-2xl" aria-hidden="true">🛠️</span>
            <h3 className="mt-2 font-cinzel font-bold text-slate-100">{t("hub.actions.creator.title")}</h3>
            <p className="mt-1 text-xs text-slate-400">{t("hub.actions.creator.body")}</p>
            <p className="mt-3 text-[11px] font-semibold text-amber-400 group-hover:text-amber-300">
              {t("hub.actions.creator.cta")}
            </p>
          </Link>
          <Link
            to={toLocalized(current ? `/play/${current.id}/codex` : "/campaigns")}
            className="group rounded-2xl border border-slate-800 bg-slate-950/70 p-4 transition-all hover:-translate-y-1 hover:border-amber-500/40"
          >
            <span className="text-2xl" aria-hidden="true">📖</span>
            <h3 className="mt-2 font-cinzel font-bold text-slate-100">{t("hub.actions.codex.title")}</h3>
            <p className="mt-1 text-xs text-slate-400">
              {current ? t("hub.actions.codex.body") : t("hub.actions.codex.bodyEmpty")}
            </p>
            <p className="mt-3 text-[11px] font-semibold text-amber-400 group-hover:text-amber-300">
              {t("hub.actions.codex.cta")}
            </p>
          </Link>
          <Link
            to={toLocalized("/achievements")}
            className="group rounded-2xl border border-slate-800 bg-slate-950/70 p-4 transition-all hover:-translate-y-1 hover:border-amber-500/40"
          >
            <span className="text-2xl" aria-hidden="true">🏆</span>
            <h3 className="mt-2 font-cinzel font-bold text-slate-100">{t("hub.actions.achievements.title")}</h3>
            <p className="mt-1 text-xs text-slate-400">{t("hub.actions.achievements.body")}</p>
            <p className="mt-3 text-[11px] font-semibold text-amber-400 group-hover:text-amber-300">
              {t("hub.actions.achievements.cta")}
            </p>
          </Link>
        </div>
      </section>

      {activeEntries.length > 0 && (
        <section aria-labelledby="recent-campaigns">
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <h2 id="recent-campaigns" className="font-cinzel text-2xl font-bold text-slate-100">
                {t("hub.recent.title")}
              </h2>
              <p className="mt-1 text-sm text-slate-400">{t("hub.recent.subtitle")}</p>
            </div>
            <Link to={toLocalized("/campaigns")} className="text-xs font-semibold text-amber-400 hover:text-amber-300">
              {t("hub.recent.viewAll")}
            </Link>
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {activeEntries.slice(0, 3).map(({ summary }) => {
              const entryTheme = THEMES[summary.theme];
              return (
                <article
                  key={summary.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-950/70 p-4"
                >
                  <div>
                    <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-slate-500">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: entryTheme.palette[0] }}
                        aria-hidden="true"
                      />
                      {entryTheme.label}
                      <span>·</span>
                      <span>{t("hub.recent.leads", { count: summary.activeQuestCount })}</span>
                    </div>
                    <h3 className="mt-2 font-cinzel text-lg font-bold text-slate-100">{summary.name}</h3>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {t("hub.recent.meta", {
                        world: summary.worldName,
                        chapter: summary.chapter,
                        level: summary.level,
                      })}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      {summary.locationName}
                      {summary.companionNames.length > 0
                        ? t("hub.recent.withCompanions", { names: summary.companionNames.join(", ") })
                        : ""}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <span className="text-[10px] text-slate-500">{formatDate(summary.lastPlayedAt)}</span>
                    <Button variant="secondary" size="sm" onClick={() => resume(summary.id)}>
                      {t("hub.recent.continue")}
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
          {t("hub.pillars.title")}
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {pillars.map((pillar) => (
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
              {t("hub.closing.title")}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{t("hub.closing.body")}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="gold" onClick={() => navigate(toLocalized("/new"))}>
              {t("hub.closing.start")}
            </Button>
            <Button variant="ghost" onClick={() => navigate(toLocalized("/settings"))}>
              {t("hub.closing.aiAccessibility")}
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
