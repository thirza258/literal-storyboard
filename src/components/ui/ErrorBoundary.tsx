import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/** Keeps a runtime error from turning the whole game into a blank page. */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("Literal Storyboard runtime error:", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0a0a0f] p-6 text-slate-100">
        <div className="w-full max-w-lg space-y-4 rounded-2xl border border-rose-500/30 bg-slate-950/85 p-6 text-center shadow-2xl">
          <span className="text-4xl" aria-hidden="true">
            ⚠️
          </span>
          <h1 className="font-cinzel text-2xl font-bold text-rose-200">The story hit a snag.</h1>
          <p className="text-sm leading-relaxed text-slate-400">
            A runtime error interrupted the interface. Your campaign is saved in this browser after every
            consequential action, so reloading should return you to the last snapshot.
          </p>
          <p className="rounded-lg border border-slate-800 bg-slate-900/60 p-2 font-mono text-[10px] text-slate-500">
            {this.state.error.message}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 px-5 py-2.5 text-sm font-bold text-slate-950"
            >
              Reload the game
            </button>
            <a
              href="/campaigns"
              className="rounded-xl border border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-300 hover:border-amber-500/50"
            >
              Go to My Campaigns
            </a>
          </div>
        </div>
      </div>
    );
  }
}