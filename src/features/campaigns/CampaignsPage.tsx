import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import SEO from "../../components/SEO";
import { useLocalizedPath } from "../../i18n/useLocalizedNavigation";
import Button from "../../components/ui/Button";
import Modal from "../../components/ui/Modal";
import Panel from "../../components/ui/Panel";
import { THEMES } from "../../game/data/themes";
import { useGameStore } from "../../game/state/gameStore";
import { listSlots, deleteSlot } from "../../game/state/persistence";
import type { CampaignSummary, SaveSlotMeta } from "../../game/domain/types";
import { cn, formatDate, formatDuration, titleCase } from "../../lib/format";

type Filter = "all" | "active" | "completed" | "archived";

export default function CampaignsPage() {
  const { t } = useTranslation();
  const toLocalized = useLocalizedPath();
  const navigate = useNavigate();
  const library = useGameStore((state) => state.library);
  const loadCampaignById = useGameStore((state) => state.loadCampaignById);
  const loadFromSlot = useGameStore((state) => state.loadFromSlot);
  const renameCampaign = useGameStore((state) => state.renameCampaign);
  const duplicateCampaign = useGameStore((state) => state.duplicateCampaign);
  const archiveCampaign = useGameStore((state) => state.archiveCampaign);
  const deleteCampaign = useGameStore((state) => state.deleteCampaign);
  const exportCampaignById = useGameStore((state) => state.exportCampaignById);
  const importCampaignFromText = useGameStore((state) => state.importCampaignFromText);
  const campaign = useGameStore((state) => state.campaign);

  const [filter, setFilter] = useState<Filter>("all");
  const [renameTarget, setRenameTarget] = useState<CampaignSummary | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<CampaignSummary | null>(null);
  const [slotTarget, setSlotTarget] = useState<CampaignSummary | null>(null);
  const [slots, setSlots] = useState<SaveSlotMeta[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const summaries = useMemo(
    () =>
      library
        .map((entry) => entry.summary)
        .filter((summary) => filter === "all" || summary.status === filter)
        .sort((a, b) => b.lastPlayedAt.localeCompare(a.lastPlayedAt)),
    [library, filter]
  );

  const counts = useMemo(() => {
    const all = library.map((entry) => entry.summary);
    return {
      all: all.length,
      active: all.filter((summary) => summary.status === "active").length,
      completed: all.filter((summary) => summary.status === "completed").length,
      archived: all.filter((summary) => summary.status === "archived").length,
    };
  }, [library]);

  const continueCampaign = (summary: CampaignSummary) => {
    if (summary.status === "archived") {
      archiveCampaign(summary.id, false);
    }
    if (loadCampaignById(summary.id)) navigate(`/play/${summary.id}/world`);
  };

  const openSlots = (summary: CampaignSummary) => {
    setSlotTarget(summary);
    setSlots(listSlots(summary.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  };

  const loadSlotAndPlay = (summary: CampaignSummary, slot: SaveSlotMeta) => {
    if (!loadCampaignById(summary.id)) return;
    if (!loadFromSlot(slot.id)) return;
    setSlotTarget(null);
    navigate(`/play/${summary.id}/world`);
  };

  const removeSlot = (slot: SaveSlotMeta) => {
    if (!slotTarget) return;
    deleteSlot(slotTarget.id, slot.id);
    setSlots(listSlots(slotTarget.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    if (campaign?.id === slotTarget.id) useGameStore.getState().deleteSaveSlot(slot.id);
  };

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    const result = importCampaignFromText(text);
    if (result.success && result.id) {
      navigate(`/play/${result.id}/world`);
    }
  };

  const openRename = (summary: CampaignSummary) => {
    setRenameTarget(summary);
    setRenameValue(summary.name);
  };

  const confirmRename = () => {
    if (!renameTarget) return;
    if (renameCampaign(renameTarget.id, renameValue)) setRenameTarget(null);
  };

  return (
    <div className="space-y-6 ls-fade-in">
      <SEO
        title={t("pagesMeta.campaigns.title")}
        description={t("pagesMeta.campaigns.description")}
      />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-amber-400">Persistent campaigns</p>
          <h1 className="mt-1 font-cinzel text-3xl font-bold text-slate-100 sm:text-4xl">My Campaigns</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Every campaign is stored locally in a versioned snapshot with rolling backups and manual save slots.
            Export a campaign to move it to another browser.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={() => fileRef.current?.click()}>
            Import campaign
          </Button>
          <Button variant="gold" onClick={() => navigate(toLocalized("/new"))}>
            + New campaign
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => {
              void handleImport(event.target.files?.[0]);
              event.target.value = "";
            }}
            aria-label="Import campaign file"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Campaign filters">
        {(
          [
            ["all", "All", counts.all],
            ["active", "Active", counts.active],
            ["completed", "Completed", counts.completed],
            ["archived", "Archived", counts.archived],
          ] as [Filter, string, number][]
        ).map(([id, label, count]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={filter === id}
            onClick={() => setFilter(id)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400",
              filter === id
                ? "border-amber-400 bg-amber-400 text-slate-950"
                : "border-slate-700 text-slate-300 hover:border-amber-500/50"
            )}
          >
            {label} <span className="ml-1 opacity-70">{count}</span>
          </button>
        ))}
      </div>

      {summaries.length === 0 ? (
        <Panel className="py-12 text-center">
          <div className="mx-auto max-w-md space-y-4">
            <span className="text-4xl" aria-hidden="true">🗺️</span>
            <h2 className="font-cinzel text-xl font-bold text-slate-100">
              {filter === "all" ? "No campaigns yet" : `No ${filter} campaigns`}
            </h2>
            <p className="text-sm leading-relaxed text-slate-400">
              Generate a world, create a character, and choose a companion. The first campaign takes about a minute.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="gold" onClick={() => navigate("/new")}>
                Create a campaign
              </Button>
              <Button variant="ghost" onClick={() => navigate("/creator")}>
                Custom adventure
              </Button>
            </div>
          </div>
        </Panel>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {summaries.map((summary) => {
            const theme = THEMES[summary.theme];
            const isActive = campaign?.id === summary.id;
            return (
              <article
                key={summary.id}
                className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/75 shadow-lg"
              >
                <div
                  className="h-2"
                  style={{ background: `linear-gradient(90deg, ${theme.palette[0]}, ${theme.palette[1]}, ${theme.palette[2]})` }}
                  aria-hidden="true"
                />
                <div className="space-y-4 p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-wider text-slate-500">
                        <span className="rounded border border-slate-700 px-1.5 py-0.5">{titleCase(summary.mode)}</span>
                        <span>{theme.label}</span>
                        {summary.status === "archived" && (
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-slate-400">Archived</span>
                        )}
                        {summary.status === "completed" && (
                          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-300">Ended</span>
                        )}
                        {isActive && (
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-300">Loaded</span>
                        )}
                      </div>
                      <h2 className="mt-1 truncate font-cinzel text-xl font-bold text-slate-100">{summary.name}</h2>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {summary.worldName} · Chapter {summary.chapter} · Level {summary.level}
                      </p>
                    </div>
                    <div className="text-right text-[11px] text-slate-500">
                      <p>{formatDate(summary.lastPlayedAt)}</p>
                      <p className="mt-0.5">{formatDuration(summary.playTimeSeconds)} played</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                    <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-2">
                      <p className="text-[10px] uppercase text-slate-500">Location</p>
                      <p className="truncate font-semibold text-slate-200">{summary.locationName}</p>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-2">
                      <p className="text-[10px] uppercase text-slate-500">Active leads</p>
                      <p className="font-semibold text-slate-200">{summary.activeQuestCount}</p>
                      <p className="text-[9px] text-slate-500">{summary.worldCondition ?? "World state saved"}</p>
                    </div>
                    <div className="col-span-2 rounded-lg border border-slate-800 bg-slate-900/50 p-2 sm:col-span-1">
                      <p className="text-[10px] uppercase text-slate-500">Party</p>
                      <p className="truncate font-semibold text-slate-200">
                        {summary.companionNames.length > 0 ? summary.companionNames.join(", ") : "Alone"}
                      </p>
                    </div>
                  </div>

                  {summary.endingTitle && (
                    <p className="rounded-lg border border-amber-500/25 bg-amber-500/5 px-3 py-2 text-xs text-amber-200">
                      Ending: {summary.endingTitle}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="gold"
                      size="sm"
                      onClick={() => continueCampaign(summary)}
                      disabled={summary.status === "archived"}
                    >
                      {summary.status === "completed" ? "Review" : "Continue"}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => openSlots(summary)}>
                      Load slot
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => openRename(summary)}>
                      Rename
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => duplicateCampaign(summary.id)}>
                      Duplicate
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => exportCampaignById(summary.id)}>
                      Export
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => archiveCampaign(summary.id, summary.status !== "archived")}
                    >
                      {summary.status === "archived" ? "Unarchive" : "Archive"}
                    </Button>
                    <Button variant="danger" size="sm" onClick={() => setDeleteTarget(summary)}>
                      Delete
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(renameTarget)}
        onClose={() => setRenameTarget(null)}
        title="Rename campaign"
        description="This changes the display name only; the world and save history stay intact."
        footer={
          <>
            <Button variant="ghost" onClick={() => setRenameTarget(null)}>
              Cancel
            </Button>
            <Button variant="gold" onClick={confirmRename}>
              Save name
            </Button>
          </>
        }
      >
        <label className="block">
          <span className="mb-1 block text-xs font-bold uppercase tracking-wider text-amber-300">Campaign name</span>
          <input
            value={renameValue}
            onChange={(event) => setRenameValue(event.target.value)}
            maxLength={80}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus:border-amber-400 focus:outline-none"
            autoFocus
          />
        </label>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete this campaign?"
        description="This removes the active save, backups, and manual slots from this browser. Export first if you want a copy."
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
              Keep campaign
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (deleteTarget) deleteCampaign(deleteTarget.id);
                setDeleteTarget(null);
              }}
            >
              Delete permanently
            </Button>
          </>
        }
      >
        {deleteTarget && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 p-4 text-sm text-rose-100">
            <p className="font-bold">{deleteTarget.name}</p>
            <p className="mt-1 text-xs text-rose-200/80">
              {deleteTarget.worldName} · Chapter {deleteTarget.chapter} · Level {deleteTarget.level}
            </p>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(slotTarget)}
        onClose={() => setSlotTarget(null)}
        title={slotTarget ? `Save slots — ${slotTarget.name}` : "Save slots"}
        description="Load an earlier checkpoint or delete old slots. Automatic backups rotate after each successful save."
        wide
      >
        {slots.length === 0 ? (
          <p className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-sm text-slate-400">
            No save slots yet. Manual saves and periodic checkpoints appear here.
          </p>
        ) : (
          <div className="space-y-2">
            {slots.map((slot) => (
              <div
                key={slot.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/50 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-200">
                    {slot.label}
                    <span className="ml-2 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] uppercase text-slate-500">
                      {slot.kind}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Day {slot.day} · {slot.locationName} · Chapter {slot.chapter} · revision {slot.revision}
                  </p>
                  <p className="text-[10px] text-slate-600">{formatDate(slot.createdAt)}</p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      if (slotTarget) loadSlotAndPlay(slotTarget, slot);
                    }}
                  >
                    Load
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => removeSlot(slot)}>
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}