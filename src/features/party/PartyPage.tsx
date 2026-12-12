import { Link } from "react-router-dom";
import SEO from "../../components/SEO";
import Button from "../../components/ui/Button";
import Panel from "../../components/ui/Panel";
import ProgressBar from "../../components/ui/ProgressBar";
import { useGameStore } from "../../game/state/gameStore";
import {
  activeCompanions,
  companionRoleLabel,
  RELATIONSHIP_DIMENSIONS,
  reserveCompanions,
} from "../../game/engine/companions";
import { getPursuitObjective } from "../../game/engine/quests";
import { ABILITY_MAP } from "../../game/data/abilities";
import { cn, titleCase } from "../../lib/format";
import type { NPC, RelationshipDimension } from "../../game/domain/types";

function relationshipBarClass(value: number): string {
  if (value >= 50) return "bg-emerald-500";
  if (value >= 15) return "bg-teal-500";
  if (value > -15) return "bg-slate-500";
  if (value > -50) return "bg-orange-500";
  return "bg-rose-500";
}

function CompanionCard({ campaignId, npc, active }: { campaignId: string; npc: NPC; active: boolean }) {
  const setCompanionActive = useGameStore((state) => state.setCompanionActive);
  const campaign = useGameStore((state) => state.campaign);
  if (!campaign || !npc.companion) return null;
  const personalQuest = npc.companion.personalQuestId
    ? campaign.quests.find((quest) => quest.id === npc.companion?.personalQuestId)
    : undefined;
  const objective = personalQuest ? getPursuitObjective(personalQuest) : undefined;

  return (
    <article className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-amber-500/40 bg-slate-900 font-cinzel text-sm font-bold text-amber-300">
            {npc.name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <h3 className="font-cinzel text-base font-bold text-slate-100">{npc.name}</h3>
            <p className="text-[11px] text-slate-400">{npc.title ?? npc.role} · {companionRoleLabel(npc.companion.role)}</p>
            <p className="text-[10px] text-slate-500">{npc.activity} · {titleCase(npc.companion.combatRole)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase",
              active ? "border-emerald-500/40 text-emerald-300" : "border-slate-600 text-slate-400"
            )}
          >
            {active ? "Active party" : "Reserve"}
          </span>
          <Button
            variant={active ? "ghost" : "secondary"}
            size="sm"
            onClick={() => setCompanionActive(npc.id, !active)}
          >
            {active ? "Move to reserve" : "Add to party"}
          </Button>
        </div>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-slate-400">{npc.description}</p>

      <div className="mt-2 flex flex-wrap gap-1.5 text-[9px] text-slate-400">
        {npc.abilities.slice(0, 3).map((abilityId) => {
          const ability = ABILITY_MAP[abilityId];
          return ability ? (
            <span key={abilityId} className="rounded border border-amber-500/25 bg-amber-500/5 px-1.5 py-0.5 text-amber-200">
              {ability.name}
            </span>
          ) : null;
        })}
        {Object.entries(npc.skills)
          .sort(([, a], [, b]) => b - a)
          .slice(0, 3)
          .map(([skill, rank]) => (
            <span key={skill} className="rounded border border-slate-700 px-1.5 py-0.5">
              {skill.replace(/([A-Z])/g, " $1")} +{rank}
            </span>
          ))}
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-2.5">
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-slate-500">Companion loyalty</span>
            <span className="font-mono text-amber-200">{npc.companion.loyalty}/100</span>
          </div>
          <ProgressBar className="mt-1" value={npc.companion.loyalty} max={100} tone="amber" height="sm" />
          <p className="mt-1 text-[9px] text-slate-500">
            Leaves below {npc.companion.leaveThreshold} loyalty or very low trust.
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-2.5">
          <p className="text-[10px] uppercase tracking-wider text-slate-500">Personal quest</p>
          {personalQuest ? (
            <>
              <p className="mt-0.5 text-xs font-semibold text-amber-200">{personalQuest.title}</p>
              <p className="text-[10px] text-slate-400">
                {personalQuest.status} · {objective?.description ?? "Resolved"}
              </p>
              <Link
                to={`/play/${campaignId}/quests`}
                className="mt-1 inline-block text-[10px] font-semibold text-amber-400 hover:text-amber-300"
              >
                Open quest journal →
              </Link>
            </>
          ) : (
            <p className="mt-0.5 text-[11px] text-slate-400">Speak with them to learn what they need.</p>
          )}
        </div>
      </div>

      <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
        {RELATIONSHIP_DIMENSIONS.map((dimension) => {
          const value = npc.relationship[dimension.id as RelationshipDimension];
          return (
            <div key={dimension.id} className="flex items-center gap-2">
              <span className="w-16 shrink-0 text-[10px] text-slate-500">{dimension.label}</span>
              <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                <div
                  className={cn("absolute inset-y-0 rounded-full", relationshipBarClass(value))}
                  style={{
                    left: value >= 0 ? "50%" : `${50 - (Math.abs(value) / 100) * 50}%`,
                    width: `${(Math.abs(value) / 100) * 50}%`,
                  }}
                />
                <div className="absolute inset-y-0 left-1/2 w-px bg-slate-600" aria-hidden="true" />
              </div>
              <span className="w-7 shrink-0 text-right font-mono text-[9px] text-slate-400">{value}</span>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {npc.personalityTraits.map((trait) => (
          <span key={trait} className="rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[9px] text-slate-400">
            {trait}
          </span>
        ))}
      </div>

      {npc.memories.length > 0 && (
        <details className="mt-2">
          <summary className="cursor-pointer text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Shared memories ({npc.memories.length})
          </summary>
          <ul className="mt-1 max-h-32 space-y-1 overflow-y-auto pr-1">
            {npc.memories.slice(-6).reverse().map((memory) => (
              <li key={memory.id} className="text-[10px] leading-relaxed text-slate-400">
                · {memory.summary}
              </li>
            ))}
          </ul>
        </details>
      )}
    </article>
  );
}

export default function PartyPage() {
  const campaign = useGameStore((state) => state.campaign);
  if (!campaign) return null;
  const active = activeCompanions(campaign);
  const reserve = reserveCompanions(campaign);
  const metCandidates = campaign.npcs.filter(
    (npc) => npc.companion && !npc.companion.recruited && npc.met && npc.alive
  );
  const unmetCandidates = campaign.npcs.filter(
    (npc) => npc.companion && !npc.companion.recruited && !npc.met && npc.alive
  );

  return (
    <div className="space-y-3 ls-fade-in">
      <SEO
        title={`Party — ${campaign.name}`}
        description={`Active party, reserve companions, relationships, personal quests, and loyalty for ${campaign.name}.`}
      />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-amber-400">Party & relationships</p>
          <h1 className="font-cinzel text-2xl font-bold text-slate-100 sm:text-3xl">Your party</h1>
          <p className="text-xs text-slate-400">
            Up to four active members including {campaign.player.name}. Companions have six independent relationship dimensions and can leave.
          </p>
        </div>
        <span className="rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1 text-[11px] text-slate-400">
          Active {active.length + 1}/4 · Reserve {reserve.length}
        </span>
      </div>

      <Panel title="Active party" subtitle="These characters fight with you and comment on your decisions.">
        <div className="grid gap-2 sm:grid-cols-4">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-amber-500/50 bg-slate-900 font-cinzel text-sm font-bold text-amber-300">
              {campaign.player.name.slice(0, 2).toUpperCase()}
            </div>
            <p className="mt-2 text-xs font-bold text-slate-100">{campaign.player.name}</p>
            <p className="text-[10px] text-slate-400">Level {campaign.player.level} · Player</p>
            <p className="mt-1 text-[9px] text-slate-500">{campaign.player.classId} · You</p>
          </div>
          {active.map((npc) => (
            <div key={npc.id} className="rounded-xl border border-slate-800 bg-slate-900/40 p-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-600 bg-slate-950 font-cinzel text-xs font-bold text-slate-300">
                {npc.name.slice(0, 2).toUpperCase()}
              </div>
              <p className="mt-2 text-xs font-bold text-slate-100">{npc.name}</p>
              <p className="text-[10px] text-slate-400">{companionRoleLabel(npc.companion?.role ?? "support")}</p>
              <p className="mt-1 text-[9px] text-slate-500">Loyalty {npc.companion?.loyalty ?? 0}</p>
            </div>
          ))}
          {Array.from({ length: Math.max(0, 3 - active.length) }).map((_, index) => (
            <div key={`empty-${index}`} className="flex min-h-[100px] items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-950/30 p-3 text-[10px] text-slate-600">
              Empty companion slot
            </div>
          ))}
        </div>
      </Panel>

      {active.length + reserve.length > 0 && (
        <div className="grid gap-3">
          {active.map((npc) => (
            <CompanionCard key={npc.id} campaignId={campaign.id} npc={npc} active />
          ))}
          {reserve.map((npc) => (
            <CompanionCard key={npc.id} campaignId={campaign.id} npc={npc} active={false} />
          ))}
        </div>
      )}

      {active.length + reserve.length === 0 && (
        <Panel>
          <p className="text-sm text-slate-400">
            You are travelling alone. Companions can be recruited through conversations, faction relationships, personal quests, and exploration.
          </p>
        </Panel>
      )}

      {metCandidates.length > 0 && (
        <Panel title="People willing to travel" subtitle="You have met these characters. Talk to them again to make the offer.">
          <div className="grid gap-2 sm:grid-cols-2">
            {metCandidates.map((npc) => (
              <div key={npc.id} className="rounded-xl border border-slate-800 bg-slate-900/40 p-3">
                <p className="text-sm font-bold text-slate-100">{npc.name}</p>
                <p className="text-[11px] text-slate-400">{npc.title ?? npc.role}</p>
                <p className="mt-1 text-[10px] text-slate-500">{npc.companion?.combatRole}</p>
                <p className="mt-1 text-[10px] text-slate-500">
                  Current activity: {npc.activity}. Trust {npc.relationship.trust}. Find them in the world and start a conversation.
                </p>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {metCandidates.length === 0 && unmetCandidates.length > 0 && (
        <Panel title="Travellers with their own business">
          <p className="text-xs text-slate-400">
            {unmetCandidates.length} potential companion{unmetCandidates.length === 1 ? "" : "s"} {unmetCandidates.length === 1 ? "is" : "are"} somewhere in the world. Explore settlements, taverns, academies, and forest camps; not everyone is waiting for you.
          </p>
        </Panel>
      )}

      <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-[11px] leading-relaxed text-slate-400">
        Relationship changes come from validated engine events. Fear and rivalry are independent of trust: a companion can respect you, fear you, and still leave. The reserve roster is safe from combat but still accrues loyalty changes from your decisions.
      </div>
    </div>
  );
}