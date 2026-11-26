"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import {
  AlertCircle,
  Database,
  GitCompareArrows,
  ListChecks,
  RefreshCw,
  Shield,
} from "lucide-react";
import { KpiGrid } from "@/components/dashboard/KpiGrid";
import { PipelineOverview } from "@/components/dashboard/PipelineOverview";
import { PriorityTargetsCard } from "@/components/dashboard/PriorityTargetsCard";
import { RecentActivityCard } from "@/components/dashboard/RecentActivityCard";
import { RecentReportsTable } from "@/components/dashboard/RecentReportsTable";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { Link } from "@/i18n/navigation";
import { apiClient, ApiError } from "@/lib/api-client";
import type { ScoutingDashboardResponse } from "@/types/scouting";

export function DashboardView() {
  const tCommon = useTranslations("Common");
  const t = useTranslations("Dashboard");
  const { isHydrated, isAuthenticated, activeWorkspace, activeWorkspaceId } =
    useAuth();

  const [snapshot, setSnapshot] =
    React.useState<ScoutingDashboardResponse | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = React.useState(0);
  const [resolvedKey, setResolvedKey] = React.useState<string | null>(null);

  const requestKey =
    isHydrated && isAuthenticated && activeWorkspaceId
      ? `${activeWorkspaceId}:${reloadNonce}`
      : null;

  React.useEffect(() => {
    if (!requestKey) {
      return;
    }

    let cancelled = false;

    apiClient
      .get<ScoutingDashboardResponse>("/scouting/dashboard")
      .then((data) => {
        if (cancelled) return;
        setSnapshot(data);
        setError(null);
        setResolvedKey(requestKey);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          return;
        }
        setError(err instanceof Error ? err.message : t("errorTitle"));
        setResolvedKey(requestKey);
      });

    return () => {
      cancelled = true;
    };
  }, [requestKey, t]);

  const loading = requestKey !== null && resolvedKey !== requestKey;

  const hasSyntheticData = Boolean(
    activeWorkspace?.isSynthetic ||
      snapshot?.topPriorityPlayers.some((item) => item.player.isSynthetic) ||
      snapshot?.recentReports.some((item) => item.player.isSynthetic) ||
      (snapshot && snapshot.metrics.totalGlobalPlayersTracked > 0)
  );

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-5">
        {/* Command & Data Provenance Header Bar */}
        <section className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-secondary p-4 xl:flex-row xl:items-center">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
                {t("title")}
              </h1>
              {hasSyntheticData && (
                <Badge
                  variant="outline"
                  className="rounded border-signal-amber/35 bg-signal-amber/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-signal-amber"
                >
                  {tCommon("syntheticDataBadge")}
                </Badge>
              )}
              {activeWorkspace && (
                <Badge
                  variant="outline"
                  className="inline-flex items-center gap-1.5 rounded border-border bg-card px-2 py-0.5 font-mono text-[10px] font-medium text-foreground"
                >
                  <Shield className="size-3 text-primary" />
                  <span>{activeWorkspace.name}</span>
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground sm:text-sm">
              {t("subtitle")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              className="h-8 gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
              render={<Link href="/players" />}
            >
              <Database className="size-3.5" />
              <span>{t("actions.discoverPlayers")}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 rounded-md border-border bg-card px-3 text-xs text-foreground hover:border-border-elevated hover:bg-accent"
              render={<Link href="/shortlists" />}
            >
              <ListChecks className="size-3.5 text-muted-foreground" />
              <span>{t("actions.createShortlist")}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 rounded-md border-border bg-card px-3 text-xs text-foreground hover:border-border-elevated hover:bg-accent"
              render={<Link href="/compare" />}
            >
              <GitCompareArrows className="size-3.5 text-muted-foreground" />
              <span>{t("actions.comparePlayers")}</span>
            </Button>
          </div>
        </section>

        {loading ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-32 animate-pulse rounded-lg border border-border bg-card"
                />
              ))}
            </div>
            <div className="rounded-lg border border-border bg-card p-6 text-center font-mono text-xs text-muted-foreground">
              {t("loading")}
            </div>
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
              onClick={() => {
                setError(null);
                setReloadNonce((n) => n + 1);
              }}
              className="h-8 gap-1.5 border-destructive/40 bg-card text-xs text-foreground"
            >
              <RefreshCw className="size-3.5" />
              <span>{tCommon("retry")}</span>
            </Button>
          </div>
        ) : snapshot ? (
          <>
            <KpiGrid metrics={snapshot.metrics} />

            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
              <div className="flex flex-col gap-5 lg:col-span-8">
                <PipelineOverview stages={snapshot.pipelineBreakdown} />
                <RecentReportsTable reports={snapshot.recentReports} />
              </div>

              <div className="flex flex-col gap-5 lg:col-span-4">
                <PriorityTargetsCard targets={snapshot.topPriorityPlayers} />
                <RecentActivityCard workspaceId={activeWorkspaceId} />
              </div>
            </div>
          </>
        ) : null}
      </div>
    </AppShell>
  );
}
