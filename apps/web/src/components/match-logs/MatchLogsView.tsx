"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import {
  AlertCircle,
  Binoculars,
  CheckCircle2,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { LogMatchObservationDialog } from "@/components/match-logs/LogMatchObservationDialog";
import { MatchLogCard } from "@/components/match-logs/MatchLogCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { apiClient, ApiError } from "@/lib/api-client";
import type { WorkspaceRole } from "@/lib/auth-storage";
import { cn } from "@/lib/utils";
import type { PlayerListItem, PlayersListResponse } from "@/types/players";
import type { MatchScoutingLogItem, ScoutingMode } from "@/types/scouting";

type ModeFilter = "ALL" | ScoutingMode;

const MODE_FILTERS: ModeFilter[] = ["ALL", "LIVE_STADIUM", "VIDEO_ANALYSIS"];

const MANAGEMENT_ROLES: readonly WorkspaceRole[] = [
  "CLUB_ADMIN",
  "SPORTING_DIRECTOR",
  "HEAD_SCOUT",
];

export function MatchLogsView() {
  const t = useTranslations("MatchLogs");
  const { isHydrated, isAuthenticated, user, activeWorkspace, activeWorkspaceId } =
    useAuth();

  const [logs, setLogs] = React.useState<MatchScoutingLogItem[]>([]);
  const [players, setPlayers] = React.useState<PlayerListItem[]>([]);
  const [modeFilter, setModeFilter] = React.useState<ModeFilter>("ALL");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [reloadNonce, setReloadNonce] = React.useState(0);
  const [resolvedKey, setResolvedKey] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const [createOpen, setCreateOpen] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const role = activeWorkspace?.role ?? "VIEWER";
  const canCreate = role !== "VIEWER";
  const isManagement = MANAGEMENT_ROLES.includes(role);

  const requestKey =
    isHydrated && isAuthenticated
      ? `${activeWorkspaceId ?? "none"}:${reloadNonce}`
      : null;

  React.useEffect(() => {
    if (!requestKey) return;
    let cancelled = false;

    const loadData = async () => {
      try {
        const [logsData, playersData] = await Promise.all([
          apiClient.get<MatchScoutingLogItem[]>("/scouting/match-logs"),
          canCreate
            ? apiClient
                .get<PlayersListResponse>(
                  "/players?limit=100&sortBy=scoutIqRating&sortOrder=desc"
                )
                .then((res) => res.data)
                .catch(() => [] as PlayerListItem[])
            : Promise.resolve([] as PlayerListItem[]),
        ]);

        if (cancelled) return;
        setLogs(logsData);
        setPlayers(playersData);
        setError(null);
        setResolvedKey(requestKey);
      } catch (err: unknown) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) return;
        setError(err instanceof Error ? err.message : t("errorTitle"));
        setResolvedKey(requestKey);
      }
    };

    void loadData();

    return () => {
      cancelled = true;
    };
  }, [requestKey, canCreate, t]);

  const loading = requestKey !== null && resolvedKey !== requestKey;

  const countsByMode = React.useMemo(() => {
    const counts: Record<ModeFilter, number> = {
      ALL: logs.length,
      LIVE_STADIUM: 0,
      VIDEO_ANALYSIS: 0,
    };
    for (const item of logs) {
      counts[item.scoutingMode] += 1;
    }
    return counts;
  }, [logs]);

  const filteredLogs = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((log) => {
      const matchesMode =
        modeFilter === "ALL" || log.scoutingMode === modeFilter;
      if (!matchesMode) return false;
      if (!q) return true;
      return (
        log.player.fullName.toLowerCase().includes(q) ||
        log.opponent.toLowerCase().includes(q) ||
        log.competition.toLowerCase().includes(q) ||
        log.scout.fullName.toLowerCase().includes(q)
      );
    });
  }, [logs, modeFilter, searchQuery]);

  const handleCreated = (created: MatchScoutingLogItem) => {
    setLogs((prev) => [created, ...prev]);
    setFeedback({
      type: "success",
      text: t("dialog.success"),
    });
  };

  const handleDelete = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    setFeedback(null);
    try {
      await apiClient.delete(`/scouting/match-logs/${encodeURIComponent(id)}`);
      setLogs((prev) => prev.filter((item) => item.id !== id));
      setFeedback({
        type: "success",
        text: t("card.deletedSuccess"),
      });
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) return;
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : t("card.deleteError"),
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AppShell>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {t("title")}
            </h1>
            <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
          </div>

          {canCreate && (
            <Button
              type="button"
              size="sm"
              onClick={() => setCreateOpen(true)}
              className="h-9 gap-1.5 self-start rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 sm:self-auto"
            >
              <Plus className="size-3.5" />
              {t("logMatchButton")}
            </Button>
          )}
        </div>

        <LogMatchObservationDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          players={players}
          onCreated={handleCreated}
        />

        {/* Filters & Search Bar */}
        <div className="flex flex-col gap-3 rounded-md border border-[#1E293B] bg-[#0F1623] p-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {MODE_FILTERS.map((mode) => {
              const active = modeFilter === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setModeFilter(mode)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors",
                    active
                      ? "border-primary/40 bg-primary/15 text-primary"
                      : "border-[#1E293B] bg-[#090D16] text-muted-foreground hover:border-[#334155] hover:text-foreground"
                  )}
                >
                  <span>{t(`modes.${mode}`)}</span>
                  <span className="font-mono text-[10px] tabular-nums opacity-80">
                    {countsByMode[mode]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute start-2.5 top-2.5 size-3.5 text-muted-foreground" />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("searchPlaceholder")}
                aria-label={t("searchPlaceholder")}
                className="h-8 rounded-md border-[#1E293B] bg-[#090D16] ps-8 text-xs text-foreground"
              />
            </div>

            <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
              {t("showingCount", {
                shown: filteredLogs.length,
                total: logs.length,
              })}
            </span>
          </div>
        </div>

        {/* Status Feedback */}
        {feedback && (
          <div
            role="status"
            className={cn(
              "flex items-center justify-between gap-3 rounded-md border px-4 py-2.5 text-xs",
              feedback.type === "success"
                ? "border-[#10B981]/35 bg-[#10B981]/10 text-[#10B981]"
                : "border-[#EF4444]/35 bg-[#EF4444]/10 text-[#EF4444]"
            )}
          >
            <div className="flex items-center gap-2">
              {feedback.type === "success" && (
                <CheckCircle2 className="size-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label={t("dialog.cancel")}
              className="opacity-75 hover:opacity-100"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="h-28 animate-pulse rounded-md border border-[#1E293B] bg-[#0F1623]"
              />
            ))}
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="flex flex-col items-center justify-center rounded-md border border-[#EF4444]/35 bg-[#0F1623] px-6 py-14 text-center">
            <AlertCircle className="mb-3 size-8 text-[#EF4444]" />
            <p className="text-sm font-semibold text-foreground">
              {t("errorTitle")}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{error}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="mt-4 h-8 gap-1.5 rounded-md border-[#1E293B] bg-[#151E2E] text-xs"
            >
              <RefreshCw className="size-3.5" />
              {t("retry")}
            </Button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && filteredLogs.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-[#1E293B] bg-[#0F1623] px-6 py-14 text-center">
            <Binoculars className="mb-3 size-8 text-muted-foreground/60" />
            <p className="text-sm font-semibold text-foreground">
              {t("emptyTitle")}
            </p>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              {logs.length === 0 ? t("emptyDescription") : t("emptyFiltered")}
            </p>
          </div>
        )}

        {/* Match Logs Feed */}
        {!loading && !error && filteredLogs.length > 0 && (
          <div className="space-y-3">
            {filteredLogs.map((log) => (
              <MatchLogCard
                key={log.id}
                log={log}
                canDelete={isManagement || log.scoutUserId === user?.id}
                deleting={deletingId === log.id}
                onDelete={handleDelete}
                showPlayerLink
              />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
