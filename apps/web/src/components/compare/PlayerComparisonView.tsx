"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  GitCompareArrows,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { SubscriptionLimitBanner } from "@/components/billing/SubscriptionLimitBanner";
import { AppShell } from "@/components/layout/AppShell";
import { PlayerRadarChart } from "@/components/players/PlayerRadarChart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/context/AuthContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { Link, useRouter } from "@/i18n/navigation";
import { apiClient, ApiError } from "@/lib/api-client";
import { extractSubscriptionLimitError } from "@/lib/billing-errors";
import type {
  SubscriptionLimitErrorPayload,
  WorkspaceUsageResponse,
} from "@/types/billing";
import {
  COMPARISON_COLORS,
  formatPer90MetricValue,
  getNumericPercentile,
  getPeerGroup,
  getRatingBadgeClass,
  RADAR_METRIC_KEYS,
  STAT_DEFINITIONS,
  type RadarMetricKey,
} from "@/lib/player-metrics";
import { cn } from "@/lib/utils";
import type {
  PlayerComparisonResponse,
  PlayerListItem,
  PlayerProfile,
  PlayersListResponse,
} from "@/types/players";

const MAX_PLAYERS = 4;

function parseIdsParam(raw: string | null): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(",")) {
    const trimmed = part.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      result.push(trimmed);
      if (result.length >= MAX_PLAYERS) break;
    }
  }
  return result;
}

