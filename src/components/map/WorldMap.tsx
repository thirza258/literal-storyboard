import { useMemo, useRef, useState } from "react";
import type { Campaign, WorldLocation } from "../../game/domain/types";
import FantasyMapBackdrop from "./FantasyMapBackdrop";
import { cn } from "../../lib/format";

interface WorldMapProps {
  campaign: Campaign;
  selectedId?: string;
  onSelect: (locationId: string) => void;
}

const FACTION_COLOURS = ["#f59e0b", "#38bdf8", "#a78bfa", "#34d399", "#fb7185", "#facc15"];

function dangerColour(danger: number): string {
  if (danger <= 2) return "bg-emerald-400";
  if (danger <= 4) return "bg-amber-400";
  if (danger <= 6) return "bg-orange-500";
  return "bg-rose-500";
}

export default function WorldMap({ campaign, selectedId, onSelect }: WorldMapProps) {
  const [scale, setScale] = useState(1);
  const [dragging, setDragging] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [regionFilter, setRegionFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [showFactions, setShowFactions] = useState(false);
  const drag = useRef<{ x: number; y: number; panX: number; panY: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const currentId = campaign.world.currentLocationId;
  const trackedQuest = campaign.quests.find((quest) => quest.tracked && quest.status === "active");
  const questTargetId = trackedQuest
    ? trackedQuest.objectives.find((objective) => objective.progress < objective.required && objective.targetLocationId)?.targetLocationId
    : undefined;

  const visibleLocations = useMemo(() => {
    return campaign.world.locations.filter((location) => {
      if (!location.discovered && !location.rumored) return false;
      if (regionFilter !== "all" && location.regionId !== regionFilter) return false;
      return true;
    }).map((location) => ({
      location,
      matches:
        !search.trim() ||
        location.name.toLowerCase().includes(search.trim().toLowerCase()) ||
        location.type.includes(search.trim().toLowerCase()),
    }));
  }, [campaign.world.locations, regionFilter, search]);

  const visibleIds = useMemo(
    () => new Set(visibleLocations.map((entry) => entry.location.id)),
    [visibleLocations]
  );

  const routes = useMemo(() => {
    const seen = new Set<string>();
    const lines: { a: WorldLocation; b: WorldLocation; current: boolean }[] = [];
    for (const location of campaign.world.locations) {
      if (!visibleIds.has(location.id) || !location.discovered) continue;
      for (const connectionId of location.connectedLocationIds) {
        const key = [location.id, connectionId].sort().join("|");
        if (seen.has(key)) continue;
        const other = campaign.world.locations.find((item) => item.id === connectionId);
        if (!other?.discovered || !visibleIds.has(other.id)) continue;
        seen.add(key);
        lines.push({
          a: location,
          b: other,
          current: location.id === currentId || other.id === currentId,
        });
      }
    }
    return lines;
  }, [campaign.world.locations, currentId, visibleIds]);

  const regionOverlays = useMemo(
    () =>
      campaign.world.regions.map((region, index) => {
        const locations = campaign.world.locations.filter((location) => location.regionId === region.id);
        if (locations.length === 0) return null;
        const center = locations.reduce(
          (accumulator, location) => ({
            x: accumulator.x + location.coordinates.x / locations.length,
            y: accumulator.y + location.coordinates.y / locations.length,
          }),
          { x: 0, y: 0 }
        );
        const radius = Math.max(
          8,
          ...locations.map((location) =>
            Math.hypot(location.coordinates.x - center.x, location.coordinates.y - center.y)
          )
        ) + 4;
        const factionIndex = campaign.factions.findIndex((faction) => faction.id === region.factionId);
        return {
          id: region.id,
          name: region.name,
          center,
          radius,
          colour: FACTION_COLOURS[(factionIndex >= 0 ? factionIndex : index) % FACTION_COLOURS.length],
        };
      }),
    [campaign.world.regions, campaign.world.locations, campaign.factions]
  );

  const clampPan = (nextScale: number, nextPan: { x: number; y: number }) => ({
    x: Math.max(-260 * nextScale, Math.min(260 * nextScale, nextPan.x)),
    y: Math.max(-200 * nextScale, Math.min(200 * nextScale, nextPan.y)),
  });

  const zoom = (delta: number) => {
    setScale((current) => {
      const next = Math.max(0.8, Math.min(2.8, Number((current + delta).toFixed(2))));
      setPan((currentPan) => clampPan(next, currentPan));
      return next;
    });
  };

  const reset = () => {
    setScale(1);
    setPan({ x: 0, y: 0 });
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      panX: pan.x,
      panY: pan.y,
      moved: false,
    };
    dragged.current = false;
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    if (Math.abs(dx) + Math.abs(dy) > 5) {
      if (!drag.current.moved) {
        // Capture only once a real drag begins. Capturing on pointerdown would
        // retarget the click away from the location marker button.
        event.currentTarget.setPointerCapture(event.pointerId);
        setDragging(true);
      }
      drag.current.moved = true;
      dragged.current = true;
    }
    if (drag.current.moved) {
      setPan(clampPan(scale, { x: drag.current.panX + dx, y: drag.current.panY + dy }));
    }
  };

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (drag.current?.moved) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    drag.current = null;
    setDragging(false);
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-amber-500/25 bg-slate-950 shadow-xl" aria-label="World map">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 bg-slate-950/95 p-2.5">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5">
          <span aria-hidden="true" className="text-xs text-slate-500">🔎</span>
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search discovered locations…"
            aria-label="Search locations"
            className="min-w-0 flex-1 bg-transparent text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="text-[10px] text-slate-500 hover:text-slate-300"
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </label>
        <select
          value={regionFilter}
          onChange={(event) => setRegionFilter(event.target.value)}
          aria-label="Filter by region"
          className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-200 focus:border-amber-400 focus:outline-none"
        >
          <option value="all">All regions</option>
          {campaign.world.regions
            .filter((region) => region.discovered)
            .map((region) => (
              <option key={region.id} value={region.id}>
                {region.name}
              </option>
            ))}
        </select>
        <button
          type="button"
          onClick={() => setShowFactions((current) => !current)}
          aria-pressed={showFactions}
          className={cn(
            "rounded-lg border px-2 py-1.5 text-xs font-semibold",
            showFactions
              ? "border-amber-400/60 bg-amber-400/15 text-amber-200"
              : "border-slate-700 text-slate-400 hover:border-slate-500"
          )}
        >
          🏳️ Factions
        </button>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => zoom(-0.2)}
            className="rounded-lg border border-slate-700 px-2 py-1 text-xs text-slate-300 hover:border-amber-500/60"
            aria-label="Zoom out"
          >
            −
          </button>
          <button
            type="button"
            onClick={() => zoom(0.2)}
            className="rounded-lg border border-slate-700 px-2 py-1 text-xs text-slate-300 hover:border-amber-500/60"
            aria-label="Zoom in"
          >
            +
          </button>
          <button
            type="button"
            onClick={reset}
            className="rounded-lg border border-slate-700 px-2 py-1 text-[10px] text-slate-400 hover:border-amber-500/60"
          >
            Reset
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        className="relative h-[52vh] min-h-[320px] touch-none overflow-hidden bg-slate-900 sm:h-[58vh] lg:h-[64vh]"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={(event) => {
          event.preventDefault();
          zoom(event.deltaY > 0 ? -0.12 : 0.12);
        }}
        role="application"
        aria-label="Interactive fantasy map. Drag to pan, use zoom buttons to zoom."
      >
        <div
          className="absolute inset-0 origin-center"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
            transition: dragging ? "none" : "transform 160ms ease-out",
          }}
        >
          <FantasyMapBackdrop campaign={campaign} />
          <div className="absolute inset-0 bg-[#081018]/20" aria-hidden="true" />
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {showFactions &&
              regionOverlays.map((overlay) =>
                overlay ? (
                  <circle
                    key={overlay.id}
                    cx={overlay.center.x}
                    cy={overlay.center.y}
                    r={overlay.radius}
                    fill={overlay.colour}
                    fillOpacity={0.09}
                    stroke={overlay.colour}
                    strokeOpacity={0.35}
                    strokeWidth={0.35}
                    strokeDasharray="1.2 1.2"
                  />
                ) : null
              )}
            {routes.map((route) => (
              <line
                key={`${route.a.id}-${route.b.id}`}
                x1={route.a.coordinates.x}
                y1={route.a.coordinates.y}
                x2={route.b.coordinates.x}
                y2={route.b.coordinates.y}
                stroke={route.current ? "rgba(250, 204, 21, 0.8)" : "rgba(212, 175, 105, 0.38)"}
                strokeWidth={route.current ? 0.45 : 0.28}
                strokeDasharray={route.current ? undefined : "1.2 1.5"}
                strokeLinecap="round"
              />
            ))}
          </svg>

          {visibleLocations.map(({ location, matches }, markerIndex) => {
            const isCurrent = location.id === currentId;
            const labelAbove =
              location.coordinates.y > 74 ? true : location.coordinates.y < 26 ? false : markerIndex % 2 === 1;
            const isSelected = location.id === selectedId;
            const isQuest = location.id === questTargetId;
            const dimmed = Boolean(search.trim()) && !matches;
            return (
              <button
                key={location.id}
                type="button"
                data-testid="map-marker"
                data-location-id={location.id}
                onClick={(event) => {
                  event.stopPropagation();
                  if (dragged.current) return;
                  onSelect(location.id);
                }}
                className={cn(
                  "absolute z-10 flex -translate-x-1/2 -translate-y-1/2 items-center gap-0.5 rounded-lg p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300",
                  labelAbove ? "flex-col-reverse" : "flex-col",
                  dimmed && "opacity-25",
                  !location.discovered && "opacity-60"
                )}
                style={{
                  left: `${location.coordinates.x}%`,
                  top: `${location.coordinates.y}%`,
                }}
                aria-label={`${location.name}, ${location.type}${location.discovered ? "" : ", rumoured"}${isQuest ? ", quest target" : ""}`}
                aria-pressed={isSelected}
              >
                <span
                  className={cn(
                    "relative flex items-center justify-center rounded-full border-2 shadow-lg transition-transform",
                    isCurrent
                      ? "h-5 w-5 border-yellow-200 bg-yellow-300 text-[9px] text-slate-900"
                      : isSelected
                        ? "h-4 w-4 border-white bg-amber-500"
                        : "h-3.5 w-3.5 border-black/70 bg-slate-200/90",
                    matches && search.trim() && "scale-125 ring-2 ring-amber-300",
                    isQuest && "ring-2 ring-amber-400/90"
                  )}
                >
                  {isCurrent ? "✦" : isQuest ? "!" : !location.discovered ? "?" : ""}
                </span>
                <span
                  className={cn(
                    "max-w-[110px] truncate rounded px-1.5 py-0.5 text-[9px] font-bold leading-tight shadow",
                    isCurrent
                      ? "bg-yellow-300 text-slate-950"
                      : isSelected
                        ? "bg-amber-500 text-slate-950"
                        : location.discovered
                          ? "bg-black/75 text-slate-100"
                          : "bg-black/60 text-slate-400 italic"
                  )}
                  style={{ textShadow: isCurrent || isSelected ? "none" : "0 1px 2px black" }}
                >
                  {location.discovered ? location.name : "Unknown"}
                </span>
                <span className={cn("h-1 w-1 rounded-full", dangerColour(location.dangerLevel))} aria-hidden="true" />
              </button>
            );
          })}
        </div>

        <div className="pointer-events-none absolute bottom-2 left-2 rounded-lg border border-slate-700/80 bg-slate-950/85 p-2 text-[9px] text-slate-300 backdrop-blur">
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-yellow-300" /> You</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-slate-200" /> Discovered</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-slate-500" /> Rumoured</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-500 ring-1 ring-amber-300" /> Quest</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-500" /> Dangerous</span>
          </div>
        </div>
        <div className="pointer-events-none absolute right-2 top-2 rounded bg-black/60 px-1.5 py-1 font-mono text-[9px] text-slate-400">
          {Math.round(scale * 100)}%
        </div>
      </div>
    </section>
  );
}