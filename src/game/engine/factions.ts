import type { Campaign, Faction, Quest } from "../domain/types";
import { getEnemy } from "../data/enemies";
import { createRng, hashString } from "../random";
import { addChronicle, addCodexEntry } from "./chronicle";
import { clamp, makeId } from "./core";

function createFactionContract(campaign: Campaign, faction: Faction, rng: ReturnType<typeof createRng>): Quest | undefined {
  if (!faction.discovered || !faction.leaderNpcId) return undefined;
  const wilds = campaign.world.locations.filter(
    (location) =>
      faction.territoryIds.includes(location.id) &&
      ["ruins", "dungeon", "cave", "forest-camp", "landmark"].includes(location.type)
  );
  if (wilds.length === 0) return undefined;
  const location = rng.pick(wilds);
  const enemy = rng.pick(["bandit", "wolf", "ghoul", "drowned-one", "shadow-hound"]);
  const enemyDef = getEnemy(enemy);
  const quest: Quest = {
    id: makeId("contract"),
    title: `${faction.name}: Road Contract`,
    description: `${faction.name} is paying for a problem to disappear near ${location.name}. The contract is deliberately vague about who created the problem.`,
    category: "faction",
    giverNpcId: faction.leaderNpcId,
    locationId: location.id,
    objectives: [
      {
        id: "contract-hunt",
        type: "defeat_enemy",
        description: `Defeat the ${enemyDef?.name ?? "threat"} near ${location.name}.`,
        targetId: enemy,
        targetLocationId: location.id,
        required: 1,
        progress: 0,
      },
    ],
    prerequisites: [{ type: "reputation", targetId: faction.id, value: -20, description: "Not be openly hostile to the faction" }],
    rewards: [
      { type: "gold", amount: 70 },
      { type: "xp", amount: 70 },
      { type: "reputation", targetId: faction.id, amount: 8 },
    ],
    failureConditions: [],
    branches: [],
    status: "available",
    isMain: false,
    hints: ["Accept the contract from the quest journal, then travel to the target location."],
    journal: [`${faction.name} has posted a road contract.`],
    tracked: false,
    createdAt: new Date().toISOString(),
    targetLocationId: location.id,
  };
  campaign.quests.push(quest);
  location.discovered = true;
  location.rumored = true;
  addCodexEntry(campaign, {
    category: "quests",
    title: quest.title,
    summary: quest.description,
    body: quest.hints.join("\n"),
    relatedIds: [quest.id, faction.id],
  });
  return quest;
}

/**
 * One deterministic turn of the political simulation. The AI may narrate these
 * events, but it cannot choose them: every outcome here is derived from the
 * campaign seed, day, and current faction state.
 */
