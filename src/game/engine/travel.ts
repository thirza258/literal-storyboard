import type { Campaign, TravelResult } from "../domain/types";
import { DIFFICULTY_CONFIG } from "../data/characterOptions";
import { THEMES } from "../data/themes";
import { createRng, hashString } from "../random";
import { addChronicle } from "./chronicle";
import { updateNpcSchedules } from "./companions";
import { clamp, makeId } from "./core";
import { visitLocation } from "./discovery";
import { hasItem, removeItem } from "./inventory";
import { checkQuestFailures } from "./quests";
import { simulateFactionTurn } from "./factions";
import { buildTravelEncounter } from "./encounters";

export interface TimeAdvanceResult {
  dayChanged: boolean;
  factionEvents: string[];
}

function updateWeather(campaign: Campaign): void {
  const bucket = Math.floor(campaign.world.hour / 6);
  const rng = createRng(hashString(`weather:${campaign.seed}:${campaign.world.day}:${bucket}`));
  if (rng.chance(0.65)) {
    const options = THEMES[campaign.theme].weather;
    campaign.world.weather = options[rng.int(0, options.length - 1)];
  }
}

/**
 * Advances in-world time and runs the deterministic world simulation. The
 * resting/crafting/travel actions all go through here, so faction turns and
 * quest failures cannot be skipped by taking a different UI path.
 */
export function advanceTime(campaign: Campaign, hours: number): TimeAdvanceResult {
  let days = 0;
  campaign.world.hour += hours;
  while (campaign.world.hour >= 24) {
    campaign.world.hour -= 24;
    campaign.world.day += 1;
    days += 1;
  }
  updateWeather(campaign);
  updateNpcSchedules(campaign);

  const factionEvents: string[] = [];
  for (let day = 0; day < days; day++) {
    factionEvents.push(...simulateFactionTurn(campaign));
    // Shops restock a little each morning.
    for (const shop of campaign.world.shops) {
      for (const entry of shop.stock) {
        if (entry.quantity <= 0) entry.quantity = 1;
      }
    }
  }
  checkQuestFailures(campaign);
  return { dayChanged: days > 0, factionEvents };
}

function distanceBetween(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export interface TravelOptions {
  fast?: boolean;
}

export function findTravelPath(campaign: Campaign, destinationId: string): string[] | null {
  const start = campaign.world.currentLocationId;
  if (start === destinationId) return [start];
  const byId = new Map(campaign.world.locations.map((location) => [location.id, location]));
  const previous = new Map<string, string>();
  const visited = new Set<string>([start]);
  const queue: string[] = [start];
  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) break;
    const node = byId.get(current);
    if (!node) continue;
    for (const neighbour of node.connectedLocationIds) {
      if (visited.has(neighbour)) continue;
      visited.add(neighbour);
      previous.set(neighbour, current);
      if (neighbour === destinationId) {
        const path: string[] = [destinationId];
        let cursor = destinationId;
        while (previous.has(cursor)) {
          cursor = previous.get(cursor)!;
          path.unshift(cursor);
        }
        return path;
      }
      queue.push(neighbour);
    }
  }
  return null;
}

