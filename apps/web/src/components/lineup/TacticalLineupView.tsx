"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import {
  AlertCircle,
  CheckCircle2,
  LayoutGrid,
  Plus,
  Printer,
  Save,
  Search,
  Sparkles,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/context/AuthContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { apiClient, ApiError } from "@/lib/api-client";
import { getRatingBadgeClass } from "@/lib/player-metrics";
import { cn } from "@/lib/utils";
import type { PlayerListItem, PlayersListResponse } from "@/types/players";
import type {
  SaveTacticalLineupPayload,
  TacticalFormation,
  TacticalLineupItem,
  TacticalSlotPlayerSummary,
  WorkspaceShortlist,
} from "@/types/scouting";

interface PitchSlotSpec {
  slot: string;
  label: string;
  xPct: number;
  yPct: number;
  preferredPositions: string[];
}

const FORMATION_SLOTS: Record<TacticalFormation, PitchSlotSpec[]> = {
  "4-3-3": [
    { slot: "LW", label: "LW", xPct: 18, yPct: 16, preferredPositions: ["LW", "LM", "CAM"] },
    { slot: "ST", label: "ST", xPct: 50, yPct: 12, preferredPositions: ["ST", "CF"] },
    { slot: "RW", label: "RW", xPct: 82, yPct: 16, preferredPositions: ["RW", "RM", "CAM"] },
    { slot: "LCM", label: "LCM", xPct: 28, yPct: 38, preferredPositions: ["CM", "CAM", "CDM"] },
    { slot: "CDM", label: "CDM", xPct: 50, yPct: 47, preferredPositions: ["CDM", "CM"] },
    { slot: "RCM", label: "RCM", xPct: 72, yPct: 38, preferredPositions: ["CM", "CAM", "CDM"] },
    { slot: "LB", label: "LB", xPct: 15, yPct: 68, preferredPositions: ["LB", "LWB"] },
    { slot: "LCB", label: "LCB", xPct: 38, yPct: 72, preferredPositions: ["CB"] },
    { slot: "RCB", label: "RCB", xPct: 62, yPct: 72, preferredPositions: ["CB"] },
    { slot: "RB", label: "RB", xPct: 85, yPct: 68, preferredPositions: ["RB", "RWB"] },
    { slot: "GK", label: "GK", xPct: 50, yPct: 89, preferredPositions: ["GK"] },
  ],
  "4-2-3-1": [
    { slot: "ST", label: "ST", xPct: 50, yPct: 12, preferredPositions: ["ST", "CF"] },
    { slot: "LW", label: "LW", xPct: 18, yPct: 28, preferredPositions: ["LW", "LM"] },
    { slot: "CAM", label: "CAM", xPct: 50, yPct: 28, preferredPositions: ["CAM", "CM"] },
    { slot: "RW", label: "RW", xPct: 82, yPct: 28, preferredPositions: ["RW", "RM"] },
    { slot: "LCDM", label: "CDM", xPct: 35, yPct: 48, preferredPositions: ["CDM", "CM"] },
    { slot: "RCDM", label: "CDM", xPct: 65, yPct: 48, preferredPositions: ["CDM", "CM"] },
    { slot: "LB", label: "LB", xPct: 15, yPct: 69, preferredPositions: ["LB", "LWB"] },
    { slot: "LCB", label: "LCB", xPct: 38, yPct: 73, preferredPositions: ["CB"] },
    { slot: "RCB", label: "RCB", xPct: 62, yPct: 73, preferredPositions: ["CB"] },
    { slot: "RB", label: "RB", xPct: 85, yPct: 69, preferredPositions: ["RB", "RWB"] },
    { slot: "GK", label: "GK", xPct: 50, yPct: 89, preferredPositions: ["GK"] },
  ],
  "3-5-2": [
    { slot: "LST", label: "ST", xPct: 36, yPct: 13, preferredPositions: ["ST", "CF", "LW"] },
    { slot: "RST", label: "ST", xPct: 64, yPct: 13, preferredPositions: ["ST", "CF", "RW"] },
    { slot: "LWB", label: "LWB", xPct: 13, yPct: 40, preferredPositions: ["LB", "LWB", "LW", "LM"] },
    { slot: "LCM", label: "LCM", xPct: 33, yPct: 38, preferredPositions: ["CM", "CAM"] },
    { slot: "CDM", label: "CDM", xPct: 50, yPct: 50, preferredPositions: ["CDM", "CM"] },
    { slot: "RCM", label: "RCM", xPct: 67, yPct: 38, preferredPositions: ["CM", "CAM"] },
    { slot: "RWB", label: "RWB", xPct: 87, yPct: 40, preferredPositions: ["RB", "RWB", "RW", "RM"] },
    { slot: "LCB", label: "LCB", xPct: 26, yPct: 71, preferredPositions: ["CB", "LB"] },
    { slot: "CB", label: "CB", xPct: 50, yPct: 74, preferredPositions: ["CB"] },
    { slot: "RCB", label: "RCB", xPct: 74, yPct: 71, preferredPositions: ["CB", "RB"] },
    { slot: "GK", label: "GK", xPct: 50, yPct: 89, preferredPositions: ["GK"] },
  ],
  "4-4-2": [
    { slot: "LST", label: "ST", xPct: 37, yPct: 14, preferredPositions: ["ST", "CF", "LW"] },
    { slot: "RST", label: "ST", xPct: 63, yPct: 14, preferredPositions: ["ST", "CF", "RW"] },
    { slot: "LM", label: "LM", xPct: 15, yPct: 40, preferredPositions: ["LW", "LM", "CAM"] },
    { slot: "LCM", label: "CM", xPct: 38, yPct: 43, preferredPositions: ["CM", "CDM", "CAM"] },
    { slot: "RCM", label: "CM", xPct: 62, yPct: 43, preferredPositions: ["CM", "CDM", "CAM"] },
    { slot: "RM", label: "RM", xPct: 85, yPct: 40, preferredPositions: ["RW", "RM", "CAM"] },
    { slot: "LB", label: "LB", xPct: 15, yPct: 69, preferredPositions: ["LB", "LWB"] },
    { slot: "LCB", label: "LCB", xPct: 38, yPct: 73, preferredPositions: ["CB"] },
    { slot: "RCB", label: "RCB", xPct: 62, yPct: 73, preferredPositions: ["CB"] },
    { slot: "RB", label: "RB", xPct: 85, yPct: 69, preferredPositions: ["RB", "RWB"] },
    { slot: "GK", label: "GK", xPct: 50, yPct: 89, preferredPositions: ["GK"] },
  ],
  "3-4-3": [
    { slot: "LW", label: "LW", xPct: 20, yPct: 16, preferredPositions: ["LW", "LM", "CAM"] },
    { slot: "ST", label: "ST", xPct: 50, yPct: 12, preferredPositions: ["ST", "CF"] },
    { slot: "RW", label: "RW", xPct: 80, yPct: 16, preferredPositions: ["RW", "RM", "CAM"] },
    { slot: "LWB", label: "LWB", xPct: 14, yPct: 42, preferredPositions: ["LB", "LWB", "LM"] },
    { slot: "LCM", label: "CM", xPct: 38, yPct: 45, preferredPositions: ["CM", "CDM"] },
    { slot: "RCM", label: "CM", xPct: 62, yPct: 45, preferredPositions: ["CM", "CDM"] },
    { slot: "RWB", label: "RWB", xPct: 86, yPct: 42, preferredPositions: ["RB", "RWB", "RM"] },
    { slot: "LCB", label: "LCB", xPct: 26, yPct: 71, preferredPositions: ["CB", "LB"] },
    { slot: "CB", label: "CB", xPct: 50, yPct: 74, preferredPositions: ["CB"] },
    { slot: "RCB", label: "RCB", xPct: 74, yPct: 71, preferredPositions: ["CB", "RB"] },
    { slot: "GK", label: "GK", xPct: 50, yPct: 89, preferredPositions: ["GK"] },
  ],
  "4-1-4-1": [
    { slot: "ST", label: "ST", xPct: 50, yPct: 12, preferredPositions: ["ST", "CF"] },
    { slot: "LM", label: "LM", xPct: 15, yPct: 31, preferredPositions: ["LW", "LM"] },
    { slot: "LCM", label: "CM", xPct: 38, yPct: 33, preferredPositions: ["CM", "CAM"] },
    { slot: "RCM", label: "CM", xPct: 62, yPct: 33, preferredPositions: ["CM", "CAM"] },
    { slot: "RM", label: "RM", xPct: 85, yPct: 31, preferredPositions: ["RW", "RM"] },
    { slot: "CDM", label: "CDM", xPct: 50, yPct: 51, preferredPositions: ["CDM", "CM"] },
    { slot: "LB", label: "LB", xPct: 15, yPct: 69, preferredPositions: ["LB", "LWB"] },
    { slot: "LCB", label: "LCB", xPct: 38, yPct: 73, preferredPositions: ["CB"] },
    { slot: "RCB", label: "RCB", xPct: 62, yPct: 73, preferredPositions: ["CB"] },
    { slot: "RB", label: "RB", xPct: 85, yPct: 69, preferredPositions: ["RB", "RWB"] },
    { slot: "GK", label: "GK", xPct: 50, yPct: 89, preferredPositions: ["GK"] },
  ],
  "5-3-2": [
    { slot: "LST", label: "ST", xPct: 37, yPct: 14, preferredPositions: ["ST", "CF", "LW"] },
    { slot: "RST", label: "ST", xPct: 63, yPct: 14, preferredPositions: ["ST", "CF", "RW"] },
    { slot: "LCM", label: "CM", xPct: 28, yPct: 40, preferredPositions: ["CM", "CAM"] },
    { slot: "CDM", label: "CDM", xPct: 50, yPct: 46, preferredPositions: ["CDM", "CM"] },
    { slot: "RCM", label: "CM", xPct: 72, yPct: 40, preferredPositions: ["CM", "CAM"] },
    { slot: "LWB", label: "LWB", xPct: 12, yPct: 64, preferredPositions: ["LB", "LWB"] },
    { slot: "LCB", label: "LCB", xPct: 31, yPct: 72, preferredPositions: ["CB"] },
    { slot: "CB", label: "CB", xPct: 50, yPct: 74, preferredPositions: ["CB"] },
    { slot: "RCB", label: "RCB", xPct: 69, yPct: 72, preferredPositions: ["CB"] },
    { slot: "RWB", label: "RWB", xPct: 88, yPct: 64, preferredPositions: ["RB", "RWB"] },
    { slot: "GK", label: "GK", xPct: 50, yPct: 89, preferredPositions: ["GK"] },
  ],
  "4-3-2-1": [
    { slot: "ST", label: "ST", xPct: 50, yPct: 12, preferredPositions: ["ST", "CF"] },
    { slot: "LAM", label: "CAM", xPct: 33, yPct: 27, preferredPositions: ["CAM", "LW", "CM"] },
    { slot: "RAM", label: "CAM", xPct: 67, yPct: 27, preferredPositions: ["CAM", "RW", "CM"] },
    { slot: "LCM", label: "CM", xPct: 26, yPct: 45, preferredPositions: ["CM", "CDM"] },
    { slot: "CDM", label: "CDM", xPct: 50, yPct: 49, preferredPositions: ["CDM", "CM"] },
    { slot: "RCM", label: "CM", xPct: 74, yPct: 45, preferredPositions: ["CM", "CDM"] },
    { slot: "LB", label: "LB", xPct: 15, yPct: 69, preferredPositions: ["LB", "LWB"] },
    { slot: "LCB", label: "LCB", xPct: 38, yPct: 73, preferredPositions: ["CB"] },
    { slot: "RCB", label: "RCB", xPct: 62, yPct: 73, preferredPositions: ["CB"] },
    { slot: "RB", label: "RB", xPct: 85, yPct: 69, preferredPositions: ["RB", "RWB"] },
    { slot: "GK", label: "GK", xPct: 50, yPct: 89, preferredPositions: ["GK"] },
  ],
};

