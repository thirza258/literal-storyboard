import { Link } from "react-router-dom";
import SEO from "../../components/SEO";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0f]">
      <SEO title="Page not found — Literal Storyboard" description="The requested page could not be found." />
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center text-slate-100">
        <span className="text-5xl" aria-hidden="true">🗺️</span>
        <h1 className="font-cinzel text-3xl font-bold">This road is not on the map.</h1>
        <p className="max-w-md text-sm text-slate-400">
          The page you were looking for does not exist, or the campaign link is incomplete. Check the address or
          return to your campaigns.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Link to="/" className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-300">
            Game Hub
          </Link>
          <Link to="/campaigns" className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:border-amber-500/50">
            My Campaigns
          </Link>
        </div>
      </div>
    </div>
  );
}