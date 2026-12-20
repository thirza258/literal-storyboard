import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { useLocalizedPath } from "../i18n/useLocalizedNavigation";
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
  const { t } = useTranslation();
  const toLocalized = useLocalizedPath();
  const navigate = useNavigate();
  const isPrivacy = initialTab === "privacy";

  return (
    <div className="space-y-8 ls-fade-in">
      <SEO
        title={isPrivacy ? t("legal.meta.privacyTitle") : t("legal.meta.termsTitle")}
        description={isPrivacy ? t("legal.meta.privacyDescription") : t("legal.meta.termsDescription")}
      />

      <header className="space-y-3 text-center">
        <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-amber-400">
          {t("legal.eyebrow")}
        </p>
        <h1 className="font-cinzel text-3xl font-bold text-gold-gradient sm:text-5xl">
          {isPrivacy ? t("legal.privacyTitle") : t("legal.termsTitle")}
        </h1>
        <p className="text-xs text-slate-400">{t("legal.lastUpdated", { date: LAST_UPDATED })}</p>
        <div className="flex justify-center gap-2 pt-2" role="tablist" aria-label={t("legal.eyebrow")}>
          {(["privacy", "terms"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={initialTab === tab}
              onClick={() => navigate(toLocalized(tab === "privacy" ? "/privacy" : "/terms"))}
              className={`rounded-xl border px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                initialTab === tab
                  ? "border-amber-400 bg-amber-400/15 text-amber-200"
                  : "border-slate-700 text-slate-400 hover:border-slate-500 hover:text-white"
              }`}
            >
              {tab === "privacy" ? t("legal.tabs.privacy") : t("legal.tabs.terms")}
            </button>
          ))}
        </div>
      </header>

      <div className="space-y-7 rounded-2xl border border-amber-500/20 bg-slate-950/70 p-5 text-sm leading-relaxed text-slate-300 sm:p-8">
        {isPrivacy ? (
          <>
            <Section title={t("legal.privacy.s1.title")}>
              <p>{t("legal.privacy.s1.p1")}</p>
              <p>{t("legal.privacy.s1.p2")}</p>
            </Section>

            <Section title={t("legal.privacy.s2.title")}>
              <p>{t("legal.privacy.s2.p1")}</p>
              <p>{t("legal.privacy.s2.p2")}</p>
              <ul className="list-disc space-y-1 pl-6 text-slate-200">
                <li>
                  <a
                    className="font-semibold text-amber-400 hover:underline"
                    href="https://openrouter.ai/privacy"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t("legal.privacy.s2.links.privacy")}
                  </a>
                </li>
                <li>
                  <a
                    className="font-semibold text-amber-400 hover:underline"
                    href="https://openrouter.ai/terms"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t("legal.privacy.s2.links.terms")}
                  </a>
                </li>
              </ul>
              <p>{t("legal.privacy.s2.p3")}</p>
            </Section>

            <Section title={t("legal.privacy.s3.title")}>
              <p>{t("legal.privacy.s3.p1")}</p>
              <p>{t("legal.privacy.s3.p2")}</p>
            </Section>

            <Section title={t("legal.privacy.s4.title")}>
              <p>{t("legal.privacy.s4.p1")}</p>
            </Section>

            <Section title={t("legal.privacy.s5.title")}>
              <p>{t("legal.privacy.s5.p1")}</p>
            </Section>

            <Section title={t("legal.privacy.s6.title")}>
              <p>
                {t("legal.privacy.s6.p1")}{" "}
                <a className="font-semibold text-amber-400 hover:underline" href="mailto:nevatalapp@gmail.com">
                  nevatalapp@gmail.com
                </a>
              </p>
            </Section>
          </>
        ) : (
          <>
            {(["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8"] as const).map((sec) => (
              <Section key={sec} title={t(`legal.terms.${sec}.title`)}>
                <p>{t(`legal.terms.${sec}.p1`)}</p>
              </Section>
            ))}
          </>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-4 text-xs text-slate-400">
          <Link to={toLocalized("/")} className="font-semibold text-amber-400 hover:underline">
            {t("legal.backToHub")}
          </Link>
          <span>{t("legal.footerNote")}</span>
        </div>
      </div>
    </div>
  );
}