export function simulateFactionTurn(campaign: Campaign): string[] {
  const rng = createRng(hashString(`faction-turn:${campaign.seed}:${campaign.world.day}`));
  const events: string[] = [];

  for (const faction of campaign.factions) {
    faction.power = clamp(faction.power + rng.int(-3, 4), 0, 100);
    faction.resources = clamp(faction.resources + rng.int(-4, 5), 0, 100);

    if (!faction.leaderNpcId || !campaign.npcs.some((npc) => npc.id === faction.leaderNpcId && npc.alive)) {
      const successor = campaign.npcs.find(
        (npc) => npc.alive && npc.factionId === faction.id && npc.role !== "faction-leader"
      );
      if (successor) {
        faction.leaderNpcId = successor.id;
        successor.role = "faction-leader";
        events.push(`${faction.name} names ${successor.name} as its new leader.`);
        addChronicle(campaign, {
          category: "faction",
          title: `${faction.name} changes hands`,
          description: `${successor.name} takes charge of ${faction.name} after the previous leader's absence.`,
          importance: 4,
          relatedEntityIds: [faction.id, successor.id],
        });
      }
    }

    // Territorial pressure: a strong faction occasionally takes a road or
    // village from a rival. The player sees it in the journal and on the map.
    if (rng.chance(0.18) && faction.rivals.length > 0) {
      const rivalId = rng.pick(faction.rivals);
      const rival = campaign.factions.find((item) => item.id === rivalId);
      if (rival && faction.power > rival.power + 8) {
        const contested = campaign.world.locations.filter(
          (location) =>
            location.controllingFactionId === rival.id &&
            location.type !== "capital" &&
            (faction.territoryIds.some((id) => {
              const held = campaign.world.locations.find((item) => item.id === id);
              return held && Math.hypot(
                held.coordinates.x - location.coordinates.x,
                held.coordinates.y - location.coordinates.y
              ) < 28;
            }) ||
              rng.chance(0.2))
        );
        const target = contested.length > 0 ? rng.pick(contested) : undefined;
        if (target) {
          target.controllingFactionId = faction.id;
          if (!faction.territoryIds.includes(target.id)) faction.territoryIds.push(target.id);
          rival.territoryIds = rival.territoryIds.filter((id) => id !== target.id);
          faction.history.push(`Took control of ${target.name} on day ${campaign.world.day}.`);
          rival.history.push(`Lost control of ${target.name} on day ${campaign.world.day}.`);
          events.push(`${faction.name} takes control of ${target.name} from ${rival.name}.`);
          addChronicle(campaign, {
            category: "faction",
            title: `${target.name} changes hands`,
            description: `${faction.name} moves into ${target.name}, displacing ${rival.name}'s administrators.`,
            importance: 3,
            locationId: target.id,
            relatedEntityIds: [faction.id, rival.id, target.id],
          });
          campaign.world.rumors.push({
            id: makeId("rumor"),
            text: `${target.name} is flying new colours. ${faction.name} moved in overnight.`,
            locationId: target.id,
            createdAtDay: campaign.world.day,
            consumed: false,
          });
        }
      }
    }

    const conflict = faction.conflicts[0];
    if (conflict) {
      conflict.intensity = clamp(conflict.intensity + rng.int(-1, 2), 0, 10);
      const rival = campaign.factions.find((item) => item.id === conflict.factionId);
      if (rival) {
        if (conflict.intensity >= 8) {
          const wasAtWar = faction.stance[rival.id] === "war";
          faction.stance[rival.id] = "war";
          rival.stance[faction.id] = "war";
          if (!wasAtWar) events.push(`${faction.name} and ${rival.name} are now openly at war.`);
          if (!wasAtWar) addChronicle(campaign, {
            category: "faction",
            title: "War declared",
            description: `${faction.name} and ${rival.name} have escalated their dispute into open conflict.`,
            importance: 4,
            relatedEntityIds: [faction.id, rival.id],
          });
        } else if (conflict.intensity <= 2 && faction.stance[rival.id] === "war") {
          faction.stance[rival.id] = "rivalry";
          rival.stance[faction.id] = "rivalry";
          events.push(`${faction.name} and ${rival.name} step back from open war.`);
        }
      }
    }

    if (faction.discovered && rng.chance(0.22)) {
      const existing = campaign.quests.some(
        (quest) =>
          quest.category === "faction" &&
          (quest.status === "available" || quest.status === "active") &&
          quest.title.startsWith(faction.name)
      );
      if (!existing) {
        const contract = createFactionContract(campaign, faction, rng);
        if (contract) {
          events.push(`${faction.name} has posted a new contract: ${contract.title}.`);
          addChronicle(campaign, {
            category: "faction",
            title: "A contract is posted",
            description: contract.description,
            importance: 2,
            relatedEntityIds: [faction.id, contract.id],
          });
        }
      }
    }
  }

  const activeWar = campaign.factions.some((faction) =>
    Object.values(faction.stance).includes("war")
  );
  campaign.world.worldFlags.warInTheRealm = activeWar;
  if (campaign.world.rumors.length > 18) {
    campaign.world.rumors = campaign.world.rumors.slice(-18);
  }
  return events;
}

export function factionAtLocation(campaign: Campaign, locationId: string): Faction | undefined {
  const location = campaign.world.locations.find((item) => item.id === locationId);
  return campaign.factions.find((faction) => faction.id === location?.controllingFactionId);
}

export function describeFactionStance(stance: string): string {
  switch (stance) {
    case "alliance": return "Alliance";
    case "war": return "War";
    case "hostility": return "Hostility";
    case "rivalry": return "Rivalry";
    case "trade": return "Trade partnership";
    case "dependency": return "Dependency";
    default: return "Neutrality";
  }
}