const FORMATIONS: TacticalFormation[] = [
  "4-3-3",
  "4-2-3-1",
  "3-5-2",
  "4-4-2",
  "3-4-3",
  "4-1-4-1",
  "5-3-2",
  "4-3-2-1",
];

function toSummaryFromListItem(p: PlayerListItem): TacticalSlotPlayerSummary {
  return {
    id: p.id,
    fullName: p.fullName,
    primaryPosition: p.primaryPosition,
    clubName: p.currentClub?.name ?? null,
    marketValueEur: p.marketValueEur,
    scoutIqRating: p.latestStat?.scoutIqRating ?? null,
    contractExpiresAt: p.contractExpiresAt,
    isSynthetic: p.dataTransparency.isSynthetic,
  };
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function TacticalLineupView() {
  const t = useTranslations("Lineup");
  const { formatMoney } = useCurrency();
  const { isHydrated, isAuthenticated, activeWorkspace, activeWorkspaceId } =
    useAuth();

  const [savedLineups, setSavedLineups] = React.useState<TacticalLineupItem[]>(
    []
  );
  const [catalog, setCatalog] = React.useState<TacticalSlotPlayerSummary[]>([]);
  const [shortlistedIds, setShortlistedIds] = React.useState<Set<string>>(
    () => new Set()
  );

  const [activeLineupId, setActiveLineupId] = React.useState<string | null>(
    null
  );
  const [lineupName, setLineupName] = React.useState("2025/26 Primary Target XI");
  const [formation, setFormation] = React.useState<TacticalFormation>("4-3-3");
  const [slotIds, setSlotIds] = React.useState<
    Record<string, { primaryPlayerId: string | null; backupPlayerId: string | null }>
  >({});

  const [hydratedKey, setHydratedKey] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [activeSlotModal, setActiveSlotModal] = React.useState<PitchSlotSpec | null>(
    null
  );
  const [slotSearch, setSlotSearch] = React.useState("");
  const [slotSourceFilter, setSlotSourceFilter] = React.useState<
    "ALL" | "SHORTLISTS" | "POSITION"
  >("ALL");

  const requestKey =
    isHydrated && isAuthenticated ? activeWorkspaceId ?? "none" : null;

  React.useEffect(() => {
    if (!requestKey) return;
    let cancelled = false;

    Promise.all([
      apiClient.get<TacticalLineupItem[]>("/scouting/lineups").catch(() => []),
      apiClient
        .get<PlayersListResponse>(
          "/players?limit=100&sortBy=scoutIqRating&sortOrder=desc"
        )
        .catch(() => ({ data: [] as PlayerListItem[] })),
      apiClient
        .get<WorkspaceShortlist[]>("/scouting/shortlists")
        .catch(() => [] as WorkspaceShortlist[]),
    ]).then(([lineupsRes, playersRes, shortlistsRes]) => {
      if (cancelled) return;

      const slIds = new Set<string>();
      const summaryMap = new Map<string, TacticalSlotPlayerSummary>();

      for (const p of playersRes.data) {
        summaryMap.set(p.id, toSummaryFromListItem(p));
      }

      for (const sl of shortlistsRes) {
        for (const entry of sl.players) {
          slIds.add(entry.playerId);
          if (!summaryMap.has(entry.player.id)) {
            summaryMap.set(entry.player.id, {
              id: entry.player.id,
              fullName: entry.player.fullName,
              primaryPosition: entry.player.primaryPosition,
              clubName: entry.player.currentClub?.name ?? null,
              marketValueEur: entry.player.marketValueEur ?? null,
              scoutIqRating: entry.player.seasonStats[0]?.scoutIqRating ?? null,
              contractExpiresAt: null,
              isSynthetic: entry.player.isSynthetic,
            });
          }
        }
      }

      for (const lineup of lineupsRes) {
        for (const entry of Object.values(lineup.slots)) {
          if (entry.primaryPlayer && !summaryMap.has(entry.primaryPlayer.id)) {
            summaryMap.set(entry.primaryPlayer.id, entry.primaryPlayer);
          }
          if (entry.backupPlayer && !summaryMap.has(entry.backupPlayer.id)) {
            summaryMap.set(entry.backupPlayer.id, entry.backupPlayer);
          }
        }
      }

      setSavedLineups(lineupsRes);
      setCatalog(Array.from(summaryMap.values()));
      setShortlistedIds(slIds);

      if (lineupsRes.length > 0) {
        const first = lineupsRes[0];
        setActiveLineupId(first.id);
        setLineupName(first.name);
        setFormation(first.formation);
        const mappedSlots: Record<
          string,
          { primaryPlayerId: string | null; backupPlayerId: string | null }
        > = {};
        for (const [k, v] of Object.entries(first.slots)) {
          mappedSlots[k] = {
            primaryPlayerId: v.primaryPlayerId,
            backupPlayerId: v.backupPlayerId,
          };
        }
        setSlotIds(mappedSlots);
      }

      setHydratedKey(requestKey);
    });

    return () => {
      cancelled = true;
    };
  }, [requestKey]);

  const loading = requestKey !== null && hydratedKey !== requestKey;

  const playerLookup = React.useMemo(() => {
    const map = new Map<string, TacticalSlotPlayerSummary>();
    for (const p of catalog) {
      map.set(p.id, p);
    }
    return map;
  }, [catalog]);

  const activeSlotsSpec = FORMATION_SLOTS[formation];

  const metricsSummary = React.useMemo(() => {
    let startersFilled = 0;
    let totalValueEur = 0;
    let ratingSum = 0;
    let ratingCount = 0;

    for (const spec of activeSlotsSpec) {
      const assigned = slotIds[spec.slot];
      const primary = assigned?.primaryPlayerId
        ? playerLookup.get(assigned.primaryPlayerId)
        : undefined;
      if (primary) {
        startersFilled += 1;
        if (primary.marketValueEur !== null) {
          totalValueEur += primary.marketValueEur;
        }
        if (primary.scoutIqRating !== null) {
          ratingSum += primary.scoutIqRating;
          ratingCount += 1;
        }
      }
    }

    return {
      startersFilled,
      totalValueEur,
      avgRating: ratingCount > 0 ? (ratingSum / ratingCount).toFixed(1) : "—",
    };
  }, [activeSlotsSpec, slotIds, playerLookup]);

  const handleSelectSavedLineup = (lineupId: string) => {
    if (lineupId === "__new__") {
      setActiveLineupId(null);
      setLineupName(t("defaultName"));
      setSlotIds({});
      return;
    }
    const found = savedLineups.find((l) => l.id === lineupId);
    if (!found) return;
    setActiveLineupId(found.id);
    setLineupName(found.name);
    setFormation(found.formation);
    const mapped: Record<
      string,
      { primaryPlayerId: string | null; backupPlayerId: string | null }
    > = {};
    for (const [k, v] of Object.entries(found.slots)) {
      mapped[k] = {
        primaryPlayerId: v.primaryPlayerId,
        backupPlayerId: v.backupPlayerId,
      };
    }
    setSlotIds(mapped);
  };

  const handleAssignSlotPlayer = (
    slotKey: string,
    role: "primary" | "backup",
    playerId: string | null
  ) => {
    setSlotIds((prev) => {
      const current = prev[slotKey] ?? {
        primaryPlayerId: null,
        backupPlayerId: null,
      };
      return {
        ...prev,
        [slotKey]: {
          ...current,
          ...(role === "primary"
            ? { primaryPlayerId: playerId }
            : { backupPlayerId: playerId }),
        },
      };
    });
  };

  const handleSaveLineup = async () => {
    if (saving || lineupName.trim().length < 2) return;
    setSaving(true);
    setFeedback(null);

    const payload: SaveTacticalLineupPayload = {
      ...(activeLineupId ? { id: activeLineupId } : {}),
      name: lineupName.trim(),
      formation,
      slots: slotIds,
    };

    try {
      const saved = await apiClient.post<TacticalLineupItem>(
        "/scouting/lineups",
        payload
      );
      setActiveLineupId(saved.id);
      setSavedLineups((prev) => {
        const filtered = prev.filter((item) => item.id !== saved.id);
        return [saved, ...filtered];
      });
      setFeedback({
        type: "success",
        text: t("savedSuccess", { name: saved.name }),
      });
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) return;
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : t("saveError"),
      });
    } finally {
      setSaving(false);
    }
  };

  const modalCandidates = React.useMemo(() => {
    if (!activeSlotModal) return [];
    const q = slotSearch.trim().toLowerCase();
    return catalog
      .filter((p) => {
        if (slotSourceFilter === "SHORTLISTS" && !shortlistedIds.has(p.id)) {
          return false;
        }
        if (
          slotSourceFilter === "POSITION" &&
          !activeSlotModal.preferredPositions.includes(
            p.primaryPosition.toUpperCase()
          )
        ) {
          return false;
        }
        if (!q) return true;
        return (
          p.fullName.toLowerCase().includes(q) ||
          p.primaryPosition.toLowerCase().includes(q) ||
          (p.clubName?.toLowerCase().includes(q) ?? false)
        );
      })
      .slice(0, 30);
  }, [activeSlotModal, catalog, slotSearch, slotSourceFilter, shortlistedIds]);

  const role = activeWorkspace?.role ?? "VIEWER";
  const canEdit = role !== "VIEWER";

  return (
    <AppShell>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <LayoutGrid className="size-5 text-primary" />
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                {t("title")}
              </h1>
            </div>
            <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              className="h-9 gap-1.5 rounded-md border-border bg-secondary px-3 text-xs font-medium text-foreground hover:bg-accent"
            >
              <Printer className="size-3.5 text-primary" />
              <span>{t("printSheet")}</span>
            </Button>

            {canEdit && (
              <Button
                type="button"
                size="sm"
                disabled={saving || lineupName.trim().length < 2}
                onClick={handleSaveLineup}
                className="h-9 gap-1.5 rounded-md bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
              >
                <Save className="size-3.5" />
                <span>{saving ? t("saving") : t("saveButton")}</span>
              </Button>
            )}
          </div>
        </div>

        {/* Feedback */}
        {feedback && (
          <div
            role="status"
            className={cn(
              "flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-xs print:hidden",
              feedback.type === "success"
                ? "border-signal-emerald/35 bg-signal-emerald/10 text-signal-emerald"
                : "border-signal-crimson/35 bg-signal-crimson/10 text-signal-crimson"
            )}
          >
            <div className="flex items-center gap-2">
              {feedback.type === "success" ? (
                <CheckCircle2 className="size-4 shrink-0" />
              ) : (
                <AlertCircle className="size-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="opacity-75 hover:opacity-100"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}

        {/* Controls Bar */}
        <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-card p-3.5 md:grid-cols-12 print:hidden">
          <div className="space-y-1 md:col-span-4">
            <Label htmlFor="lineup-saved-select" className="text-[11px] text-muted-foreground">
              {t("savedLineupsLabel")}
            </Label>
            <Select
              value={activeLineupId ?? "__new__"}
              onValueChange={(val) => {
                if (val) handleSelectSavedLineup(val);
              }}
            >
              <SelectTrigger
                id="lineup-saved-select"
                className="h-9 w-full rounded-md border-border bg-secondary text-xs text-foreground"
              >
                <SelectValue>
                  {activeLineupId
                    ? savedLineups.find((l) => l.id === activeLineupId)?.name ??
                      lineupName
                    : t("newLineupOption")}
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="border border-border-elevated bg-popover text-popover-foreground">
                <SelectItem value="__new__" className="text-xs font-medium text-primary">
                  + {t("newLineupOption")}
                </SelectItem>
                {savedLineups.map((item) => (
                  <SelectItem key={item.id} value={item.id} className="text-xs">
                    {item.name} ({item.formation})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1 md:col-span-5">
            <Label htmlFor="lineup-name-input" className="text-[11px] text-muted-foreground">
              {t("nameLabel")}
            </Label>
            <Input
              id="lineup-name-input"
              value={lineupName}
              disabled={!canEdit}
              onChange={(e) => setLineupName(e.target.value)}
              placeholder={t("namePlaceholder")}
              className="h-9 rounded-md border-border bg-secondary text-xs text-foreground"
            />
          </div>

          <div className="space-y-1 md:col-span-3">
            <span className="block text-[11px] text-muted-foreground">
              {t("formationLabel")}
            </span>
            <div className="flex h-9 items-center gap-1 rounded-md border border-border bg-secondary p-1">
              {FORMATIONS.map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  disabled={!canEdit}
                  onClick={() => setFormation(fmt)}
                  className={cn(
                    "flex-1 rounded py-1 font-mono text-xs font-semibold transition-colors",
                    formation === fmt
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Tactical Summary Strip */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-border bg-card px-4 py-3">
            <p className="text-[11px] font-medium text-muted-foreground uppercase">
              {t("kpi.startersAssigned")}
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-foreground">
              {metricsSummary.startersFilled} / 11
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card px-4 py-3">
            <p className="text-[11px] font-medium text-muted-foreground uppercase">
              {t("kpi.totalSquadValue")}
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-primary">
              {formatMoney(metricsSummary.totalValueEur, { compact: true })}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card px-4 py-3">
            <p className="text-[11px] font-medium text-muted-foreground uppercase">
              {t("kpi.meanRating")}
            </p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums text-foreground">
              {metricsSummary.avgRating}
            </p>
          </div>
        </div>

        {/* SVG/CSS Football Pitch Canvas */}
        <div className="overflow-hidden rounded-xl border border-border bg-card p-3 sm:p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                {lineupName} · {formation}
              </h2>
              <p className="text-xs text-muted-foreground">
                {t("pitchHint")}
              </p>
            </div>
            <Badge
              variant="outline"
              className="border-primary/35 bg-primary/10 font-mono text-[10px] font-semibold text-primary"
            >
              {formation}
            </Badge>
          </div>

          {loading ? (
            <div className="h-[580px] animate-pulse rounded-lg bg-secondary/40" />
          ) : (
            <div
              dir="ltr"
              className="relative mx-auto h-[620px] w-full max-w-5xl overflow-hidden rounded-xl border border-emerald-700/40 bg-gradient-to-b from-[#15803D] to-[#166534] shadow-inner dark:border-emerald-500/30 dark:bg-none dark:bg-[#0A261D] sm:h-[680px]"
            >
              {/* Pitch SVG Markings */}
              <svg
                viewBox="0 0 1000 720"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 size-full"
              >
                {/* Subtle grass stripes */}
                {[0, 1, 2, 3, 4, 5, 6, 7].map((band) => (
                  <rect
                    key={band}
                    x={0}
                    y={band * 90}
                    width={1000}
                    height={45}
                    fill="rgba(255, 255, 255, 0.05)"
                  />
                ))}
                {/* Outer Pitch Boundary */}
                <rect
                  x={24}
                  y={20}
                  width={952}
                  height={680}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.42)"
                  strokeWidth={2}
                />
                {/* Halfway Line */}
                <line
                  x1={24}
                  y1={360}
                  x2={976}
                  y2={360}
                  stroke="rgba(255, 255, 255, 0.42)"
                  strokeWidth={2}
                />
                {/* Center Circle & Spot */}
                <circle
                  cx={500}
                  cy={360}
                  r={72}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.42)"
                  strokeWidth={2}
                />
                <circle
                  cx={500}
                  cy={360}
                  r={4}
                  fill="rgba(255, 255, 255, 0.65)"
                />
                {/* Attacking Penalty Box */}
                <rect
                  x={290}
                  y={20}
                  width={420}
                  height={112}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.42)"
                  strokeWidth={2}
                />
                <rect
                  x={405}
                  y={20}
                  width={190}
                  height={42}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.36)"
                  strokeWidth={2}
                />
                {/* Defending Penalty Box */}
                <rect
                  x={290}
                  y={588}
                  width={420}
                  height={112}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.42)"
                  strokeWidth={2}
                />
                <rect
                  x={405}
                  y={658}
                  width={190}
                  height={42}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.36)"
                  strokeWidth={2}
                />
              </svg>

              {/* Interactive Position Slots */}
              {activeSlotsSpec.map((spec) => {
                const assigned = slotIds[spec.slot];
                const primary = assigned?.primaryPlayerId
                  ? playerLookup.get(assigned.primaryPlayerId)
                  : undefined;
                const backup = assigned?.backupPlayerId
                  ? playerLookup.get(assigned.backupPlayerId)
                  : undefined;

                return (
                  <button
                    key={spec.slot}
                    type="button"
                    onClick={() => {
                      setSlotSearch("");
                      setSlotSourceFilter("ALL");
                      setActiveSlotModal(spec);
                    }}
                    style={{
                      left: `${spec.xPct}%`,
                      top: `${spec.yPct}%`,
                      transform: "translate(-50%, -50%)",
                    }}
                    className={cn(
                      "group absolute z-10 flex w-28 flex-col items-center rounded-lg border px-2 py-1.5 text-center shadow-lg transition-all hover:scale-105 focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:outline-none dark:focus-visible:ring-[#10B981] sm:w-36",
                      primary
                        ? "border-emerald-200 bg-white/95 text-slate-900 dark:border-[#10B981]/60 dark:bg-[#0F172A]/95 dark:text-[#F1F5F9]"
                        : "border-dashed border-white/65 bg-emerald-950/35 text-white hover:border-white dark:border-[#94A3B8]/50 dark:bg-[#0F172A]/80 dark:text-[#CBD5E1] dark:hover:border-[#10B981]"
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span
                        className={cn(
                          "rounded px-1 py-0.5 font-mono text-[9px] font-bold",
                          primary
                            ? "bg-emerald-50 text-emerald-700 dark:bg-[#10B981]/20 dark:text-[#10B981]"
                            : "bg-white/20 text-white dark:bg-[#10B981]/20 dark:text-[#10B981]"
                        )}
                      >
                        {spec.label}
                      </span>
                      {primary?.scoutIqRating !== null &&
                        primary?.scoutIqRating !== undefined && (
                          <span className="font-mono text-[10px] font-bold tabular-nums text-emerald-700 dark:text-[#10B981]">
                            {primary.scoutIqRating.toFixed(1)}
                          </span>
                        )}
                    </div>

                    {primary ? (
                      <>
                        <div className="mt-1 flex items-center gap-1.5">
                          <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 font-mono text-[9px] font-bold text-emerald-700 dark:border-[#10B981]/40 dark:bg-[#10B981]/15 dark:text-[#10B981]">
                            {getInitials(primary.fullName)}
                          </span>
                          <span className="max-w-[78px] truncate text-[11px] font-semibold text-slate-900 dark:text-white sm:max-w-[96px]">
                            {primary.fullName}
                          </span>
                        </div>
                        <p className="mt-0.5 font-mono text-[9px] tabular-nums text-slate-500 dark:text-[#94A3B8]">
                          {primary.marketValueEur !== null
                            ? formatMoney(primary.marketValueEur, {
                                compact: true,
                              })
                            : "—"}
                        </p>
                        {backup && (
                          <p className="mt-1 w-full truncate border-t border-slate-200 pt-0.5 text-[9px] text-sky-700 dark:border-white/10 dark:text-[#38BDF8]">
                            {t("backupPrefix")}: {backup.fullName}
                          </p>
                        )}
                      </>
                    ) : (
                      <div className="flex flex-col items-center py-1.5 text-[10px] text-white/90 dark:text-[#94A3B8]">
                        <Plus className="mb-0.5 size-3.5 text-emerald-200 dark:text-[#10B981]" />
                        <span>{t("assignSlot")}</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Slot Assignment Modal */}
        <Dialog
          open={Boolean(activeSlotModal)}
          onOpenChange={(nextOpen) => {
            if (!nextOpen) setActiveSlotModal(null);
          }}
        >
          <DialogContent
            showCloseButton={false}
            className="max-h-[90vh] overflow-y-auto border border-border-elevated bg-card text-card-foreground sm:max-w-2xl"
          >
            {activeSlotModal && (
              <>
                <DialogHeader className="flex flex-row items-start justify-between gap-3 border-b border-border pb-3">
                  <div>
                    <DialogTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
                      <Users className="size-4 text-primary" />
                      <span>
                        {t("modal.title", { slot: activeSlotModal.label })}
                      </span>
                    </DialogTitle>
                    <DialogDescription className="mt-0.5 text-xs text-muted-foreground">
                      {t("modal.description")}
                    </DialogDescription>
                  </div>
                  <DialogClose
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t("modal.close")}
                      />
                    }
                  >
                    <X className="size-4" />
                  </DialogClose>
                </DialogHeader>

                {/* Current Primary & Backup Summary */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(["primary", "backup"] as const).map((slotRole) => {
                    const currentEntry = slotIds[activeSlotModal.slot];
                    const selectedId =
                      slotRole === "primary"
                        ? currentEntry?.primaryPlayerId
                        : currentEntry?.backupPlayerId;
                    const selectedPlayer = selectedId
                      ? playerLookup.get(selectedId)
                      : undefined;

                    return (
                      <div
                        key={slotRole}
                        className="flex items-center justify-between gap-2 rounded-md border border-border bg-secondary/50 px-3 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                            {t(`modal.${slotRole}Target`)}
                          </p>
                          <p className="truncate font-semibold text-foreground">
                            {selectedPlayer
                              ? `${selectedPlayer.fullName} (${selectedPlayer.primaryPosition})`
                              : t("modal.unassigned")}
                          </p>
                        </div>
                        {selectedPlayer && canEdit && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() =>
                              handleAssignSlotPlayer(
                                activeSlotModal.slot,
                                slotRole,
                                null
                              )
                            }
                            aria-label={t("modal.clear")}
                          >
                            <X className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Search & Source Filters */}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute start-2.5 top-2.5 size-3.5 text-muted-foreground" />
                    <Input
                      type="search"
                      value={slotSearch}
                      onChange={(e) => setSlotSearch(e.target.value)}
                      placeholder={t("modal.searchPlaceholder")}
                      className="h-8 ps-8 text-xs"
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    {(["ALL", "POSITION", "SHORTLISTS"] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setSlotSourceFilter(mode)}
                        className={cn(
                          "rounded border px-2.5 py-1 text-[11px] font-medium transition-colors",
                          slotSourceFilter === mode
                            ? "border-primary bg-primary/15 text-primary"
                            : "border-border bg-secondary text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {t(`modal.filters.${mode}`)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Candidate Selector List */}
                <div className="max-h-72 space-y-1.5 overflow-y-auto pe-1">
                  {modalCandidates.length === 0 ? (
                    <p className="py-8 text-center text-xs text-muted-foreground">
                      {t("modal.empty")}
                    </p>
                  ) : (
                    modalCandidates.map((candidate) => {
                      const current = slotIds[activeSlotModal.slot];
                      const isPrimary =
                        current?.primaryPlayerId === candidate.id;
                      const isBackup = current?.backupPlayerId === candidate.id;
                      const inShortlist = shortlistedIds.has(candidate.id);

                      return (
                        <div
                          key={candidate.id}
                          className="flex flex-col gap-2 rounded-md border border-border bg-secondary/35 px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate text-xs font-semibold text-foreground">
                                {candidate.fullName}
                              </span>
                              <Badge
                                variant="outline"
                                className="rounded px-1.5 py-0 font-mono text-[10px]"
                              >
                                {candidate.primaryPosition}
                              </Badge>
                              {inShortlist && (
                                <Badge
                                  variant="outline"
                                  className="gap-0.5 rounded border-primary/40 bg-primary/10 px-1.5 py-0 font-mono text-[9px] text-primary"
                                >
                                  <Sparkles className="size-2.5" />
                                  {t("modal.shortlistBadge")}
                                </Badge>
                              )}
                            </div>
                            <p className="font-mono text-[10px] text-muted-foreground tabular-nums">
                              {candidate.clubName ?? "—"} ·{" "}
                              {candidate.marketValueEur !== null
                                ? formatMoney(candidate.marketValueEur, {
                                    compact: true,
                                  })
                                : "—"}
                              {candidate.scoutIqRating !== null
                                ? ` · ${candidate.scoutIqRating.toFixed(1)}`
                                : ""}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            {candidate.scoutIqRating !== null && (
                              <span
                                className={cn(
                                  "rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums",
                                  getRatingBadgeClass(candidate.scoutIqRating)
                                )}
                              >
                                {candidate.scoutIqRating.toFixed(1)}
                              </span>
                            )}
                            <Button
                              type="button"
                              size="sm"
                              variant={isPrimary ? "default" : "outline"}
                              disabled={!canEdit}
                              onClick={() =>
                                handleAssignSlotPlayer(
                                  activeSlotModal.slot,
                                  "primary",
                                  candidate.id
                                )
                              }
                              className="h-7 gap-1 px-2 text-[11px]"
                            >
                              <UserCheck className="size-3" />
                              {t("modal.setPrimary")}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant={isBackup ? "default" : "outline"}
                              disabled={!canEdit}
                              onClick={() =>
                                handleAssignSlotPlayer(
                                  activeSlotModal.slot,
                                  "backup",
                                  candidate.id
                                )
                              }
                              className="h-7 px-2 text-[11px]"
                            >
                              {t("modal.setBackup")}
                            </Button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <DialogFooter className="border-t border-border pt-3">
                  <DialogClose
                    render={
                      <Button type="button" size="sm" className="h-8 text-xs" />
                    }
                  >
                    {t("modal.done")}
                  </DialogClose>
                </DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AppShell>
  );
}
