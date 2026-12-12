import { useEffect, useMemo, useRef, useState } from "react";
import type { Campaign, CombatState } from "../../game/domain/types";
import Button from "../../components/ui/Button";
import ProgressBar from "../../components/ui/ProgressBar";
import { useGameStore } from "../../game/state/gameStore";
import { getAbility } from "../../game/data/abilities";
import { getItem } from "../../game/data/items";
import { currentTurnCombatant, playerCombatant } from "../../game/engine/combat";
import { cn } from "../../lib/format";

interface CombatPanelProps {
  campaign: Campaign;
  combat: CombatState;
}

export default function CombatPanel({ campaign, combat }: CombatPanelProps) {
  const combatAction = useGameStore((state) => state.combatAction);
  const dismissScene = useGameStore((state) => state.dismissScene);
  const [targetId, setTargetId] = useState<string>("");
  const [allyTargetId, setAllyTargetId] = useState<string>("");
  const [itemId, setItemId] = useState<string>("");
  const [message, setMessage] = useState("");
  const logRef = useRef<HTMLDivElement>(null);

  const player = playerCombatant(combat);
  const current = currentTurnCombatant(combat);
  const isPlayerTurn = Boolean(player && current?.id === player.id && combat.status === "active");
  const enemies = combat.combatants.filter((combatant) => combatant.side === "enemy" && combatant.hp > 0);
  const allies = combat.combatants.filter((combatant) => combatant.side === "party" && combatant.hp > 0);
  const consumables = campaign.inventory.entries
    .map((entry) => ({ entry, item: getItem(entry.itemId) }))
    .filter(({ item }) => item?.category === "consumable");

  const activeTargetId = enemies.some((enemy) => enemy.id === targetId)
    ? targetId
    : enemies[0]?.id ?? "";
  const activeAllyTargetId = allies.some((ally) => ally.id === allyTargetId)
    ? allyTargetId
    : [...allies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]?.id ?? "";

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [combat.log.length]);

  const abilities = useMemo(
    () => (player?.abilities ?? []).map((id) => getAbility(id)).filter((ability): ability is NonNullable<typeof ability> => Boolean(ability)),
    [player?.abilities]
  );

  const act = (action: Parameters<typeof combatAction>[0]) => {
    const result = combatAction(action);
    setMessage(result.message);
  };

  const finished = combat.status !== "active";
  const statusLabel =
    combat.status === "victory"
      ? "Victory"
      : combat.status === "defeat"
        ? "Defeat"
        : combat.status === "fled"
          ? "Retreated"
          : "Battle";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-950/25 p-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-rose-300">Turn-based battle</p>
          <h2 className="font-cinzel text-lg font-bold text-slate-100">{statusLabel}</h2>
          <p className="text-xs text-slate-400">
            Round {combat.round} · {combat.environment} · {finished ? "Battle resolved" : `Current turn: ${current?.name ?? "—"}`}
          </p>
        </div>
        <div className="text-right text-xs text-slate-400">
          <p>Party {allies.length} · Enemies {enemies.length}</p>
          <p>{finished ? `Earned ${combat.rewardXp} XP` : "Companions act automatically"}</p>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {combat.combatants.map((combatant) => {
          const isCurrent = current?.id === combatant.id && !finished;
          const isDead = combatant.hp <= 0;
          return (
            <div
              key={combatant.id}
              className={cn(
                "rounded-xl border p-2.5 transition-colors",
                isCurrent
                  ? "border-amber-400/70 bg-amber-500/10"
                  : combatant.side === "enemy"
                    ? "border-rose-500/20 bg-rose-950/20"
                    : "border-slate-800 bg-slate-900/40",
                isDead && "opacity-45"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-100">
                  {combatant.side === "enemy" ? "⚔️ " : "🛡️ "}
                  {combatant.name}
                  <span className="ml-1 text-[10px] font-normal text-slate-500">Lv {combatant.level}</span>
                </p>
                <span className="font-mono text-[10px] text-slate-400">
                  {combatant.hp}/{combatant.maxHp}
                </span>
              </div>
              <ProgressBar
                className="mt-1"
                value={combatant.hp}
                max={combatant.maxHp}
                height="sm"
                tone={combatant.side === "enemy" ? "rose" : "emerald"}
              />
              {combatant.statuses.length > 0 && (
                <div className="mt-1 flex flex-wrap gap-1">
                  {combatant.statuses.map((status) => (
                    <span key={status} className="rounded bg-slate-800 px-1 py-0.5 text-[9px] text-slate-300">
                      {status.split(":")[0]}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div ref={logRef} className="max-h-40 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/70 p-2.5" aria-live="polite" aria-label="Combat log">
        {combat.log.map((line) => (
          <p
            key={line.id}
            className={cn(
              "border-l-2 py-0.5 pl-2 text-[11px] leading-relaxed",
              line.tone === "party"
                ? "border-emerald-500/40 text-emerald-100"
                : line.tone === "enemy"
                  ? "border-rose-500/40 text-rose-100"
                  : "border-slate-700 text-slate-400"
            )}
          >
            {line.text}
          </p>
        ))}
      </div>

      {message && (
        <p className="rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-xs text-slate-300" role="status">
          {message}
        </p>
      )}

      {finished ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/50 p-3">
          <div className="text-xs text-slate-400">
            {combat.status === "victory"
              ? `Loot recovered: ${combat.lootItemIds.length > 0 ? combat.lootItemIds.map((id) => getItem(id)?.name ?? id).join(", ") : "none"}.`
              : combat.status === "defeat"
                ? "You wake somewhere safer. The campaign continues."
                : "You escaped the fight."}
          </div>
          <Button variant="gold" size="sm" onClick={dismissScene}>
            Continue →
          </Button>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
          {!isPlayerTurn ? (
            <p className="text-xs text-slate-400">
              <span className="mr-2 inline-block h-3 w-3 animate-spin rounded-full border border-amber-400 border-t-transparent align-middle" />
              Waiting for {current?.name ?? "the next combatant"}…
            </p>
          ) : (
            <div className="space-y-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Enemy target</span>
                  <select
                    value={activeTargetId}
                    onChange={(event) => setTargetId(event.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-200 focus:border-amber-400 focus:outline-none"
                  >
                    {enemies.map((enemy) => (
                      <option key={enemy.id} value={enemy.id}>
                        {enemy.name} ({enemy.hp}/{enemy.maxHp})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Ally target (support)</span>
                  <select
                    value={activeAllyTargetId}
                    onChange={(event) => setAllyTargetId(event.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-200 focus:border-amber-400 focus:outline-none"
                  >
                    {allies.map((ally) => (
                      <option key={ally.id} value={ally.id}>
                        {ally.name} ({ally.hp}/{ally.maxHp})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <Button
                  variant="secondary"
                  size="sm"
                  data-testid="combat-attack"
                  onClick={() => act({ action: "attack", targetId: activeTargetId })}
                  disabled={!activeTargetId}
                >
                  ⚔️ Attack
                </Button>
                <Button variant="ghost" size="sm" onClick={() => act({ action: "defend" })}>
                  🛡️ Defend
                </Button>
                <Button variant="ghost" size="sm" onClick={() => act({ action: "dodge" })}>
                  💨 Dodge
                </Button>
                <Button variant="ghost" size="sm" onClick={() => act({ action: "interact" })}>
                  🪨 Use environment
                </Button>
                <Button variant="ghost" size="sm" onClick={() => act({ action: "support", targetId: activeAllyTargetId })}>
                  ✨ Support ally
                </Button>
                <Button variant="ghost" size="sm" onClick={() => act({ action: "retreat" })} disabled={!combat.canRetreat}>
                  🏃 Retreat
                </Button>
              </div>

              <div>
                <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">Abilities</p>
                <div className="flex flex-wrap gap-1.5">
                  {abilities.map((ability) => {
                    const cooldown = player?.cooldowns[ability.id] ?? 0;
                    return (
                      <Button
                        key={ability.id}
                        variant="ghost"
                        size="sm"
                        title={`${ability.description}${cooldown > 0 ? ` (recovering: ${cooldown})` : ""}`}
                        disabled={cooldown > 0 || (ability.kind === "attack" && !activeTargetId)}
                        onClick={() => act({ action: "ability", abilityId: ability.id, targetId: activeTargetId })}
                      >
                        {ability.name}
                        {cooldown > 0 ? ` (${cooldown})` : ""}
                      </Button>
                    );
                  })}
                  {abilities.length === 0 && <span className="text-[11px] text-slate-500">No combat abilities.</span>}
                </div>
              </div>

              <div className="flex flex-wrap items-end gap-2">
                <label className="min-w-[180px] flex-1">
                  <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">Use item</span>
                  <select
                    value={itemId}
                    onChange={(event) => setItemId(event.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-200 focus:border-amber-400 focus:outline-none"
                  >
                    <option value="">Choose a consumable…</option>
                    {consumables.map(({ entry, item }) => (
                      <option key={entry.itemId} value={entry.itemId}>
                        {item?.name} ×{entry.quantity}
                      </option>
                    ))}
                  </select>
                </label>
                <Button variant="secondary" size="sm" onClick={() => act({ action: "item", itemId })} disabled={!itemId}>
                  Use
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}