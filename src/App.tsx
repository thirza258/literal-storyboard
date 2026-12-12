import { Link } from "react-router-dom";

export type OutcomeKind = "victory" | "defeat";
import GameProvider from "./app/GameProvider";
import AppRouter from "./app/AppRouter";
import ErrorBoundary from "./components/ui/ErrorBoundary";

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
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <span className="text-5xl" aria-hidden="true">🗺️</span>
      <h1 className="font-cinzel text-2xl font-bold text-slate-100">This road is not on the map.</h1>
      <p className="max-w-md text-sm text-slate-400">
        The page you were looking for does not exist, or the campaign link is incomplete.
      </p>
      <Link to="/" className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm font-semibold text-amber-200 hover:bg-amber-500/20">
        Return to the Game Hub
      </Link>
    </div>
  );
}