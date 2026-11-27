"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { AlertCircle, AlertTriangle, RefreshCw } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { PlayerMatchLogsSection } from "@/components/players/PlayerMatchLogsSection";
import { PlayerProfileHeader } from "@/components/players/PlayerProfileHeader";
import { PlayerRadarChart } from "@/components/players/PlayerRadarChart";
import { PlayerReportsSection } from "@/components/players/PlayerReportsSection";
import { PlayerScorecardsSection } from "@/components/players/PlayerScorecardsSection";
import { PlayerStatsTable } from "@/components/players/PlayerStatsTable";
import { SimilarPlayersSection } from "@/components/players/SimilarPlayersSection";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context/AuthContext";
import { apiClient, ApiError } from "@/lib/api-client";
import {
  formatPer90MetricValue,
  getNumericPercentile,
  getPeerGroup,
  getPercentileBarColor,
  KEY_OVERVIEW_METRICS,
  RADAR_METRIC_KEYS,
  type RadarMetricKey,
} from "@/lib/player-metrics";
import { cn } from "@/lib/utils";
import type {
  PlayerProfile,
  PlayerScoutingReport,
  SimilarPlayerMatch,
  SimilarPlayersResponse,
  WorkspaceShortlistSummary,
} from "@/types/players";
import type {
  MatchScoutingLogItem,
  MatchScorecardItem,
} from "@/types/scouting";

interface PlayerProfileViewProps {
  playerId: string;
}

interface PipelineSummaryItem {
  id: string;
  playerId: string;
}