export function travelTo(campaign: Campaign, destinationId: string, options: TravelOptions = {}): TravelResult {
  const origin = campaign.world.locations.find((location) => location.id === campaign.world.currentLocationId);
  const destination = campaign.world.locations.find((location) => location.id === destinationId);
  const fail = (message: string): TravelResult => ({
    from: origin?.id ?? "",
    to: destinationId,
    hours: 0,
    arrived: false,
    events: [message],
    danger: destination?.dangerLevel ?? 0,
    suppliesUsed: 0,
  });

  if (!origin || !destination) return fail("That road does not exist.");
  if (campaign.combat?.status === "active") return fail("You cannot travel in the middle of a battle.");
  if (origin.id === destination.id) return fail("You are already there.");
  if (!destination.discovered) return fail("You have not discovered that place yet.");
  if (!destination.accessible) return fail("That route is currently closed.");
  const path = findTravelPath(campaign, destination.id);
  if (!path || path.length < 2) return fail("There is no road from here.");
  if (options.fast && !destination.visited) return fail("Fast travel is only available to places you have already visited.");

  const waypoints = path.slice(1);
  let totalHours = 0;
  for (let index = 0; index < waypoints.length; index++) {
    const previous = campaign.world.locations.find((location) => location.id === path[index]);
    const next = campaign.world.locations.find((location) => location.id === waypoints[index]);
    if (!previous || !next) continue;
    totalHours += Math.max(
      1,
      Math.ceil(distanceBetween(previous.coordinates, next.coordinates) / 26) +
        (next.biome.includes("mountain") ? 1 : 0)
    );
  }
  const hours = Math.max(1, options.fast ? 1 : totalHours);
  let suppliesUsed = 0;
  const events: string[] = [];
  if (!options.fast) {
    if (hasItem(campaign.inventory, "travel-rations")) {
      removeItem(campaign, "travel-rations", 1);
      suppliesUsed = 1;
    } else if (hours >= 3) {
      campaign.player.hp = Math.max(1, campaign.player.hp - 3);
      events.push("You travel hungry. The road takes its price.");
    }
  }

  if (options.fast) {
    campaign.world.currentLocationId = destination.id;
    visitLocation(campaign, destination.id);
  } else {
    for (const waypointId of waypoints) {
      campaign.world.currentLocationId = waypointId;
      const waypoint = campaign.world.locations.find((location) => location.id === waypointId);
      if (waypoint) {
        const wasDiscovered = waypoint.discovered;
        visitLocation(campaign, waypointId);
        if (!wasDiscovered) events.push(`The road reveals ${waypoint.name}.`);
      }
    }
  }

  const time = advanceTime(campaign, hours);
  events.push(...time.factionEvents);

  // Move active companions with the party.
  for (const npc of campaign.npcs) {
    if (npc.companion?.recruited && npc.companion.active) npc.locationId = destination.id;
  }
  updateNpcSchedules(campaign);

  const pathNames = path
    .map((id) => campaign.world.locations.find((location) => location.id === id)?.name)
    .filter((name): name is string => Boolean(name));
  addChronicle(campaign, {
    category: "world",
    title: `Travelled to ${destination.name}`,
    description: `${campaign.player.name} ${options.fast ? "took the known road" : "travelled"} from ${origin.name} to ${destination.name} in ${hours} hour${hours === 1 ? "" : "s"}${pathNames.length > 2 ? ` through ${pathNames.slice(1, -1).join(", ")}` : ""}.`,
    importance: 2,
    locationId: destination.id,
    relatedEntityIds: path,
  });

  const dangerFactor = destination.dangerLevel * 0.02;
  const chance = options.fast
    ? 0
    : clamp(DIFFICULTY_CONFIG[campaign.difficulty].encounterChance + dangerFactor, 0, 0.72);
  const encounterRng = createRng(hashString(`travel-encounter:${campaign.seed}:${campaign.rngCounter}:${destination.id}`));
  let encounter: TravelResult["encounter"];
  if (encounterRng.chance(chance)) {
    encounter = buildTravelEncounter(campaign, destination.id);
    if (encounter) {
      events.push(`An encounter interrupts the road near ${destination.name}.`);
    }
  }

  return {
    from: origin.id,
    to: destination.id,
    hours,
    arrived: true,
    encounter,
    events,
    danger: destination.dangerLevel,
    suppliesUsed,
  };
}

export interface RestResult {
  hours: number;
  healed: number;
  events: string[];
}

export function restAtCurrentLocation(campaign: Campaign, hours = 8): RestResult {
  const location = campaign.world.locations.find((item) => item.id === campaign.world.currentLocationId);
  const safe = location && ["tavern", "temple", "village", "town", "capital", "hidden-settlement", "academy"].includes(location.type);
  const before = campaign.player.hp;
  const healAmount = safe ? Math.round(campaign.player.maxHp * 0.45) : Math.round(campaign.player.maxHp * 0.25);
  campaign.player.hp = clamp(campaign.player.hp + healAmount, 0, campaign.player.maxHp);
  if (safe) {
    campaign.player.conditions = campaign.player.conditions.filter((condition) => condition !== "Wounded");
  }
  const time = advanceTime(campaign, hours);
  addChronicle(campaign, {
    category: "world",
    title: `Rested at ${location?.name ?? "the road"}`,
    description: `${campaign.player.name} rested for ${hours} hours and recovered ${campaign.player.hp - before} HP.`,
    importance: 1,
    locationId: location?.id,
  });
  return {
    hours,
    healed: campaign.player.hp - before,
    events: time.factionEvents,
  };
}

export function makeRandomEncounterSeed(campaign: Campaign): string {
  return `${campaign.seed}:${makeId("enc")}`;
}