export function PlayerComparisonView() {
  const locale = useLocale();
  const t = useTranslations("Comparison");
  const { formatMoney } = useCurrency();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { isHydrated, isAuthenticated, activeWorkspaceId } = useAuth();

  const [maxAllowedPlayers, setMaxAllowedPlayers] = React.useState(MAX_PLAYERS);
  const [limitError, setLimitError] =
    React.useState<SubscriptionLimitErrorPayload | null>(null);

  React.useEffect(() => {
    if (!isHydrated || !isAuthenticated || !activeWorkspaceId) return;
    let cancelled = false;
    apiClient
      .get<WorkspaceUsageResponse>("/workspaces/current/usage")
      .then((res) => {
        if (cancelled) return;
        const cap = res.limits.maxComparePlayers;
        setMaxAllowedPlayers(
          typeof cap === "number" && cap >= 2 ? Math.min(cap, MAX_PLAYERS) : MAX_PLAYERS
        );
      })
      .catch(() => {
        // Fallback cleanly to default MAX_PLAYERS
      });
    return () => {
      cancelled = true;
    };
  }, [isHydrated, isAuthenticated, activeWorkspaceId]);

  const urlIds = React.useMemo(
    () => parseIdsParam(searchParams.get("ids")).slice(0, maxAllowedPlayers),
    [searchParams, maxAllowedPlayers]
  );

  const [catalog, setCatalog] = React.useState<PlayerListItem[]>([]);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [reloadNonce, setReloadNonce] = React.useState(0);

  const [comparison, setComparison] =
    React.useState<PlayerComparisonResponse | null>(null);
  const [resolvedKey, setResolvedKey] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  // Load candidate catalog once authenticated so user can dynamically add/swap players
  React.useEffect(() => {
    if (!isHydrated || !isAuthenticated) return;
    let cancelled = false;

    apiClient
      .get<PlayersListResponse>(
        "/players?limit=50&sortBy=scoutIqRating&sortOrder=desc"
      )
      .then((res) => {
        if (!cancelled) {
          setCatalog(res.data);
        }
      })
      .catch(() => {
        // Catalog failure does not block direct URL comparison
      });

    return () => {
      cancelled = true;
    };
  }, [isHydrated, isAuthenticated]);

  const idsKey = urlIds.join(",");
  const requestKey =
    isHydrated && isAuthenticated && urlIds.length >= 2
      ? `${idsKey}:${reloadNonce}`
      : null;

  React.useEffect(() => {
    if (!requestKey) return;
    let cancelled = false;

    apiClient
      .get<PlayerComparisonResponse>(
        `/players/compare?ids=${encodeURIComponent(idsKey)}`
      )
      .then((data) => {
        if (cancelled) return;
        setComparison(data);
        setError(null);
        setResolvedKey(requestKey);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) return;
        const limitPayload = extractSubscriptionLimitError(err);
        if (limitPayload) {
          setLimitError(limitPayload);
          setError(null);
          setComparison(null);
          setResolvedKey(requestKey);
          return;
        }
        setError(err instanceof Error ? err.message : t("errorTitle"));
        setComparison(null);
        setResolvedKey(requestKey);
      });

    return () => {
      cancelled = true;
    };
  }, [requestKey, idsKey, t]);

  const loading = requestKey !== null && resolvedKey !== requestKey;

  const updateUrlIds = React.useCallback(
    (nextIds: string[]) => {
      const cleaned = nextIds.slice(0, MAX_PLAYERS);
      if (cleaned.length === 0) {
        router.replace("/compare");
      } else {
        router.replace(`/compare?ids=${encodeURIComponent(cleaned.join(","))}`);
      }
    },
    [router]
  );

  const handleAddPlayer = (playerId: string) => {
    if (urlIds.includes(playerId) || urlIds.length >= maxAllowedPlayers) return;
    setLimitError(null);
    updateUrlIds([...urlIds, playerId]);
    setSearchTerm("");
  };

  const handleRemovePlayer = (playerId: string) => {
    updateUrlIds(urlIds.filter((id) => id !== playerId));
  };

  const handleReset = () => {
    setSearchTerm("");
    updateUrlIds([]);
  };

  const availableCandidates = React.useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return catalog
      .filter((p) => !urlIds.includes(p.id))
      .filter((p) => {
        if (!q) return true;
        return (
          p.fullName.toLowerCase().includes(q) ||
          p.primaryPosition.toLowerCase().includes(q) ||
          (p.currentClub?.name.toLowerCase().includes(q) ?? false)
        );
      })
      .slice(0, 8);
  }, [catalog, urlIds, searchTerm]);

  const selectedSummaries = React.useMemo(() => {
    const comparedById = new Map<string, PlayerProfile>();
    for (const p of comparison?.players ?? []) {
      comparedById.set(p.id, p);
    }
    const catalogById = new Map<string, PlayerListItem>();
    for (const p of catalog) {
      catalogById.set(p.id, p);
    }
    return urlIds.map((id, idx) => {
      const prof = comparedById.get(id);
      const item = catalogById.get(id);
      return {
        id,
        color: COMPARISON_COLORS[idx % COMPARISON_COLORS.length],
        fullName: prof?.fullName ?? item?.fullName ?? id,
        primaryPosition: prof?.primaryPosition ?? item?.primaryPosition ?? "—",
        clubName: prof?.currentClub?.name ?? item?.currentClub?.name ?? "—",
      };
    });
  }, [urlIds, comparison, catalog]);

  const radarMetricLabels = React.useMemo(() => {
    const map = {} as Record<RadarMetricKey, string>;
    for (const key of RADAR_METRIC_KEYS) {
      map[key] = t(`metrics.${key}`);
    }
    return map;
  }, [t]);

  const comparedPlayers = comparison?.players ?? [];
  const context = comparison?.comparisonContext;
  const hasMixedPositions = (context?.positionsRepresented.length ?? 0) > 1;
  const hasLowSample = context?.hasLowSamplePlayer ?? false;

  const lowSampleNames = comparedPlayers
    .filter((p) => {
      const stat = p.seasonStats[0] ?? p.latestStat;
      return stat ? !stat.sampleSizeSufficient : true;
    })
    .map((p) => p.fullName)
    .join(", ");

  const radarSeries = comparedPlayers.map((player, index) => {
    const activeStat = player.seasonStats[0] ?? player.latestStat;
    return {
      id: player.id,
      name: player.fullName,
      color: COMPARISON_COLORS[index % COMPARISON_COLORS.length],
      percentiles: activeStat?.percentiles ?? null,
    };
  });

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <Link
              href="/players"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-3.5 rtl:rotate-180" />
              {t("backToDatabase")}
            </Link>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {t("title")}
            </h1>
            <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
          </div>

          {urlIds.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleReset}
              className="h-9 gap-1.5 self-start border-border bg-secondary px-3 text-xs sm:self-auto"
            >
              <RotateCcw className="size-3.5" />
              {t("resetSelection")}
            </Button>
          )}
        </div>

        {/* Dynamic Player Selector Panel (up to 4 candidates) */}
        <section className="space-y-4 rounded-xl border border-border bg-card p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                {t("selectorTitle", { count: urlIds.length })}
              </h2>
              <p className="text-xs text-muted-foreground">
                {t("selectorSubtitle")}
              </p>
            </div>

            <div className="relative w-full lg:w-80">
              <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={searchTerm}
                disabled={urlIds.length >= maxAllowedPlayers}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={
                  urlIds.length >= maxAllowedPlayers
                    ? t("maxPlayersReached", { max: maxAllowedPlayers })
                    : t("addPlayerPlaceholder")
                }
                aria-label={t("addPlayerPlaceholder")}
                className="h-9 border-border bg-secondary ps-9 pe-3 text-xs text-foreground"
              />
            </div>
          </div>

          {maxAllowedPlayers < MAX_PLAYERS && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-signal-amber/35 bg-signal-amber/10 px-3.5 py-2 text-xs text-signal-amber">
              <span>
                {t("planCompareCapNotice", { max: maxAllowedPlayers })}
              </span>
              <Link
                href="/billing"
                className="font-semibold underline hover:opacity-85"
              >
                {t("upgradePlanButton")}
              </Link>
            </div>
          )}

          {limitError && (
            <SubscriptionLimitBanner
              limitError={limitError}
              onDismiss={() => setLimitError(null)}
            />
          )}

          {/* Selected Candidate Pills */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {selectedSummaries.map((candidate) => (
              <div
                key={candidate.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-secondary/70 px-3.5 py-2.5"
                style={{ borderInlineStartWidth: 4, borderInlineStartColor: candidate.color }}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-block size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: candidate.color }}
                    />
                    <Link
                      href={`/players/${candidate.id}`}
                      className="truncate text-xs font-semibold text-foreground hover:text-primary"
                    >
                      {candidate.fullName}
                    </Link>
                  </div>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                    {candidate.primaryPosition} · {candidate.clubName}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => handleRemovePlayer(candidate.id)}
                  aria-label={t("removePlayer", { name: candidate.fullName })}
                  className="shrink-0 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </Button>
              </div>
            ))}
          </div>

          {/* Quick-Add Candidate Suggestions */}
          {urlIds.length < maxAllowedPlayers && (
            <div className="space-y-2 border-t border-border pt-3">
              {availableCandidates.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  {t("noSearchResults")}
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {availableCandidates.map((candidate) => (
                    <button
                      key={candidate.id}
                      type="button"
                      onClick={() => handleAddPlayer(candidate.id)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary/50 px-2.5 py-1.5 text-xs text-foreground transition-colors hover:border-primary/50 hover:bg-secondary"
                    >
                      <Plus className="size-3 text-primary" />
                      <span className="font-medium">{candidate.fullName}</span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        ({candidate.primaryPosition})
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Empty State when < 2 players selected */}
        {urlIds.length < 2 && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center">
            <GitCompareArrows className="mb-3 size-9 text-primary/70" />
            <p className="text-base font-semibold text-foreground">
              {t("needMoreTitle")}
            </p>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              {t("needMoreDescription")}
            </p>
          </div>
        )}

        {/* Loading State */}
        {urlIds.length >= 2 && loading && (
          <div className="space-y-4">
            <div className="h-96 animate-pulse rounded-xl border border-border bg-card" />
            <div className="h-64 animate-pulse rounded-xl border border-border bg-card" />
          </div>
        )}

        {/* Error State */}
        {urlIds.length >= 2 && !loading && error && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-signal-crimson/35 bg-card px-6 py-14 text-center">
            <AlertCircle className="mb-3 size-8 text-signal-crimson" />
            <p className="text-sm font-semibold text-foreground">
              {t("errorTitle")}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{error}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="mt-4 h-8 gap-1.5 border-border bg-secondary text-xs"
            >
              <RefreshCw className="size-3.5" />
              {t("retry")}
            </Button>
          </div>
        )}

        {/* Comparison Results */}
        {urlIds.length >= 2 && !loading && !error && comparedPlayers.length >= 2 && (
          <>
            {/* Contextual Comparison Warning Banner (PROJECT.md §13) */}
            {(hasMixedPositions || hasLowSample) && (
              <div
                role="alert"
                className="space-y-2 rounded-xl border border-signal-amber/40 bg-signal-amber/10 px-4 py-3.5 text-xs text-signal-amber"
              >
                <div className="flex items-center gap-2 font-semibold">
                  <AlertTriangle className="size-4 shrink-0" />
                  <span>{t("warningTitle")}</span>
                </div>
                {hasMixedPositions && context && (
                  <p className="ps-6 leading-relaxed text-foreground/90">
                    {t("mixedPositionWarning", {
                      positions: context.positionsRepresented.join(", "),
                    })}
                  </p>
                )}
                {hasLowSample && context && (
                  <p className="ps-6 leading-relaxed text-foreground/90">
                    {t("lowSampleWarning", {
                      threshold: context.minMinutesThreshold,
                      players: lowSampleNames,
                    })}
                  </p>
                )}
              </div>
            )}

            {/* Radar + Side-by-Side Telemetry Matrix */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              {/* Overlaid Radar */}
              <div className="rounded-xl border border-border bg-card p-5 xl:col-span-5">
                <div className="mb-3">
                  <h2 className="text-sm font-semibold text-foreground">
                    {t("radarTitle")}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {t("radarSubtitle")}
                  </p>
                </div>

                <PlayerRadarChart
                  series={radarSeries}
                  metricLabels={radarMetricLabels}
                  emptyMessage={t("errorTitle")}
                  height={390}
                />

                <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
                  {comparedPlayers.map((player, index) => {
                    const color =
                      COMPARISON_COLORS[index % COMPARISON_COLORS.length];
                    const stat = player.seasonStats[0] ?? player.latestStat;
                    return (
                      <div
                        key={player.id}
                        className="flex items-center gap-1.5 rounded-md border border-border bg-secondary/60 px-2.5 py-1 text-[11px]"
                      >
                        <span
                          className="inline-block size-2 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        <span className="font-medium text-foreground">
                          {player.fullName}
                        </span>
                        <span className="font-mono text-muted-foreground">
                          ({player.primaryPosition})
                        </span>
                        {stat && !stat.sampleSizeSufficient && context && (
                          <span className="font-mono text-[10px] text-signal-amber">
                            {t("lowSampleShort", {
                              threshold: context.minMinutesThreshold,
                            })}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Comparison Matrix Table */}
              <div className="overflow-hidden rounded-xl border border-border bg-card xl:col-span-7">
                <div className="border-b border-border px-4 py-3">
                  <h2 className="text-sm font-semibold text-foreground">
                    {t("matrixTitle")}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {t("matrixSubtitle")}
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-secondary/60">
                      <TableRow className="border-border hover:bg-transparent">
                        <TableHead className="min-w-[160px] text-start text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {t("metricColumn")}
                        </TableHead>
                        {comparedPlayers.map((player, idx) => {
                          const color =
                            COMPARISON_COLORS[idx % COMPARISON_COLORS.length];
                          return (
                            <TableHead
                              key={player.id}
                              className="min-w-[130px] text-end text-xs font-semibold text-foreground"
                            >
                              <div className="flex items-center justify-end gap-1.5">
                                <span
                                  className="inline-block size-2 rounded-full"
                                  style={{ backgroundColor: color }}
                                />
                                <Link
                                  href={`/players/${player.id}`}
                                  className="hover:text-primary"
                                >
                                  {player.fullName}
                                </Link>
                              </div>
                            </TableHead>
                          );
                        })}
                      </TableRow>
                    </TableHeader>

                    <TableBody>
                      {/* Club */}
                      <TableRow className="border-border">
                        <TableCell className="text-xs font-medium text-muted-foreground">
                          {t("attributes.club")}
                        </TableCell>
                        {comparedPlayers.map((p) => (
                          <TableCell
                            key={p.id}
                            className="text-end text-xs font-medium text-foreground"
                          >
                            {p.currentClub?.name ?? "—"}
                          </TableCell>
                        ))}
                      </TableRow>

                      {/* Primary Position */}
                      <TableRow className="border-border">
                        <TableCell className="text-xs font-medium text-muted-foreground">
                          {t("attributes.position")}
                        </TableCell>
                        {comparedPlayers.map((p) => (
                          <TableCell key={p.id} className="text-end">
                            <Badge
                              variant="outline"
                              className="border-border bg-secondary font-mono text-[11px]"
                            >
                              {p.primaryPosition}
                            </Badge>
                          </TableCell>
                        ))}
                      </TableRow>

                      {/* Peer Group */}
                      <TableRow className="border-border">
                        <TableCell className="text-xs font-medium text-muted-foreground">
                          {t("attributes.peerGroup")}
                        </TableCell>
                        {comparedPlayers.map((p) => {
                          const stat = p.seasonStats[0] ?? p.latestStat;
                          const pg = getPeerGroup(stat?.percentiles);
                          return (
                            <TableCell
                              key={p.id}
                              className="text-end font-mono text-xs text-muted-foreground"
                            >
                              {pg ?? "—"}
                            </TableCell>
                          );
                        })}
                      </TableRow>

                      {/* Age */}
                      <TableRow className="border-border">
                        <TableCell className="text-xs font-medium text-muted-foreground">
                          {t("attributes.age")}
                        </TableCell>
                        {comparedPlayers.map((p) => (
                          <TableCell
                            key={p.id}
                            className="text-end font-mono text-xs tabular-nums text-foreground"
                          >
                            {p.age ?? "—"}
                          </TableCell>
                        ))}
                      </TableRow>

                      {/* Market Value */}
                      <TableRow className="border-border">
                        <TableCell className="text-xs font-medium text-muted-foreground">
                          {t("attributes.marketValue")}
                        </TableCell>
                        {comparedPlayers.map((p) => (
                          <TableCell
                            key={p.id}
                            className="text-end font-mono text-xs tabular-nums text-foreground"
                          >
                            {p.marketValueEur !== null
                              ? formatMoney(p.marketValueEur, { compact: true })
                              : "—"}
                          </TableCell>
                        ))}
                      </TableRow>

                      {/* Minutes Played */}
                      <TableRow className="border-border">
                        <TableCell className="text-xs font-medium text-muted-foreground">
                          {t("attributes.minutesPlayed")}
                        </TableCell>
                        {comparedPlayers.map((p) => {
                          const mins =
                            p.seasonStats[0]?.rawStats.minutesPlayed ??
                            p.latestStat?.minutesPlayed ??
                            null;
                          const sufficient =
                            p.seasonStats[0]?.sampleSizeSufficient ??
                            p.latestStat?.sampleSizeSufficient ??
                            false;
                          return (
                            <TableCell
                              key={p.id}
                              className={cn(
                                "text-end font-mono text-xs tabular-nums",
                                !sufficient
                                  ? "font-semibold text-signal-amber"
                                  : "text-foreground"
                              )}
                            >
                              {mins !== null ? mins.toLocaleString(locale) : "—"}
                            </TableCell>
                          );
                        })}
                      </TableRow>

                      {/* ScoutIQ Rating */}
                      <TableRow className="border-border bg-secondary/30">
                        <TableCell className="text-xs font-semibold text-foreground">
                          {t("attributes.scoutIqRating")}
                        </TableCell>
                        {comparedPlayers.map((p) => {
                          const rating =
                            p.seasonStats[0]?.scoutIqRating ??
                            p.latestStat?.scoutIqRating ??
                            null;
                          return (
                            <TableCell key={p.id} className="text-end">
                              <span
                                className={cn(
                                  "inline-flex min-w-11 items-center justify-center rounded border px-1.5 py-0.5 font-mono text-xs font-bold tabular-nums",
                                  getRatingBadgeClass(rating)
                                )}
                              >
                                {rating !== null ? rating.toFixed(1) : "—"}
                              </span>
                            </TableCell>
                          );
                        })}
                      </TableRow>

                      {/* Per-90 + Percentile Rows */}
                      {STAT_DEFINITIONS.map((def) => {
                        const rowValues = comparedPlayers.map((p) => {
                          const per90 =
                            p.seasonStats[0]?.per90Metrics ??
                            p.latestStat?.per90Metrics;
                          return per90?.[def.per90Key] ?? null;
                        });
                        const numericValues = rowValues.filter(
                          (v): v is number => v !== null && !Number.isNaN(v)
                        );
                        const bestValue =
                          numericValues.length > 0
                            ? Math.max(...numericValues)
                            : null;

                        return (
                          <TableRow
                            key={def.per90Key}
                            className="border-border hover:bg-secondary/30"
                          >
                            <TableCell className="text-xs font-medium text-foreground">
                              {t(`metrics.${def.per90Key}`)}
                            </TableCell>
                            {comparedPlayers.map((p, idx) => {
                              const val = rowValues[idx];
                              const pct = getNumericPercentile(
                                p.seasonStats[0]?.percentiles ??
                                  p.latestStat?.percentiles,
                                def.per90Key
                              );
                              const isLeader =
                                bestValue !== null &&
                                val !== null &&
                                val === bestValue;

                              return (
                                <TableCell key={p.id} className="text-end">
                                  <div className="flex flex-col items-end gap-0.5">
                                    <span
                                      className={cn(
                                        "font-mono text-xs tabular-nums",
                                        isLeader
                                          ? "font-bold text-signal-emerald"
                                          : "font-medium text-foreground"
                                      )}
                                    >
                                      {formatPer90MetricValue(
                                        val,
                                        def.isPercent
                                      )}
                                    </span>
                                    <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
                                      {pct !== null
                                        ? t("percentileTag", { pct })
                                        : "—"}
                                    </span>
                                  </div>
                                </TableCell>
                              );
                            })}
                          </TableRow>
                        );
                      })}

                      {/* Data Transparency Row */}
                      <TableRow className="border-border">
                        <TableCell className="text-xs font-medium text-muted-foreground">
                          {t("attributes.dataSource")}
                        </TableCell>
                        {comparedPlayers.map((p) => (
                          <TableCell key={p.id} className="text-end">
                            <div className="flex flex-col items-end gap-1">
                              {p.dataTransparency.isSynthetic && (
                                <Badge
                                  variant="outline"
                                  className="gap-1 border-signal-amber/40 bg-signal-amber/10 font-mono text-[9px] text-signal-amber"
                                >
                                  <Sparkles className="size-2.5" />
                                  {t("syntheticBadge")}
                                </Badge>
                              )}
                              <span className="font-mono text-[10px] text-muted-foreground">
                                {p.dataTransparency.dataSource}
                              </span>
                            </div>
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