export function PlayerProfileView({ playerId }: PlayerProfileViewProps) {
  const t = useTranslations("PlayerProfile");
  const searchParams = useSearchParams();
  const { isHydrated, isAuthenticated, activeWorkspaceId } = useAuth();

  const requestedTab = searchParams.get("tab");
  const initialTab =
    requestedTab === "statistics" ||
    requestedTab === "reports" ||
    requestedTab === "scorecards"
      ? requestedTab
      : "overview";

  const [reloadNonce, setReloadNonce] = React.useState(0);
  const [resolvedKey, setResolvedKey] = React.useState<string | null>(null);
  const [player, setPlayer] = React.useState<PlayerProfile | null>(null);
  const [reports, setReports] = React.useState<PlayerScoutingReport[]>([]);
  const [scorecards, setScorecards] = React.useState<MatchScorecardItem[]>([]);
  const [matchLogs, setMatchLogs] = React.useState<MatchScoutingLogItem[]>([]);
  const [shortlists, setShortlists] = React.useState<
    WorkspaceShortlistSummary[]
  >([]);
  const [similarPlayers, setSimilarPlayers] = React.useState<
    SimilarPlayerMatch[]
  >([]);
  const [inPipeline, setInPipeline] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const requestKey =
    isHydrated && isAuthenticated
      ? `${playerId}:${activeWorkspaceId ?? "none"}:${reloadNonce}`
      : null;

  React.useEffect(() => {
    if (!requestKey) return;
    let cancelled = false;

    const loadProfile = async () => {
      try {
        const [
          profileData,
          reportsData,
          scorecardsData,
          matchLogsData,
          shortlistsData,
          pipelineData,
          similarData,
        ] = await Promise.all([
          apiClient.get<PlayerProfile>(`/players/${playerId}`),
          apiClient
            .get<PlayerScoutingReport[]>(
              `/scouting/reports?playerId=${encodeURIComponent(playerId)}`
            )
            .catch(() => [] as PlayerScoutingReport[]),
          apiClient
            .get<MatchScorecardItem[]>(
              `/scouting/scorecards?playerId=${encodeURIComponent(playerId)}`
            )
            .catch(() => [] as MatchScorecardItem[]),
          apiClient
            .get<MatchScoutingLogItem[]>(
              `/scouting/match-logs?playerId=${encodeURIComponent(playerId)}`
            )
            .catch(() => [] as MatchScoutingLogItem[]),
          apiClient
            .get<WorkspaceShortlistSummary[]>("/scouting/shortlists")
            .catch(() => [] as WorkspaceShortlistSummary[]),
          apiClient
            .get<PipelineSummaryItem[]>("/scouting/pipeline")
            .catch(() => [] as PipelineSummaryItem[]),
          apiClient
            .get<SimilarPlayersResponse>(
              `/players/${encodeURIComponent(playerId)}/similar?limit=5`
            )
            .catch(() => null),
        ]);

        if (cancelled) return;
        setPlayer(profileData);
        setReports(reportsData);
        setScorecards(scorecardsData);
        setMatchLogs(matchLogsData);
        setShortlists(shortlistsData);
        setSimilarPlayers(similarData?.similarPlayers ?? []);
        setInPipeline(
          pipelineData.some((entry) => entry.playerId === profileData.id)
        );
        setError(null);
        setResolvedKey(requestKey);
      } catch (err: unknown) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) return;
        if (err instanceof ApiError && err.status === 404) {
          setError(t("notFound"));
        } else {
          setError(err instanceof Error ? err.message : t("errorTitle"));
        }
        setPlayer(null);
        setResolvedKey(requestKey);
      }
    };

    void loadProfile();

    return () => {
      cancelled = true;
    };
  }, [requestKey, playerId, t]);

  const loading = requestKey !== null && resolvedKey !== requestKey;

  const radarMetricLabels = React.useMemo(() => {
    const map = {} as Record<RadarMetricKey, string>;
    for (const key of RADAR_METRIC_KEYS) {
      map[key] = t(`metrics.${key}`);
    }
    return map;
  }, [t]);

  const activeStat =
    player?.seasonStats.find((s) => s.season.isCurrent) ??
    player?.seasonStats[0] ??
    null;

  const activePercentiles =
    activeStat?.percentiles ?? player?.latestStat?.percentiles ?? null;
  const activePer90 =
    activeStat?.per90Metrics ?? player?.latestStat?.per90Metrics ?? null;
  const peerGroup = getPeerGroup(activePercentiles) ?? "—";
  const minutesPlayed =
    activeStat?.rawStats.minutesPlayed ??
    player?.latestStat?.minutesPlayed ??
    null;
  const sampleSufficient =
    activeStat?.sampleSizeSufficient ??
    player?.latestStat?.sampleSizeSufficient ??
    false;

  const handleReportCreated = (created: PlayerScoutingReport) => {
    setReports((prev) => [created, ...prev]);
  };

  const handleMatchLogCreated = (created: MatchScoutingLogItem) => {
    setMatchLogs((prev) => [created, ...prev]);
  };

  const handleMatchLogDeleted = (id: string) => {
    setMatchLogs((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {loading && (
          <div className="space-y-4">
            <div className="h-44 animate-pulse rounded-xl border border-border bg-card" />
            <div className="h-96 animate-pulse rounded-xl border border-border bg-card" />
          </div>
        )}

        {!loading && error && (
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

        {!loading && !error && player && (
          <>
            <PlayerProfileHeader
              player={player}
              activeStat={activeStat}
              shortlists={shortlists}
              initialInPipeline={inPipeline}
            />

            <Tabs key={initialTab} defaultValue={initialTab} className="space-y-4">
              <TabsList
                variant="line"
                className="w-full justify-start border-b border-border bg-transparent p-0"
              >
                <TabsTrigger
                  value="overview"
                  className="rounded-none px-4 py-2.5 text-xs font-semibold after:bg-primary data-active:text-primary"
                >
                  {t("tabs.overview")}
                </TabsTrigger>
                <TabsTrigger
                  value="statistics"
                  className="rounded-none px-4 py-2.5 text-xs font-semibold after:bg-primary data-active:text-primary"
                >
                  {t("tabs.statistics")}
                </TabsTrigger>
                <TabsTrigger
                  value="reports"
                  className="gap-2 rounded-none px-4 py-2.5 text-xs font-semibold after:bg-primary data-active:text-primary"
                >
                  {t("tabs.reports")}
                  <Badge
                    variant="outline"
                    className="border-border bg-secondary px-1.5 py-0 font-mono text-[10px]"
                  >
                    {reports.length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger
                  value="scorecards"
                  className="gap-2 rounded-none px-4 py-2.5 text-xs font-semibold after:bg-primary data-active:text-primary"
                >
                  {t("tabs.liveScorecards")}
                  <Badge
                    variant="outline"
                    className="border-border bg-secondary px-1.5 py-0 font-mono text-[10px]"
                  >
                    {scorecards.length}
                  </Badge>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-5 pt-1">
                {!sampleSufficient && minutesPlayed !== null && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-signal-amber/35 bg-signal-amber/10 px-4 py-3 text-xs text-signal-amber">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                    <span>
                      {t("lowSampleWarning", { minutes: minutesPlayed })}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  {/* Left: Recharts Positional Percentile Radar */}
                  <div className="rounded-xl border border-border bg-card p-5 lg:col-span-6">
                    <div className="mb-3">
                      <h2 className="text-sm font-semibold text-foreground">
                        {t("radarTitle")}
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        {t("radarSubtitle", {
                          name: player.fullName,
                          group: peerGroup,
                        })}
                      </p>
                    </div>
                    <PlayerRadarChart
                      series={[
                        {
                          id: player.id,
                          name: player.fullName,
                          color: "#10B981",
                          percentiles: activePercentiles,
                        },
                      ]}
                      metricLabels={radarMetricLabels}
                      emptyMessage={t("radarEmpty")}
                      height={370}
                    />
                  </div>

                  {/* Right: Key Per-90 Intelligence Cards */}
                  <div className="rounded-xl border border-border bg-card p-5 lg:col-span-6">
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-semibold text-foreground">
                          {t("keyMetricsTitle")}
                        </h2>
                        <p className="text-xs text-muted-foreground">
                          {activeStat
                            ? t("keyMetricsSubtitle", {
                                season: activeStat.season.label,
                                competition: activeStat.competition.name,
                              })
                            : player.latestStat
                              ? t("keyMetricsSubtitle", {
                                  season: player.latestStat.seasonLabel,
                                  competition: player.latestStat.competitionName,
                                })
                              : t("noSeasonStats")}
                        </p>
                      </div>
                      <Badge
                        variant="outline"
                        className="border-border bg-secondary font-mono text-[11px]"
                      >
                        {peerGroup}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {KEY_OVERVIEW_METRICS.map((metricKey) => {
                        const isPct = metricKey === "aerialWinPct";
                        const rawPer90 = activePer90?.[metricKey];
                        const pct = getNumericPercentile(
                          activePercentiles,
                          metricKey
                        );
                        return (
                          <div
                            key={metricKey}
                            className="space-y-2 rounded-lg border border-border bg-secondary/50 p-3.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-medium text-muted-foreground">
                                {t(`metrics.${metricKey}`)}
                              </span>
                              <span className="font-mono text-[11px] font-semibold text-primary">
                                {pct !== null
                                  ? t("percentileSuffix", { value: pct })
                                  : "—"}
                              </span>
                            </div>
                            <p className="font-mono text-2xl font-bold tabular-nums text-foreground">
                              {formatPer90MetricValue(rawPer90, isPct)}
                            </p>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-background/80">
                              <div
                                className={cn(
                                  "h-full rounded-full transition-all",
                                  getPercentileBarColor(pct)
                                )}
                                style={{ width: `${pct ?? 0}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="statistics" className="pt-1">
                <PlayerStatsTable stat={activeStat} />
              </TabsContent>

              <TabsContent value="reports" className="pt-1">
                <PlayerReportsSection
                  playerId={player.id}
                  playerName={player.fullName}
                  reports={reports}
                  onReportCreated={handleReportCreated}
                />
              </TabsContent>

              <TabsContent value="scorecards" className="pt-1">
                <PlayerScorecardsSection
                  playerId={player.id}
                  playerName={player.fullName}
                  scorecards={scorecards}
                />
              </TabsContent>
            </Tabs>

            <SimilarPlayersSection
              targetPlayerId={player.id}
              targetPlayerName={player.fullName}
              similarPlayers={similarPlayers}
              loading={loading}
            />

            <PlayerMatchLogsSection
              player={player}
              matchLogs={matchLogs}
              onMatchLogCreated={handleMatchLogCreated}
              onMatchLogDeleted={handleMatchLogDeleted}
            />
          </>
        )}
      </div>
    </AppShell>
  );
}
