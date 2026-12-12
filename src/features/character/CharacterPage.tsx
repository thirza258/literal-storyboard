import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import SEO from "../../components/SEO";
import Button from "../../components/ui/Button";
import Panel from "../../components/ui/Panel";
import ProgressBar from "../../components/ui/ProgressBar";
import { useGameStore } from "../../game/state/gameStore";
import { SKILLS, SKILL_CATEGORIES } from "../../game/data/skills";
import { ABILITY_MAP } from "../../game/data/abilities";
import { CLASSES, ANCESTRIES, BACKGROUNDS } from "../../game/data/characterOptions";
import { getItem, describeItemEffects } from "../../game/data/items";
import {
  carryingCapacity,
  effectiveAttributes,
  effectiveMaxHp,
  effectiveSkill,
  equipmentBonuses,
  inventoryWeight,
} from "../../game/engine/inventory";
import { attributeModifier, xpToNextLevel } from "../../game/engine/core";

const ATTRIBUTE_KEYS = ["strength", "dexterity", "intelligence", "wisdom", "charisma", "constitution", "arcana"] as const;

export default function CharacterPage() {
  const navigate = useNavigate();
  const campaign = useGameStore((state) => state.campaign);
  const allocateAttributePoint = useGameStore((state) => state.allocateAttributePoint);
  const allocateSkillPoint = useGameStore((state) => state.allocateSkillPoint);
  const portraits = useGameStore((state) => state.portraits);
  const ensurePlayerPortrait = useGameStore((state) => state.ensurePlayerPortrait);

  useEffect(() => {
    ensurePlayerPortrait();
  }, [ensurePlayerPortrait]);

  if (!campaign) return null;
  const player = campaign.player;
  const klass = CLASSES.find((item) => item.id === player.classId);
  const ancestry = ANCESTRIES.find((item) => item.id === player.ancestry.toLowerCase());
  const background = BACKGROUNDS.find((item) => item.label === player.background);
  const attributes = effectiveAttributes(campaign);
  const equipment = equipmentBonuses(campaign.inventory);
  const xp = xpToNextLevel(player.xp);
  const weight = inventoryWeight(campaign.inventory);
  const capacity = carryingCapacity(campaign);
  const portrait = portraits[player.id];

  return (
    <div className="space-y-3 ls-fade-in">
      <SEO title={`${player.name} — Character`} description={`Character sheet for ${player.name} in ${campaign.name}.`} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-amber-400">Character sheet</p>
          <h1 className="font-cinzel text-2xl font-bold text-slate-100 sm:text-3xl">{player.name}</h1>
          <p className="text-xs text-slate-400">
            Level {player.level} {klass?.label ?? player.classId} · {player.ancestry} · {player.background}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-[11px]">
          <span className="rounded-lg border border-slate-800 bg-slate-950/70 px-2 py-1 text-slate-400">
            {player.progression.unspentAttributePoints + player.progression.unspentSkillPoints} unspent points
          </span>
          <span className="rounded-lg border border-slate-800 bg-slate-950/70 px-2 py-1 text-slate-400">
            {player.conditions.length > 0 ? player.conditions.join(", ") : "No conditions"}
          </span>
        </div>
      </div>

      <div className="grid gap-3 xl:grid-cols-[300px_minmax(0,1fr)]">
        <div className="space-y-3">
          <Panel padded={false} className="overflow-hidden">
            <div className="relative aspect-[4/5] bg-slate-900">
              {portrait ? (
                <img src={portrait} alt={`Portrait of ${player.name}`} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 p-4 text-center">
                  <span className="flex h-20 w-20 items-center justify-center rounded-full border border-amber-500/40 bg-slate-950 font-cinzel text-2xl font-bold text-amber-300">
                    {player.name.slice(0, 2).toUpperCase()}
                  </span>
                  <p className="text-[10px] text-slate-500">Portrait generated when AI art is enabled.</p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950 to-transparent p-3">
                <p className="font-cinzel text-lg font-bold text-amber-100">{player.name}</p>
                <p className="text-[10px] text-slate-400">{player.visual.visualDescription}</p>
              </div>
            </div>
            <div className="space-y-2 p-3">
              <ProgressBar
                value={player.hp}
                max={effectiveMaxHp(campaign)}
                tone="emerald"
                label="Hit points"
                valueLabel={`${player.hp}/${effectiveMaxHp(campaign)}`}
              />
              <ProgressBar
                value={xp.current}
                max={xp.required}
                tone="amber"
                label={`XP to level ${xp.next}`}
                valueLabel={`${xp.current}/${xp.required}`}
              />
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-2">
                  <p className="text-[9px] uppercase text-slate-500">Attack</p>
                  <p className="font-bold text-slate-100">
                    +{2 + Math.floor(player.level / 2) + Math.max(0, attributeModifier(attributes.strength)) + equipment.attack}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-2">
                  <p className="text-[9px] uppercase text-slate-500">Defence</p>
                  <p className="font-bold text-slate-100">
                    {12 + equipment.defense + attributeModifier(attributes.dexterity)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-2">
                  <p className="text-[9px] uppercase text-slate-500">Carry</p>
                  <p className="font-bold text-slate-100">{weight.toFixed(1)} / {capacity}</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-2">
                  <p className="text-[9px] uppercase text-slate-500">Gold</p>
                  <p className="font-bold text-amber-200">{campaign.inventory.gold}</p>
                </div>
              </div>
            </div>
          </Panel>

          <Panel title="Background">
            <p className="text-xs leading-relaxed text-slate-300">{player.history}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {player.personalityTraits.map((trait) => (
                <span key={trait} className="rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] text-slate-300">
                  {trait}
                </span>
              ))}
            </div>
            {ancestry && <p className="mt-2 text-[11px] text-slate-500">{ancestry.description}</p>}
            {background && <p className="mt-1 text-[11px] text-slate-500">{background.description}</p>}
          </Panel>

          <Panel title="Equipment">
            <div className="space-y-1.5">
              {(["weapon", "armor", "accessory", "trinket"] as const).map((slot) => {
                const item = campaign.inventory.equipment[slot] ? getItem(campaign.inventory.equipment[slot]!) : undefined;
                return (
                  <div key={slot} className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/40 p-2">
                    <div>
                      <p className="text-[9px] uppercase text-slate-500">{slot}</p>
                      <p className="text-xs font-semibold text-slate-200">{item?.name ?? "Empty"}</p>
                    </div>
                    {item && <span className="text-[10px] text-slate-500">{describeItemEffects(item).slice(0, 2).join(" · ")}</span>}
                  </div>
                );
              })}
            </div>
            <Button variant="ghost" size="sm" className="mt-2 w-full" onClick={() => navigate(`/play/${campaign.id}/inventory`)}>
              Manage inventory
            </Button>
          </Panel>
        </div>

        <div className="space-y-3">
          <Panel
            title="Attributes"
            subtitle="d20 checks add the relevant attribute modifier. Spend level-up points here."
            actions={
              player.progression.unspentAttributePoints > 0 ? (
                <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                  {player.progression.unspentAttributePoints} to spend
                </span>
              ) : undefined
            }
          >
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {ATTRIBUTE_KEYS.map((key) => {
                const base = attributes[key];
                const mod = attributeModifier(base);
                return (
                  <div key={key} className="rounded-xl border border-slate-800 bg-slate-900/40 p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold capitalize text-slate-200">{key}</p>
                      <span className="font-mono text-sm font-bold text-amber-200">{base}</span>
                    </div>
                    <p className="text-[10px] text-slate-500">
                      modifier {mod >= 0 ? "+" : ""}{mod}
                    </p>
                    {player.progression.unspentAttributePoints > 0 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="mt-1.5 w-full"
                        onClick={() => allocateAttributePoint(key)}
                        disabled={base >= 20}
                      >
                        +1
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel
            title="Skills"
            subtitle="Skill rank is added directly to the d20 result. Equipment bonuses are included."
            actions={
              player.progression.unspentSkillPoints > 0 ? (
                <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                  {player.progression.unspentSkillPoints} to spend
                </span>
              ) : undefined
            }
          >
            <div className="grid gap-3 md:grid-cols-2">
              {SKILL_CATEGORIES.map((category) => (
                <div key={category.id}>
                  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">{category.label}</p>
                  <ul className="space-y-1">
                    {SKILLS.filter((skill) => skill.category === category.id).map((skill) => {
                      const rank = effectiveSkill(campaign, skill.id);
                      const canSpend = player.progression.unspentSkillPoints > 0 && (player.skills[skill.id] ?? 0) < 5;
                      return (
                        <li key={skill.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-900/30 px-2 py-1.5">
                          <div className="min-w-0">
                            <p className="truncate text-[11px] font-semibold text-slate-200">{skill.name}</p>
                            <p className="truncate text-[9px] text-slate-500">{skill.description}</p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <span className="font-mono text-[10px] text-amber-200">+{rank}</span>
                            {canSpend && (
                              <button
                                type="button"
                                onClick={() => allocateSkillPoint(skill.id)}
                                className="rounded border border-slate-700 px-1.5 py-0.5 text-[9px] font-bold text-slate-300 hover:border-amber-500"
                                aria-label={`Increase ${skill.name}`}
                              >
                                +
                              </button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="Abilities" subtitle="Class abilities used in turn-based combat. Cooldowns recover each round.">
            <div className="grid gap-2 sm:grid-cols-2">
              {player.abilities.map((id) => {
                const ability = ABILITY_MAP[id];
                if (!ability) return null;
                return (
                  <div key={id} className="rounded-xl border border-slate-800 bg-slate-900/40 p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-amber-200">{ability.name}</p>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] uppercase text-slate-400">{ability.kind}</span>
                    </div>
                    <p className="mt-1 text-[10px] text-slate-400">{ability.description}</p>
                    <p className="mt-1 text-[9px] text-slate-500">
                      Cooldown {ability.cooldown}
                      {ability.damageMultiplier ? ` · ×${ability.damageMultiplier} damage` : ""}
                      {ability.heal ? ` · heals ${ability.heal}` : ""}
                    </p>
                  </div>
                );
              })}
              {player.abilities.length === 0 && <p className="text-xs text-slate-400">No abilities yet.</p>}
            </div>
          </Panel>

          {player.progression.milestones.length > 0 && (
            <Panel title="Milestones">
              <ul className="space-y-1 text-[11px] text-slate-400">
                {player.progression.milestones.map((milestone) => (
                  <li key={milestone}>✓ {milestone}</li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}