import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import SEO from "../../components/SEO";
import { useLocalizedPath } from "../../i18n/useLocalizedNavigation";
import CampaignWizard from "./CampaignWizard";

export default function CreatorPage() {
  const { t } = useTranslation();
  const toLocalized = useLocalizedPath();
  return (
    <div className="space-y-6">
      <SEO
        title={t("pagesMeta.creator.title")}
        description={t("pagesMeta.creator.description")}
      />
      <section className="rounded-2xl border border-amber-500/25 bg-gradient-to-br from-amber-500/10 via-slate-950 to-slate-950 p-5 sm:p-8">
        <p className="text-[11px] font-bold uppercase tracking-widest text-amber-400">Controlled template creator</p>
        <h1 className="mt-2 font-cinzel text-3xl font-bold text-slate-100 sm:text-4xl">Adventure Creator</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300">
          Define a premise, world name, lore, and content boundaries, then let the deterministic generator build
          factions, regions, NPCs, quests, and a validated travel graph around it. This is the template-based
          creator from the first release; a full location-by-location editor can be layered on later without
          changing campaign saves.
        </p>
        <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-400">
          <Link to={toLocalized("/campaigns")} className="font-semibold text-amber-400 hover:text-amber-300">
            View existing campaigns →
          </Link>
          <span>·</span>
          <span>Custom template selected by default</span>
          <span>·</span>
          <span>Your restrictions are injected into every AI context</span>
        </div>
      </section>
      <CampaignWizard customPreset />
    </div>
  );
}