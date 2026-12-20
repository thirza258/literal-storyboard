import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import SEO from "../../components/SEO";
import { useLocalizedPath } from "../../i18n/useLocalizedNavigation";

export default function NotFoundPage() {
  const { t } = useTranslation();
  const toLocalized = useLocalizedPath();

  return (
    <div className="min-h-screen bg-[#0a0a0f]">
      <SEO
        title={t("pagesMeta.notFound.title")}
        description={t("pagesMeta.notFound.description")}
        noIndex
      />
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center text-slate-100">
        <span className="text-5xl" aria-hidden="true">🗺️</span>
        <h1 className="font-cinzel text-3xl font-bold">{t("notFound.title")}</h1>
        <p className="max-w-md text-sm text-slate-400">{t("notFound.body")}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Link
            to={toLocalized("/")}
            className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-300"
          >
            {t("common.gameHub")}
          </Link>
          <Link
            to={toLocalized("/campaigns")}
            className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:border-amber-500/50"
          >
            {t("common.myCampaigns")}
          </Link>
        </div>
      </div>
    </div>
  );
}
