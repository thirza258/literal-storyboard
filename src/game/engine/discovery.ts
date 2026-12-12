import type { Campaign, WorldLocation } from "../domain/types";
import { addChronicle, addCodexEntry } from "./chronicle";
import { recordObjectiveProgress } from "./quests";

export function discoverRegion(campaign: Campaign, regionId: string): void {
  const region = campaign.world.regions.find((item) => item.id === regionId);
  if (!region) return;
  const first = !region.discovered;
  region.discovered = true;
  addCodexEntry(campaign, {
    category: "regions",
    title: region.name,
    summary: `${region.name} — ${region.biome.replace(/-/g, " ")}`,
    body: region.description,
    relatedIds: [region.id, region.factionId].filter((id): id is string => Boolean(id)),
  });
  if (first) {
    addChronicle(campaign, {
      category: "discovery",
      title: `Region revealed: ${region.name}`,
      description: region.description,
      importance: 2,
      relatedEntityIds: [region.id],
    });
  }
}

export function discoverFaction(campaign: Campaign, factionId: string): void {
  const faction = campaign.factions.find((item) => item.id === factionId);
  if (!faction) return;
  const first = !faction.discovered;
  faction.discovered = true;
  addCodexEntry(campaign, {
    category: "factions",
    title: faction.name,
    summary: `${faction.ideology}`,
    body: [
      faction.ideology,
      `Goals: ${faction.goals.join("; ")}.`,
      ...faction.history.map((entry) => entry),
      `Known allies: ${faction.allies.map((id) => campaign.factions.find((item) => item.id === id)?.name ?? id).join(", ") || "none"}.`,
      `Known rivals: ${faction.rivals.map((id) => campaign.factions.find((item) => item.id === id)?.name ?? id).join(", ") || "none"}.`,
    ].join("\n\n"),
    relatedIds: [faction.id, faction.leaderNpcId].filter((id): id is string => Boolean(id)),
  });
  if (first) {
    addChronicle(campaign, {
      category: "faction",
      title: `Faction revealed: ${faction.name}`,
      description: faction.ideology,
      importance: 2,
      relatedEntityIds: [faction.id],
    });
  }
}

export function discoverLocation(
  campaign: Campaign,
  locationId: string,
  options: { visited?: boolean; source?: string; quiet?: boolean } = {}
): WorldLocation | undefined {
  const location = campaign.world.locations.find((item) => item.id === locationId);
  if (!location) return undefined;
  const first = !location.discovered;
  location.discovered = true;
  location.rumored = false;
  if (options.visited) location.visited = true;

  addCodexEntry(campaign, {
    category: "locations",
    title: location.name,
    summary: `${label(location.type)} in ${campaign.world.regions.find((region) => region.id === location.regionId)?.name ?? "the realm"}.`,
    body: location.description,
    relatedIds: [location.id, location.regionId, location.controllingFactionId].filter(
      (id): id is string => Boolean(id)
    ),
  });
  discoverRegion(campaign, location.regionId);
  if (location.controllingFactionId) discoverFaction(campaign, location.controllingFactionId);

  if (first) {
    addChronicle(campaign, {
      category: "discovery",
      title: `Discovered ${location.name}`,
      description: location.description,
      importance: 2,
      locationId: location.id,
      relatedEntityIds: [location.id],
    });
    recordObjectiveProgress(campaign, "discover_location", location.id, 1);
    if (!options.quiet) {
      // Nearby places become rumoured, not fully discovered, so fog still matters.
      for (const id of location.connectedLocationIds) {
        const neighbour = campaign.world.locations.find((item) => item.id === id);
        if (neighbour && !neighbour.discovered) {
          neighbour.rumored = true;
          if (!campaign.world.rumors.some((rumor) => rumor.locationId === neighbour.id)) {
            campaign.world.rumors.push({
              id: `rumor_discovered_${neighbour.id}`,
              text: `Travellers speak of ${neighbour.name}, a short road from ${location.name}.`,
              locationId: neighbour.id,
              createdAtDay: campaign.world.day,
              consumed: false,
            });
          }
        }
      }
    }
  }
  void options.source;
  return location;
}

export function visitLocation(campaign: Campaign, locationId: string): WorldLocation | undefined {
  const location = discoverLocation(campaign, locationId, { visited: true, quiet: true });
  if (!location) return undefined;
  location.visited = true;
  recordObjectiveProgress(campaign, "reach_location", location.id, 1);
  return location;
}

export function revealRegionCodex(campaign: Campaign, regionId: string): void {
  const region = campaign.world.regions.find((item) => item.id === regionId);
  if (region?.discovered) {
    addCodexEntry(campaign, {
      category: "regions",
      title: region.name,
      summary: region.name,
      body: region.description,
      relatedIds: [region.id],
    });
  }
}

function label(type: string): string {
  return type.replace(/-/g, " ");
}