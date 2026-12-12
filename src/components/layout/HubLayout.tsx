import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useGameStore } from "../../game/state/gameStore";
import { cn } from "../../lib/format";

const NAV = [
  { to: "/", label: "Game Hub", icon: "🏠", end: true },
  { to: "/campaigns", label: "My Campaigns", icon: "📚" },
  { to: "/new", label: "New Campaign", icon: "✦" },
  { to: "/creator", label: "Adventure Creator", icon: "🛠️" },
  { to: "/achievements", label: "Achievements", icon: "🏆" },
  { to: "/settings", label: "Settings", icon: "⚙️" },
];

const MOBILE_NAV = [
  { to: "/", label: "Hub", icon: "🏠", end: true },
  { to: "/campaigns", label: "Campaigns", icon: "📚" },
  { to: "/new", label: "New", icon: "✦" },
  { to: "/creator", label: "Creator", icon: "🛠️" },
  { to: "/settings", label: "Settings", icon: "⚙️" },
];

function navClass({ isActive }: { isActive: boolean }) {
  return cn(
    "rounded-lg px-3 py-2 text-xs font-semibold transition-colors",
    isActive
      ? "bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20"
      : "text-slate-300 hover:bg-slate-800/80 hover:text-amber-200"
  );
}

export default function HubLayout() {
  const campaign = useGameStore((state) => state.campaign);
  const library = useGameStore((state) => state.library);
  const settings = useGameStore((state) => state.settings);
  const location = useLocation();
  const activeSummary = library.find((entry) => entry.summary.id === campaign?.id)?.summary;

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-slate-100">
      <header className="fixed inset-x-0 top-0 z-40 border-b border-amber-500/20 bg-[#0a0a0f]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-3 sm:px-6">
          <Link to="/" className="flex min-w-0 items-center gap-2.5 group">
            <span className="text-xl group-hover:scale-110 transition-transform" aria-hidden="true">
              ⚔️
            </span>
            <span className="truncate font-cinzel text-base font-bold tracking-wide group-hover:text-amber-300 sm:text-lg">
              Literal Storyboard
            </span>
            <span className="hidden rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] uppercase text-amber-400 lg:inline">
              Living World RPG
            </span>
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
                <span className="mr-1.5" aria-hidden="true">
                  {item.icon}
                </span>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {campaign && (
              <Link
                to={`/play/${campaign.id}/world`}
                className="hidden rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/20 sm:inline-flex"
              >
                Continue {activeSummary?.name ? `“${activeSummary.name}”` : "Adventure"}
              </Link>
            )}
            <Link
              to="/profile"
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-full border border-amber-500/40 bg-slate-900 text-xs font-bold text-amber-300 hover:border-amber-300",
                location.pathname === "/profile" && "ring-2 ring-amber-400/50"
              )}
              aria-label={`Profile for ${settings.profileName}`}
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
          <p>
            <span className="font-cinzel font-bold text-slate-300">Literal Storyboard</span> · an educational
            AI narrative experiment by Nevatal.
          </p>
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center justify-center gap-4">
            <Link to="/about" className="hover:text-amber-300">
              About
            </Link>
            <Link to="/privacy" className="hover:text-amber-300">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-amber-300">
              Terms
            </Link>
            <Link to="/achievements" className="hover:text-amber-300">
              Achievements
            </Link>
            <Link to="/profile" className="hover:text-amber-300">
              Profile
            </Link>
          </nav>
        </div>
        <p className="mx-auto mt-4 max-w-7xl text-center text-[11px] leading-relaxed text-slate-600 sm:text-left">
          This is a fictional, educational game. AI-generated content is reviewed by the deterministic game engine;
          campaigns and saves are stored locally in your browser. No account or cloud sync is required.
        </p>
      </footer>

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-amber-500/20 bg-[#0a0a0f]/95 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto flex max-w-xl items-stretch justify-around px-1 py-1 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
          {MOBILE_NAV.map((item) => (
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