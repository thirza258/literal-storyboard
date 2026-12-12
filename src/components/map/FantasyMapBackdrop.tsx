import { useMemo } from "react";
import type { Campaign } from "../../game/domain/types";
import { createRng, hashString, type Rng } from "../../game/random";
import { THEMES } from "../../game/data/themes";

const PALETTES: Record<
  string,
  { sea: string; seaDeep: string; land: string; landDark: string; forest: string; mountain: string; mountainSnow: string; river: string; ink: string }
> = {
  "high-fantasy": {
    sea: "#2b4a5a", seaDeep: "#172e3a", land: "#b8a77c", landDark: "#93825e",
    forest: "#46654a", mountain: "#7a7468", mountainSnow: "#d8d3c5", river: "#5d91a3", ink: "#3b3428",
  },
  "dark-fantasy": {
    sea: "#192127", seaDeep: "#0d1216", land: "#696258", landDark: "#4a453e",
    forest: "#303b32", mountain: "#55514b", mountainSnow: "#a8a49a", river: "#3e5a62", ink: "#1c1916",
  },
  "medieval-kingdom": {
    sea: "#3d5a67", seaDeep: "#263c46", land: "#c0ad82", landDark: "#9b8863",
    forest: "#5c6d4b", mountain: "#847c6e", mountainSnow: "#ded8c9", river: "#6b99a8", ink: "#443a2c",
  },
  mythological: {
    sea: "#2f6570", seaDeep: "#1e444d", land: "#cbb98e", landDark: "#a38f65",
    forest: "#5e7954", mountain: "#8b8273", mountainSnow: "#e4ddcb", river: "#6aa5b4", ink: "#4a3d2c",
  },
  "magical-academy": {
    sea: "#2d3355", seaDeep: "#1b203b", land: "#a8a0b8", landDark: "#7d7590",
    forest: "#4c5a72", mountain: "#6f6684", mountainSnow: "#d7d1e4", river: "#748bc0", ink: "#2c283d",
  },
  "post-apocalyptic": {
    sea: "#343c36", seaDeep: "#222925", land: "#9b8764", landDark: "#756345",
    forest: "#4e5c36", mountain: "#6f6555", mountainSnow: "#c5bda7", river: "#6d877e", ink: "#302a1f",
  },
  steampunk: {
    sea: "#3b4f50", seaDeep: "#273738", land: "#b09d7a", landDark: "#8b7857",
    forest: "#55634a", mountain: "#7a7061", mountainSnow: "#d8cdb8", river: "#6a8f91", ink: "#3a3023",
  },
  mystery: {
    sea: "#25333d", seaDeep: "#17222a", land: "#8c8e7e", landDark: "#6a6c5f",
    forest: "#3f4e44", mountain: "#64675f", mountainSnow: "#c0c2b8", river: "#58727a", ink: "#2b2e2a",
  },
  custom: {
    sea: "#2f4c58", seaDeep: "#1d333c", land: "#b8aa87", landDark: "#92866a",
    forest: "#4c6650", mountain: "#7b7669", mountainSnow: "#dad5c7", river: "#5f92a0", ink: "#3d3528",
  },
};

function polygonPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  return `M ${points.map((point) => `${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join(" L ")} Z`;
}

function blob(cx: number, cy: number, rx: number, ry: number, points: number, rng: Rng, wobble = 0.28) {
  const output: { x: number; y: number }[] = [];
  for (let index = 0; index < points; index++) {
    const angle = (index / points) * Math.PI * 2;
    const radius = 1 + (rng.next() * 2 - 1) * wobble;
    output.push({
      x: cx + Math.cos(angle) * rx * radius,
      y: cy + Math.sin(angle) * ry * radius,
    });
  }
  return output;
}

function coast(rng: Rng) {
  const points: { x: number; y: number }[] = [];
  const inset = 1.5;
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const x = inset + (i / steps) * (100 - inset * 2);
    points.push({ x, y: inset + rng.next() * 4 });
  }
  for (let i = 1; i <= steps; i++) {
    const y = inset + (i / steps) * (100 - inset * 2);
    points.push({ x: 100 - inset - rng.next() * 4, y });
  }
  for (let i = 1; i <= steps; i++) {
    const x = 100 - inset - (i / steps) * (100 - inset * 2);
    points.push({ x, y: 100 - inset - rng.next() * 4 });
  }
  for (let i = 1; i < steps; i++) {
    const y = 100 - inset - (i / steps) * (100 - inset * 2);
    points.push({ x: inset + rng.next() * 4, y });
  }
  return points;
}

interface MountainShape { x: number; y: number; size: number }
interface ForestShape { x: number; y: number; radius: number }
interface DuneShape { x: number; y: number }
interface LakeShape { x: number; y: number; rx: number; ry: number }
interface SwampShape { x: number; y: number }

function terrainFor(campaign: Campaign, rng: Rng) {
  const mountains: MountainShape[] = [];
  const forests: ForestShape[] = [];
  const dunes: DuneShape[] = [];
  const lakes: LakeShape[] = [];
  const swamps: SwampShape[] = [];

  const terrainLocations = campaign.world.locations
    .filter((location) => {
      const biome = location.biome;
      return (
        biome.includes("mountain") ||
        biome.includes("peak") ||
        biome.includes("forest") ||
        biome.includes("wood") ||
        biome.includes("desert") ||
        biome.includes("wasteland") ||
        biome.includes("lake") ||
        biome.includes("swamp")
      );
    })
    .slice(0, 16);

  for (const location of terrainLocations) {
    const x = location.coordinates.x;
    const y = location.coordinates.y;
    const biome = location.biome;
    if (biome.includes("mountain") || biome.includes("peak") || biome.includes("highland")) {
      for (let index = 0; index < 4; index++) {
        mountains.push({
          x: x + (rng.next() * 12 - 6),
          y: y + (rng.next() * 8 - 4),
          size: 1.8 + rng.next() * 2.4,
        });
      }
    }
    if (biome.includes("forest") || biome.includes("wood")) {
      for (let index = 0; index < 8; index++) {
        forests.push({
          x: x + (rng.next() * 12 - 6),
          y: y + (rng.next() * 9 - 4.5),
          radius: 0.5 + rng.next() * 0.55,
        });
      }
    }
    if (biome.includes("desert") || biome.includes("wasteland")) {
      for (let index = 0; index < 4; index++) {
        dunes.push({
          x: x + (rng.next() * 9 - 4.5),
          y: y + (rng.next() * 7 - 3.5),
        });
      }
    }
    if (biome.includes("lake") || biome.includes("river")) {
      lakes.push({
        x: x + 2,
        y: y + 1,
        rx: 1.5 + rng.next() * 1.5,
        ry: 0.8 + rng.next() * 0.8,
      });
    }
    if (biome.includes("swamp")) {
      for (let index = 0; index < 3; index++) {
        swamps.push({
          x: x + (rng.next() * 7 - 3.5),
          y: y + (rng.next() * 5 - 2.5),
        });
      }
    }
  }
  return { mountains, forests, dunes, lakes, swamps };
}

interface RiverShape { x1: number; y1: number; cx: number; cy: number; x2: number; y2: number }

/**
 * A deterministic, campaign-seeded fantasy map backdrop. It is purely
 * decorative: all interaction lives in the DOM markers above it.
 */
export default function FantasyMapBackdrop({ campaign }: { campaign: Campaign }) {
  const art = useMemo(() => {
    const palette = PALETTES[campaign.theme] ?? PALETTES.custom;
    const rng = createRng(hashString(`map:${campaign.seed}:${campaign.world.name}`));
    const land = coast(rng);
    const islands = [
      blob(9, 18, 4, 3, 7, rng, 0.35),
      blob(92, 78, 4.5, 3, 8, rng, 0.35),
      blob(18, 88, 3.5, 2.5, 7, rng, 0.35),
    ];

    const regionShapes = campaign.world.regions.map((region, index) => {
      const locations = campaign.world.locations.filter((location) => location.regionId === region.id);
      const centre = locations.reduce(
        (accumulator, location) => ({
          x: accumulator.x + location.coordinates.x / Math.max(1, locations.length),
          y: accumulator.y + location.coordinates.y / Math.max(1, locations.length),
        }),
        { x: 0, y: 0 }
      );
      const spans = locations.map((location) => ({
        x: Math.abs(location.coordinates.x - centre.x),
        y: Math.abs(location.coordinates.y - centre.y),
      }));
      const rx = Math.max(9, ...spans.map((span) => span.x)) + 4;
      const ry = Math.max(8, ...spans.map((span) => span.y)) + 4;
      const faction = campaign.factions.find((item) => item.id === region.factionId);
      const colour = THEMES[campaign.theme].palette[(index + 1) % THEMES[campaign.theme].palette.length];
      return {
        id: region.id,
        path: polygonPath(blob(centre.x, centre.y, rx, ry, 12, rng, 0.22)),
        colour,
        name: faction?.name ?? region.name,
        centre,
        discovered: region.discovered,
      };
    });

    const rivers: RiverShape[] = [];
    for (let index = 0; index < 3; index++) {
      const start = campaign.world.locations[rng.int(0, Math.max(0, campaign.world.locations.length - 1))];
      const endX = rng.chance(0.5) ? 3 : 97;
      const endY = start.coordinates.y + (rng.next() * 40 - 20);
      const midX = (start.coordinates.x + endX) / 2;
      rivers.push({
        x1: start.coordinates.x,
        y1: start.coordinates.y,
        cx: midX,
        cy: start.coordinates.y + 4,
        x2: endX,
        y2: endY,
      });
    }

    const terrain = terrainFor(campaign, rng);
    return { palette, land, islands, regionShapes, rivers, terrain };
  }, [campaign]);

  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="ls-sea" cx="48%" cy="40%" r="75%">
          <stop offset="0%" stopColor={art.palette.sea} />
          <stop offset="100%" stopColor={art.palette.seaDeep} />
        </radialGradient>
        <linearGradient id="ls-land" x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor={art.palette.land} />
          <stop offset="55%" stopColor={art.palette.land} />
          <stop offset="100%" stopColor={art.palette.landDark} />
        </linearGradient>
        <pattern id="ls-grain" width="3" height="3" patternUnits="userSpaceOnUse">
          <circle cx="0.6" cy="1.1" r="0.09" fill={art.palette.ink} opacity="0.35" />
          <circle cx="2.1" cy="0.4" r="0.06" fill={art.palette.ink} opacity="0.25" />
          <circle cx="1.4" cy="2.4" r="0.07" fill={art.palette.ink} opacity="0.3" />
        </pattern>
        <radialGradient id="ls-vignette" cx="50%" cy="45%" r="70%">
          <stop offset="55%" stopColor="#000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.42" />
        </radialGradient>
      </defs>

      <rect width="100" height="100" fill="url(#ls-sea)" />
      <path d={polygonPath(art.land)} fill="url(#ls-land)" stroke={art.palette.ink} strokeOpacity="0.5" strokeWidth="0.35" />
      {art.islands.map((island, index) => (
        <path
          key={`island-${index}`}
          d={polygonPath(island)}
          fill={art.palette.land}
          fillOpacity="0.85"
          stroke={art.palette.ink}
          strokeOpacity="0.4"
          strokeWidth="0.2"
        />
      ))}
      <rect width="100" height="100" fill="url(#ls-grain)" opacity="0.55" />

      {art.regionShapes.map((region) => (
        <g key={region.id}>
          <path
            d={region.path}
            fill={region.colour}
            fillOpacity={region.discovered ? 0.09 : 0.045}
            stroke={region.colour}
            strokeOpacity={region.discovered ? 0.28 : 0.12}
            strokeWidth="0.22"
            strokeDasharray="0.8 1.2"
          />
        </g>
      ))}

      {art.rivers.map((river, index) => (
        <path
          key={`river-${index}`}
          d={`M ${river.x1} ${river.y1} C ${river.cx} ${river.y1 + 4}, ${river.cx} ${river.y2 - 3}, ${river.x2} ${river.y2}`}
          stroke={art.palette.river}
          strokeWidth="0.55"
          fill="none"
          opacity="0.6"
          strokeLinecap="round"
        />
      ))}
      {art.terrain.lakes.map((lake, index) => (
        <ellipse
          key={`lake-${index}`}
          cx={lake.x}
          cy={lake.y}
          rx={lake.rx}
          ry={lake.ry}
          fill={art.palette.river}
          opacity="0.55"
        />
      ))}
      {art.terrain.swamps.map((swamp, index) => (
        <path
          key={`swamp-${index}`}
          d={`M ${swamp.x - 1.4} ${swamp.y} q 0.7 -0.7 1.4 0 q 0.7 -0.7 1.4 0`}
          stroke={art.palette.river}
          strokeWidth="0.22"
          fill="none"
          opacity="0.6"
        />
      ))}
      {art.terrain.forests.map((forest, index) => (
        <circle
          key={`forest-${index}`}
          cx={forest.x}
          cy={forest.y}
          r={forest.radius}
          fill={art.palette.forest}
          opacity="0.72"
        />
      ))}
      {art.terrain.mountains.map((mountain, index) => (
        <g key={`mountain-${index}`}>
          <path
            d={`M ${mountain.x - mountain.size} ${mountain.y + mountain.size * 0.7} L ${mountain.x} ${mountain.y - mountain.size} L ${mountain.x + mountain.size} ${mountain.y + mountain.size * 0.7} Z`}
            fill={art.palette.mountain}
            opacity="0.75"
          />
          <path
            d={`M ${mountain.x - mountain.size * 0.35} ${mountain.y - mountain.size * 0.15} L ${mountain.x} ${mountain.y - mountain.size} L ${mountain.x + mountain.size * 0.35} ${mountain.y - mountain.size * 0.15}`}
            stroke={art.palette.mountainSnow}
            strokeWidth="0.25"
            fill="none"
            opacity="0.7"
          />
        </g>
      ))}
      {art.terrain.dunes.map((dune, index) => (
        <path
          key={`dune-${index}`}
          d={`M ${dune.x - 2} ${dune.y} q 1 -1 2 0 q 1 -1 2 0`}
          stroke={art.palette.landDark}
          strokeWidth="0.28"
          fill="none"
          opacity="0.6"
        />
      ))}

      {Array.from({ length: 9 }, (_, index) => (
        <g key={`grid-${index}`} opacity="0.08" stroke={art.palette.ink} strokeWidth="0.12" strokeDasharray="0.5 1.5">
          <line x1={(index + 1) * 10} y1="0" x2={(index + 1) * 10} y2="100" />
          <line x1="0" y1={(index + 1) * 10} x2="100" y2={(index + 1) * 10} />
        </g>
      ))}

      <rect width="100" height="100" fill="url(#ls-vignette)" />
      <rect x="1" y="1" width="98" height="98" fill="none" stroke={art.palette.ink} strokeOpacity="0.18" strokeWidth="0.18" />
    </svg>
  );
}