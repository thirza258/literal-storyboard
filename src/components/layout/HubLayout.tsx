import { useTranslation } from "react-i18next";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useGameStore } from "../../game/state/gameStore";
import {
  extractLocaleFromPath,
  LOCALES,
  localizePath,
  type Locale,
} from "../../i18n/languages";
import {
  useLocale,
  useLocalizedPath,
  useSwitchLocale,
} from "../../i18n/useLocalizedNavigation";
import { cn } from "../../lib/format";

function navClass({ isActive }: { isActive: boolean }) {
  return cn(
    "rounded-lg px-3 py-2 text-xs font-semibold transition-colors",
    isActive
      ? "bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20"
      : "text-slate-300 hover:bg-slate-800/80 hover:text-amber-200"
  );
}

export default function HubLayout() {
  const { t } = useTranslation();
  const locale = useLocale();
  const toLocalized = useLocalizedPath();
  const switchLocale = useSwitchLocale();
  const campaign = useGameStore((state) => state.campaign);
  const library = useGameStore((state) => state.library);
  const settings = useGameStore((state) => state.settings);
  const location = useLocation();
  const { basePath } = extractLocaleFromPath(location.pathname);
  const activeSummary = library.find((entry) => entry.summary.id === campaign?.id)?.summary;

  const navItems = [
    { to: toLocalized("/"), label: t("common.gameHub"), icon: "🏠", end: true },
    { to: toLocalized("/campaigns"), label: t("common.myCampaigns"), icon: "📚" },
    { to: toLocalized("/new"), label: t("common.newCampaign"), icon: "✦" },
    { to: toLocalized("/creator"), label: t("common.adventureCreator"), icon: "🛠️" },
    { to: toLocalized("/achievements"), label: t("common.achievements"), icon: "🏆" },
    { to: toLocalized("/settings"), label: t("common.settings"), icon: "⚙️" },
  ];

  const mobileNavItems = [
    { to: toLocalized("/"), label: t("nav.hub"), icon: "🏠", end: true },
    { to: toLocalized("/campaigns"), label: t("nav.campaigns"), icon: "📚" },
    { to: toLocalized("/new"), label: t("nav.new"), icon: "✦" },
    { to: toLocalized("/creator"), label: t("nav.creator"), icon: "🛠️" },
    { to: toLocalized("/settings"), label: t("nav.settings"), icon: "⚙️" },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-slate-100">
      <header className="fixed inset-x-0 top-0 z-40 border-b border-amber-500/20 bg-[#0a0a0f]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-3 sm:px-6">
          <Link to={toLocalized("/")} className="group flex min-w-0 items-center gap-2.5">
            <span className="text-xl transition-transform group-hover:scale-110" aria-hidden="true">
              ⚔️
            </span>
            <span className="truncate font-cinzel text-base font-bold tracking-wide group-hover:text-amber-300 sm:text-lg">
              {t("common.brand")}
            </span>
            <span className="hidden rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] uppercase text-amber-400 lg:inline">
              {t("common.livingWorldRpg")}
            </span>
          </Link>

          <nav aria-label={t("nav.mainNavigation")} className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
                <span className="mr-1.5" aria-hidden="true">
                  {item.icon}
                </span>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <label className="relative flex items-center">
              <span className="sr-only">{t("common.selectLanguage")}</span>
              <select
                aria-label={t("common.selectLanguage")}
                value={locale}
                onChange={(event) => switchLocale(event.target.value as Locale)}
                className="rounded-lg border border-slate-700 bg-slate-900/90 px-2 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-500/50 focus:border-amber-400 focus:outline-none"
              >
                {LOCALES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.nativeName}
                  </option>
                ))}
              </select>
            </label>

            {campaign && (
              <Link
                to={toLocalized(`/play/${campaign.id}/world`)}
                className="hidden rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/20 sm:inline-flex"
              >
                {activeSummary?.name
                  ? `${t("common.continue")} “${activeSummary.name}”`
                  : t("common.continueAdventure")}
              </Link>
            )}
            <Link
              to={toLocalized("/profile")}
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-full border border-amber-500/40 bg-slate-900 text-xs font-bold text-amber-300 hover:border-amber-300",
                basePath === "/profile" && "ring-2 ring-amber-400/50"
              )}
              aria-label={`${t("common.profile")}: ${settings.profileName}`}
              title={settings.profileName}
            >
              {settings.profileName.trim().slice(0, 2).toUpperCase() || "LS"}
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="mx-auto w-full max-w-7xl px-3 pb-28 pt-20 sm:px-6 lg:pb-16">
        <Outlet />
      </main>

      <footer className="border-t border-slate-800/80 bg-[#08080c] px-4 py-8 text-xs text-slate-500">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
          <p>{t("footer.educational")}</p>
          <nav aria-label={t("nav.footerNavigation")} className="flex flex-wrap items-center justify-center gap-4">
            <Link to={toLocalized("/about")} className="hover:text-amber-300">
              {t("nav.about")}
            </Link>
            <Link to={toLocalized("/privacy")} className="hover:text-amber-300">
              {t("common.privacyPolicy")}
            </Link>
            <Link to={toLocalized("/terms")} className="hover:text-amber-300">
              {t("common.termsOfService")}
            </Link>
            <Link to={toLocalized("/achievements")} className="hover:text-amber-300">
              {t("nav.achievements")}
            </Link>
            <Link to={toLocalized("/profile")} className="hover:text-amber-300">
              {t("nav.profile")}
            </Link>
          </nav>
        </div>

        <div className="mx-auto mt-4 flex max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-slate-500 sm:justify-start">
          <span>{t("common.language")}:</span>
          {LOCALES.map((item) => (
            <Link
              key={item.code}
              to={localizePath(basePath, item.code)}
              hrefLang={item.hreflang}
              lang={item.code}
              onClick={(event) => {
                event.preventDefault();
                switchLocale(item.code);
              }}
              className={cn(
                "transition-colors hover:text-amber-300",
                item.code === locale && "font-semibold text-amber-300"
              )}
            >
              {item.nativeName}
            </Link>
          ))}
        </div>

        <p className="mx-auto mt-4 max-w-7xl text-center text-[11px] leading-relaxed text-slate-600 sm:text-left">
          {t("footer.disclaimer")}
        </p>
      </footer>

      <nav
        aria-label={t("nav.mobileNavigation")}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-amber-500/20 bg-[#0a0a0f]/95 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto flex max-w-xl items-stretch justify-around px-1 py-1 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
          {mobileNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-lg px-1 py-1.5 text-[10px] font-semibold",
                  isActive ? "text-amber-300" : "text-slate-400",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                )
              }
            >
              <span aria-hidden="true" className="text-base leading-5">
                {item.icon}
              </span>
              <span className="truncate">{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
