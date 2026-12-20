import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export type OutcomeKind = "victory" | "defeat";
import GameProvider from "./app/GameProvider";
import AppRouter from "./app/AppRouter";
import ErrorBoundary from "./components/ui/ErrorBoundary";
import { useLocalizedPath } from "./i18n/useLocalizedNavigation";

export default function App() {
  return (
    <GameProvider>
      <ErrorBoundary>
        <AppRouter />
      </ErrorBoundary>
    </GameProvider>
  );
}

export function NotFoundInline() {
  const { t } = useTranslation();
  const toLocalized = useLocalizedPath();

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <span className="text-5xl" aria-hidden="true">🗺️</span>
      <h1 className="font-cinzel text-2xl font-bold text-slate-100">{t("notFound.title")}</h1>
      <p className="max-w-md text-sm text-slate-400">{t("notFound.body")}</p>
      <Link
        to={toLocalized("/")}
        className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm font-semibold text-amber-200 hover:bg-amber-500/20"
      >
        {t("notFound.back")}
      </Link>
    </div>
  );
}
