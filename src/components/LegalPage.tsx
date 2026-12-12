import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import SEO from "./SEO";

interface LegalPageProps {
  initialTab?: "privacy" | "terms";
}

const LAST_UPDATED = "December 11, 2026";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="border-b border-slate-800 pb-2 font-cinzel text-lg font-bold text-amber-300">{title}</h2>
      {children}
    </section>
  );
}

export default function LegalPage({ initialTab = "privacy" }: LegalPageProps) {
  const [activeTab, setActiveTab] = useState<"privacy" | "terms">(initialTab);
  const isPrivacy = activeTab === "privacy";

  return (
    <div className="space-y-8 ls-fade-in">
      <SEO
        title={`${isPrivacy ? "Privacy Policy" : "Terms of Service"} — Literal Storyboard`}
        description={`${isPrivacy ? "How Literal Storyboard stores campaign data locally and processes AI requests through OpenRouter." : "Terms for using Literal Storyboard, a local-first AI-assisted fantasy RPG."}`}
      />

      <header className="space-y-3 text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-amber-400">Legal</p>
        <h1 className="font-cinzel text-3xl font-bold text-gold-gradient sm:text-5xl">
          {isPrivacy ? "Privacy Policy" : "Terms of Service"}
        </h1>
        <p className="text-xs text-slate-400">Last updated: {LAST_UPDATED}</p>
        <div className="flex justify-center gap-2 pt-2" role="tablist" aria-label="Legal documents">
          {(["privacy", "terms"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              onClick={() => setActiveTab(tab)}
              className={`rounded-xl border px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                activeTab === tab
                  ? "border-amber-400 bg-amber-400/15 text-amber-200"
                  : "border-slate-700 text-slate-400 hover:border-slate-500 hover:text-white"
              }`}
            >
              {tab === "privacy" ? "Privacy Policy" : "Terms of Service"}
            </button>
          ))}
        </div>
      </header>

      <div className="space-y-7 rounded-2xl border border-amber-500/20 bg-slate-950/70 p-5 text-sm leading-relaxed text-slate-300 sm:p-8">
        {isPrivacy ? (
          <>
            <Section title="1. Local-first campaign data">
              <p>
                Literal Storyboard is a local-first browser game. Campaigns, characters, quests, relationships, world
                state, settings, save slots, and backups are stored in your browser's <strong>localStorage</strong>.
                Generated artwork is stored in <strong>IndexedDB</strong>. No account is created, and the application
                does not upload your campaign to a server operated by this project.
              </p>
              <p>
                Because saves are local, clearing site data, using a private window, changing browsers, or changing
                devices will not carry your campaigns across. Use the export feature in My Campaigns to keep a portable
                backup.
              </p>
            </Section>

            <Section title="2. AI processing through OpenRouter">
              <p>
                When AI generation is enabled and an OpenRouter key is configured, the application sends a compact
                scene context to <a className="font-semibold text-amber-400 hover:underline" href="https://openrouter.ai" target="_blank" rel="noopener noreferrer">OpenRouter</a>.
                Depending on the task, that context can include the player's chosen action or free-text line, current
                location and world facts, relevant NPC profiles and memories, active quest text, recent chronicle
                entries, and your content boundaries. It does not include an account identity, because none exists.
              </p>
              <p>
                Image prompts are also sent to OpenRouter for scene backgrounds and portraits when artwork generation is
                enabled. OpenRouter routes requests to the selected model providers; those providers' retention and
                training policies are governed by their own terms. Review:
              </p>
              <ul className="list-disc space-y-1 pl-6 text-slate-200">
                <li>
                  <a className="font-semibold text-amber-400 hover:underline" href="https://openrouter.ai/privacy" target="_blank" rel="noopener noreferrer">
                    OpenRouter Privacy Policy →
                  </a>
                </li>
                <li>
                  <a className="font-semibold text-amber-400 hover:underline" href="https://openrouter.ai/terms" target="_blank" rel="noopener noreferrer">
                    OpenRouter Terms of Service →
                  </a>
                </li>
              </ul>
              <p>
                You can disable narrative AI or artwork generation in Settings, or per campaign at creation. With AI
                disabled, the game uses bundled engine content and makes no OpenRouter requests.
              </p>
            </Section>

            <Section title="3. Your controls and retention">
              <p>
                You control local data through the campaign manager: rename, duplicate, export, archive, delete
                campaigns, load or delete save slots, and overwrite conflicting versions. Deleting a campaign removes
                its primary snapshot, slots, and automatic backups from this browser. Clearing site data removes
                settings and cached artwork.
              </p>
              <p>
                The application keeps no server-side copy and cannot recover a campaign you delete locally. Export is
                the only supported way to move a campaign between browsers or devices.
              </p>
            </Section>

            <Section title="4. Third-party resources">
              <p>
                This deployment loads fonts from Google Fonts and may include third-party advertising scripts
                (for example Google AdSense or Infolinks). Those services may receive your IP address, device and
                browser information, and cookie or similar identifiers under their own privacy policies. You can block
                them with a browser extension or content blocker; the game itself does not depend on advertising
                scripts to run.
              </p>
            </Section>

            <Section title="5. Children and sensitive content">
              <p>
                The game is a fictional fantasy experience intended for a general audience. AI content is constrained
                by your content boundaries, but generated text can still be unexpected or inaccurate. Parental
                supervision is recommended for younger players. Do not submit personal, sensitive, or confidential
                information in free-text fields, since that text may be sent to an AI provider when AI is enabled.
              </p>
            </Section>

            <Section title="6. Contact">
              <p>
                Questions about this policy or this deployment can be sent to{" "}
                <a className="font-semibold text-amber-400 hover:underline" href="mailto:nevatalapp@gmail.com">
                  nevatalapp@gmail.com
                </a>
                .
              </p>
            </Section>
          </>
        ) : (
          <>
            <Section title="1. Acceptance">
              <p>
                By using Literal Storyboard, you agree to these Terms of Service. If you do not agree, discontinue use
                of the application.
              </p>
            </Section>

            <Section title="2. The service">
              <p>
                Literal Storyboard is an educational, local-first fantasy role-playing game. The deterministic game
                engine controls rules, checks, combat, economy, quests, relationships, and endings. AI models may
                generate narrative prose, dialogue, lore, quest proposals, and artwork. AI output is fiction and may be
                incorrect, inconsistent, or surprising; it is not advice, factual information, or a promise about game
                state.
              </p>
            </Section>

            <Section title="3. Acceptable use">
              <p>
                You agree not to use the application to submit unlawful, abusive, harassing, or harmful content; to
                attempt to extract credentials or private data; to abuse AI endpoints; or to interfere with other
                users' access. If you supply an OpenRouter API key, you are responsible for its security, spend limits,
                and compliance with OpenRouter's terms.
              </p>
            </Section>

            <Section title="4. Saves, backups, and availability">
              <p>
                Campaigns are stored in your browser. You are responsible for exporting backups you care about. The
                project does not guarantee that localStorage, IndexedDB, a browser update, or a deployment change will
                preserve local data. Save migrations and backups are provided as best-effort safeguards, not a data
                recovery service.
              </p>
            </Section>

            <Section title="5. AI providers">
              <p>
                AI-assisted features are also subject to the{" "}
                <a className="font-semibold text-amber-400 hover:underline" href="https://openrouter.ai/terms" target="_blank" rel="noopener noreferrer">
                  OpenRouter Terms of Service
                </a>
                . Model availability, pricing, and behavior can change independently of this project. When models are
                unavailable, the game falls back to bundled content and remains playable.
              </p>
            </Section>

            <Section title="6. Disclaimer and limitation">
              <p>
                The application is provided "AS IS" and "AS AVAILABLE" under the MIT License, without warranties of any
                kind. To the maximum extent permitted by law, the project maintainers are not liable for lost campaign
                data, interrupted play, model-generated content, third-party service failures, or any indirect or
                consequential damages arising from use of the application.
              </p>
            </Section>

            <Section title="7. Intellectual property">
              <p>
                The application's source code is available under the MIT License. Fictional worlds, characters, and
                generated content in a campaign belong to the experience you create with the tool. Third-party
                libraries, fonts, advertising scripts, and AI models remain subject to their own licenses and terms.
              </p>
            </Section>

            <Section title="8. Changes and contact">
              <p>
                These terms may be updated as the game evolves; the latest version is shown on this page. Questions can
                be sent to{" "}
                <a className="font-semibold text-amber-400 hover:underline" href="mailto:nevatalapp@gmail.com">
                  nevatalapp@gmail.com
                </a>
                .
              </p>
            </Section>
          </>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-4 text-xs text-slate-400">
          <Link to="/" className="font-semibold text-amber-400 hover:underline">
            ← Back to the Game Hub
          </Link>
          <span>Literal Storyboard · local-first fantasy RPG</span>
        </div>
      </div>
    </div>
  );
}