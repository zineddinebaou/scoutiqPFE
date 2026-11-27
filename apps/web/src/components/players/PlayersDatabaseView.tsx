"use client";

import * as React from "react";
import type { RowSelectionState, Updater } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  GitCompareArrows,
  ListPlus,
  RefreshCw,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PlayerFiltersBar } from "@/components/players/PlayerFiltersBar";
import { PlayersDataTable } from "@/components/players/PlayersDataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "@/i18n/navigation";
import { apiClient, ApiError } from "@/lib/api-client";
import type {
  PlayerFiltersState,
  PlayersListResponse,
  WorkspaceShortlistSummary,
} from "@/types/players";

const INITIAL_FILTERS: PlayerFiltersState = {
  search: "",
  position: "ALL",
  scope: "ALL",
  contractStatus: "ALL",
  maxAge: "",
  minMinutes: "",
  sortBy: "scoutIqRating",
  sortOrder: "desc",
};

const PAGE_SIZE = 10;

export function PlayersDatabaseView() {
  const tCommon = useTranslations("Common");
  const t = useTranslations("Players");
  const router = useRouter();
  const { isHydrated, isAuthenticated, activeWorkspaceId } = useAuth();

  const [filters, setFilters] = React.useState<PlayerFiltersState>(INITIAL_FILTERS);
  const [page, setPage] = React.useState(1);
  const [reloadNonce, setReloadNonce] = React.useState(0);

  const [response, setResponse] = React.useState<PlayersListResponse | null>(
    null
  );
  const [resolvedKey, setResolvedKey] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({});
  const [shortlists, setShortlists] = React.useState<
    WorkspaceShortlistSummary[]
  >([]);
  const [shortlistBusy, setShortlistBusy] = React.useState(false);
  const [shortlistFeedback, setShortlistFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const queryString = React.useMemo(() => {
    const params = new URLSearchParams();
    if (filters.search.trim()) params.set("search", filters.search.trim());
    if (filters.position !== "ALL") params.set("position", filters.position);
    if (filters.scope !== "ALL") params.set("scope", filters.scope);
    if (filters.contractStatus !== "ALL") {
      params.set("contractStatus", filters.contractStatus);
    }
    if (filters.maxAge) params.set("maxAge", filters.maxAge);
    if (filters.minMinutes) params.set("minMinutes", filters.minMinutes);
    params.set("sortBy", filters.sortBy);
    params.set("sortOrder", filters.sortOrder);
    params.set("page", String(page));
    params.set("limit", String(PAGE_SIZE));
    return params.toString();
  }, [filters, page]);

  const requestKey =
    isHydrated && isAuthenticated
      ? `${queryString}:${reloadNonce}`
      : null;

  React.useEffect(() => {
    if (!requestKey) return;
    let cancelled = false;

    apiClient
      .get<PlayersListResponse>(`/players?${queryString}`)
      .then((data) => {
        if (cancelled) return;
        setResponse(data);
        setError(null);
        setResolvedKey(requestKey);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) return;
        setError(err instanceof Error ? err.message : t("errorTitle"));
        setResolvedKey(requestKey);
      });

    return () => {
      cancelled = true;
    };
  }, [requestKey, queryString, t]);

  React.useEffect(() => {
    if (!isHydrated || !isAuthenticated || !activeWorkspaceId) return;
    let cancelled = false;

    apiClient
      .get<WorkspaceShortlistSummary[]>("/scouting/shortlists")
      .then((list) => {
        if (!cancelled) {
          setShortlists(list);
        }
      })
      .catch(() => {
        // Non-blocking: shortlist dropdown handles empty state gracefully
      });

    return () => {
      cancelled = true;
    };
  }, [isHydrated, isAuthenticated, activeWorkspaceId]);

  const loading = requestKey !== null && resolvedKey !== requestKey;
  const players = response?.data ?? [];
  const meta = response?.meta ?? {
    total: 0,
    page,
    limit: PAGE_SIZE,
    totalPages: 1,
  };

  const hasActiveFilters =
    filters.search.trim().length > 0 ||
    filters.position !== "ALL" ||
    filters.scope !== "ALL" ||
    filters.contractStatus !== "ALL" ||
    filters.maxAge !== "" ||
    filters.minMinutes !== "" ||
    filters.sortBy !== "scoutIqRating";

  const handleFilterChange = (patch: Partial<PlayerFiltersState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setPage(1);
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setPage(1);
  };

  const handleRowSelectionChange = (updater: Updater<RowSelectionState>) => {
    setShortlistFeedback(null);
    setRowSelection((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      const keys = Object.keys(next);
      if (keys.length <= 4) {
        return next;
      }
      const capped: RowSelectionState = {};
      for (const k of keys.slice(0, 4)) {
        capped[k] = true;
      }
      return capped;
    });
  };

  const selectedIds = React.useMemo(
    () => Object.keys(rowSelection).filter((id) => rowSelection[id]),
    [rowSelection]
  );

  const canCompare = selectedIds.length >= 2 && selectedIds.length <= 4;

  const handleCompareSelected = () => {
    if (!canCompare) return;
    router.push(`/compare?ids=${encodeURIComponent(selectedIds.join(","))}`);
  };

  const handleAddToShortlist = async (shortlist: WorkspaceShortlistSummary) => {
    if (selectedIds.length === 0 || shortlistBusy) return;
    setShortlistBusy(true);
    setShortlistFeedback(null);

    try {
      const results = await Promise.allSettled(
        selectedIds.map((playerId) =>
          apiClient.post(`/scouting/shortlists/${shortlist.id}/players`, {
            playerId,
            priority: "MEDIUM",
          })
        )
      );

      let added = 0;
      let conflicts = 0;
      let failures = 0;

      for (const res of results) {
        if (res.status === "fulfilled") {
          added += 1;
        } else if (res.reason instanceof ApiError && res.reason.status === 409) {
          conflicts += 1;
        } else {
          failures += 1;
        }
      }

      if (added > 0) {
        setShortlistFeedback({
          type: "success",
          text: t("selection.shortlistResult", {
            added,
            name: shortlist.name,
          }),
        });
        const refreshed = await apiClient
          .get<WorkspaceShortlistSummary[]>("/scouting/shortlists")
          .catch(() => null);
        if (refreshed) setShortlists(refreshed);
      } else if (conflicts > 0 && failures === 0) {
        setShortlistFeedback({
          type: "success",
          text: t("selection.shortlistAlready", { name: shortlist.name }),
        });
      } else {
        setShortlistFeedback({
          type: "error",
          text: t("selection.shortlistError"),
        });
      }
    } finally {
      setShortlistBusy(false);
    }
  };

  const hasSyntheticRecords = players.some(
    (p) => p.dataTransparency.isSynthetic
  );

  const rangeFrom = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const rangeTo = Math.min(meta.total, meta.page * meta.limit);

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-4">
        {/* Page Header */}
        <section className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-secondary p-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Database className="size-5 text-primary" />
              <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
                {t("title")}
              </h1>
              {hasSyntheticRecords && (
                <Badge
                  variant="outline"
                  className="rounded border-signal-amber/35 bg-signal-amber/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-signal-amber"
                >
                  {tCommon("syntheticDataBadge")}
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground sm:text-sm">
              {t("subtitle")}
            </p>
          </div>

          <Badge
            variant="outline"
            className="tabular-metric w-fit rounded-md border-border bg-card px-3 py-1 font-mono text-xs font-semibold text-foreground"
          >
            {t("totalIndexed", { count: meta.total })}
          </Badge>
        </section>

        {/* Filters Bar */}
        <PlayerFiltersBar
          filters={filters}
          onChange={handleFilterChange}
          onReset={handleResetFilters}
          hasActiveFilters={hasActiveFilters}
        />

        {/* Selection Action Bar (shown when 1..4 players selected) */}
        {selectedIds.length > 0 && (
          <section className="flex flex-col justify-between gap-3 rounded-lg border border-primary/40 bg-card px-4 py-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge
                variant="outline"
                className="tabular-metric rounded border-primary/40 bg-primary/15 px-2 py-0.5 font-mono text-xs font-semibold text-primary"
              >
                {t("selection.selectedCount", { count: selectedIds.length })}
              </Badge>
              {!canCompare && (
                <span className="text-xs text-muted-foreground">
                  {t("selection.compareHint")}
                </span>
              )}
              {shortlistFeedback && (
                <span
                  className={
                    shortlistFeedback.type === "success"
                      ? "inline-flex items-center gap-1 text-xs text-primary"
                      : "inline-flex items-center gap-1 text-xs text-destructive"
                  }
                >
                  <CheckCircle2 className="size-3.5" />
                  {shortlistFeedback.text}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                disabled={!canCompare}
                onClick={handleCompareSelected}
                className="h-8 gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-45"
              >
                <GitCompareArrows className="size-3.5" />
                <span>
                  {t("selection.compareSelected", {
                    count: selectedIds.length,
                  })}
                </span>
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={shortlistBusy}
                      className="h-8 gap-1.5 rounded-md border-border bg-secondary px-3 text-xs text-foreground hover:border-border-elevated hover:bg-accent"
                    />
                  }
                >
                  <ListPlus className="size-3.5 text-signal-cyan" />
                  <span>
                    {shortlistBusy
                      ? t("selection.shortlistAdding")
                      : t("selection.addToShortlist")}
                  </span>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-60 border border-border-elevated bg-popover text-popover-foreground"
                >
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
                      {t("selection.addToShortlist")}
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {shortlists.length === 0 ? (
                      <DropdownMenuItem disabled className="text-xs">
                        {t("selection.noShortlists")}
                      </DropdownMenuItem>
                    ) : (
                      shortlists.map((sl) => (
                        <DropdownMenuItem
                          key={sl.id}
                          onClick={() => void handleAddToShortlist(sl)}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="truncate font-medium">{sl.name}</span>
                          <span className="tabular-metric font-mono text-[10px] text-muted-foreground">
                            {sl.playerCount}
                          </span>
                        </DropdownMenuItem>
                      ))
                    )}
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setRowSelection({});
                  setShortlistFeedback(null);
                }}
                className="h-8 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
                <span>{t("selection.clear")}</span>
              </Button>
            </div>
          </section>
        )}

        {/* Data Area: Loading / Error / Empty / Table */}
        {loading ? (
          <div className="space-y-2 rounded-lg border border-border bg-card p-4">
            <p className="font-mono text-xs text-muted-foreground">
              {t("loading")}
            </p>
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-10 animate-pulse rounded bg-secondary"
              />
            ))}
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-col items-start justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-4 sm:flex-row sm:items-center"
          >
            <div className="flex items-center gap-2.5 text-xs text-destructive">
              <AlertCircle className="size-4 shrink-0" />
              <div>
                <p className="font-semibold">{t("errorTitle")}</p>
                <p className="opacity-85">{error}</p>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="h-8 gap-1.5 border-destructive/40 bg-card text-xs text-foreground"
            >
              <RefreshCw className="size-3.5" />
              <span>{tCommon("retry")}</span>
            </Button>
          </div>
        ) : players.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-card p-10 text-center">
            <Database className="size-8 text-muted-foreground" />
            <div className="space-y-1">
              <p className="font-heading text-base font-semibold text-foreground">
                {t("emptyTitle")}
              </p>
              <p className="max-w-md text-xs text-muted-foreground">
                {t("emptyDescription")}
              </p>
            </div>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResetFilters}
                className="mt-1 h-8 rounded-md border-border bg-secondary text-xs"
              >
                {t("filters.reset")}
              </Button>
            )}
          </div>
        ) : (
          <>
            <PlayersDataTable
              data={players}
              rowSelection={rowSelection}
              onRowSelectionChange={handleRowSelectionChange}
            />

            {/* Server-Side Pagination Footer */}
            <div className="flex flex-col items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 sm:flex-row">
              <p className="tabular-metric text-xs text-muted-foreground">
                {t("pagination.showingRange", {
                  from: rangeFrom,
                  to: rangeTo,
                  total: meta.total,
                })}
              </p>

              <div className="flex items-center gap-2">
                <span className="tabular-metric font-mono text-xs text-muted-foreground">
                  {t("pagination.pageOf", {
                    page: meta.page,
                    totalPages: meta.totalPages,
                  })}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={meta.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-8 gap-1 rounded-md border-border bg-secondary px-2.5 text-xs text-foreground hover:bg-accent disabled:opacity-45"
                >
                  <ChevronLeft className="size-3.5 rtl:rotate-180" />
                  <span>{t("pagination.previous")}</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={meta.page >= meta.totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(meta.totalPages, p + 1))
                  }
                  className="h-8 gap-1 rounded-md border-border bg-secondary px-2.5 text-xs text-foreground hover:bg-accent disabled:opacity-45"
                >
                  <span>{t("pagination.next")}</span>
                  <ChevronRight className="size-3.5 rtl:rotate-180" />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
