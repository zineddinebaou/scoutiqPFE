"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  GitBranch,
  RefreshCw,
  ShieldAlert,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { Link } from "@/i18n/navigation";
import { apiClient, ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type {
  AnalyticsPipelineStage,
  AnalyticsRecommendationType,
  WorkspaceDepartmentAnalyticsResponse,
} from "@/types/workspaces";

const PIPELINE_STAGE_ORDER: AnalyticsPipelineStage[] = [
  "IDENTIFIED",
  "INITIAL_REVIEW",
  "SCOUTING",
  "SHORTLISTED",
  "CONTACT",
  "NEGOTIATION",
  "SIGNED",
  "REJECTED",
];

const RECOMMENDATION_ORDER: AnalyticsRecommendationType[] = [
  "RECOMMEND",
  "SHORTLIST",
  "WATCH",
  "REJECT",
];

function getStageBarColor(stage: AnalyticsPipelineStage): string {
  switch (stage) {
    case "SIGNED":
      return "bg-[#10B981]";
    case "NEGOTIATION":
    case "CONTACT":
    case "SHORTLISTED":
      return "bg-[#0EA5E9]";
    case "REJECTED":
      return "bg-[#EF4444]";
    default:
      return "bg-[#94A3B8]";
  }
}

function getRecommendationBadgeClass(type: AnalyticsRecommendationType): string {
  switch (type) {
    case "RECOMMEND":
      return "border-[#10B981]/35 bg-[#10B981]/12 text-[#10B981]";
    case "SHORTLIST":
      return "border-[#0EA5E9]/35 bg-[#0EA5E9]/12 text-[#0EA5E9]";
    case "WATCH":
      return "border-[#F59E0B]/35 bg-[#F59E0B]/12 text-[#F59E0B]";
    case "REJECT":
      return "border-[#EF4444]/35 bg-[#EF4444]/12 text-[#EF4444]";
  }
}

function formatMonthLabel(yearMonth: string, locale: string): string {
  const [yearStr, monthStr] = yearMonth.split("-");
  const year = Number(yearStr);
  const monthIndex = Number(monthStr) - 1;
  if (!Number.isFinite(year) || !Number.isFinite(monthIndex)) {
    return yearMonth;
  }
  return new Intl.DateTimeFormat(locale, { month: "short" }).format(
    new Date(Date.UTC(year, monthIndex, 1))
  );
}

export function DepartmentAnalyticsView() {
  const locale = useLocale();
  const t = useTranslations("DepartmentAnalytics");
  const tCommon = useTranslations("Common");
  const { isHydrated, isAuthenticated, activeWorkspace, activeWorkspaceId } =
    useAuth();

  const [data, setData] =
    React.useState<WorkspaceDepartmentAnalyticsResponse | null>(null);
  const [reloadNonce, setReloadNonce] = React.useState(0);
  const [resolvedKey, setResolvedKey] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [forbidden, setForbidden] = React.useState(false);

  const requestKey =
    isHydrated && isAuthenticated
      ? `${activeWorkspaceId ?? "none"}:${reloadNonce}`
      : null;

  React.useEffect(() => {
    if (!requestKey) return;
    let cancelled = false;

    apiClient
      .get<WorkspaceDepartmentAnalyticsResponse>("/workspaces/analytics")
      .then((res) => {
        if (cancelled) return;
        setData(res);
        setForbidden(false);
        setError(null);
        setResolvedKey(requestKey);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) return;
        if (err instanceof ApiError && err.status === 403) {
          setData(null);
          setForbidden(true);
          setError(null);
          setResolvedKey(requestKey);
          return;
        }
        setData(null);
        setForbidden(false);
        setError(err instanceof Error ? err.message : t("errorTitle"));
        setResolvedKey(requestKey);
      });

    return () => {
      cancelled = true;
    };
  }, [requestKey, t]);

  const loading = requestKey !== null && resolvedKey !== requestKey;

  const maxPipelineStageCount = React.useMemo(() => {
    if (!data) return 1;
    const values = PIPELINE_STAGE_ORDER.map(
      (stage) => data.pipelineFunnel[stage] ?? 0
    );
    return Math.max(1, ...values);
  }, [data]);

  const totalPipelinePlayers = React.useMemo(() => {
    if (!data) return 0;
    return PIPELINE_STAGE_ORDER.reduce(
      (sum, stage) => sum + (data.pipelineFunnel[stage] ?? 0),
      0
    );
  }, [data]);

  const maxVelocityCount = React.useMemo(() => {
    if (!data) return 1;
    const values = data.monthlyVelocity.flatMap((m) => [
      m.reportsCount,
      m.completedAssignmentsCount,
    ]);
    return Math.max(1, ...values);
  }, [data]);

  const hasVelocityActivity = React.useMemo(() => {
    if (!data) return false;
    return data.monthlyVelocity.some(
      (m) => m.reportsCount > 0 || m.completedAssignmentsCount > 0
    );
  }, [data]);

  const ratingPillars = React.useMemo(
    () =>
      data
        ? [
            {
              key: "technical" as const,
              value: data.recommendations.avgTechnical,
            },
            {
              key: "tactical" as const,
              value: data.recommendations.avgTactical,
            },
            {
              key: "physical" as const,
              value: data.recommendations.avgPhysical,
            },
            {
              key: "mental" as const,
              value: data.recommendations.avgMental,
            },
          ]
        : [],
    [data]
  );

  const currentRoleLabel = activeWorkspace?.role
    ? tCommon(`roles.${activeWorkspace.role}`)
    : tCommon("roleLabel");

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

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setReloadNonce((n) => n + 1)}
            disabled={loading}
            className="h-9 gap-1.5 self-start rounded-md border-[#1E293B] bg-[#0F1623] px-3 text-xs font-medium text-foreground hover:bg-[#151E2E] sm:self-auto"
          >
            <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
            {t("refresh")}
          </Button>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-24 animate-pulse rounded-md border border-[#1E293B] bg-[#0F1623]"
                />
              ))}
            </div>
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
              <div className="h-72 animate-pulse rounded-md border border-[#1E293B] bg-[#0F1623] xl:col-span-7" />
              <div className="h-72 animate-pulse rounded-md border border-[#1E293B] bg-[#0F1623] xl:col-span-5" />
            </div>
          </div>
        )}

        {/* 403 Forbidden Role State */}
        {!loading && forbidden && (
          <div
            role="alert"
            className="flex flex-col items-start gap-4 rounded-md border border-[#EF4444]/35 bg-[#0F1623] p-6"
          >
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 size-5 shrink-0 text-[#EF4444]" />
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-foreground">
                  {t("forbiddenTitle")}
                </h2>
                <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground">
                  {t("forbiddenDescription", { role: currentRoleLabel })}
                </p>
              </div>
            </div>
            <Link
              href="/"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#1E293B] bg-[#151E2E] px-3 text-xs font-medium text-foreground transition-colors hover:border-[#334155]"
            >
              <ArrowLeft className="size-3.5 rtl:rotate-180" />
              <span>{t("backToDashboard")}</span>
            </Link>
          </div>
        )}

        {/* Error State */}
        {!loading && !forbidden && error && (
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

        {/* Loaded Department Analytics */}
        {!loading && !forbidden && !error && data && (
          <>
            {/* Top KPI Strip */}
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-md border border-[#1E293B] bg-[#0F1623] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    {t("kpi.totalReports")}
                  </span>
                  <FileText className="size-4 text-[#10B981]" />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-foreground">
                  {data.summary.totalReports.toLocaleString(locale)}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {t("kpi.totalReportsHint")}
                </p>
              </div>

              <div className="rounded-md border border-[#1E293B] bg-[#0F1623] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    {t("kpi.completionRate")}
                  </span>
                  <ClipboardCheck className="size-4 text-[#0EA5E9]" />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-foreground">
                  {data.summary.completionRate.toLocaleString(locale)}%
                </p>
                <p className="mt-1 text-[11px] tabular-nums text-muted-foreground">
                  {t("kpi.assignmentsBreakdown", {
                    completed: data.summary.completedAssignments.toLocaleString(
                      locale
                    ),
                    active: data.summary.activeAssignments.toLocaleString(locale),
                  })}
                </p>
              </div>

              <div className="rounded-md border border-[#1E293B] bg-[#0F1623] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    {t("kpi.activePipelineTargets")}
                  </span>
                  <GitBranch className="size-4 text-[#F59E0B]" />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-foreground">
                  {data.summary.activePipelinePlayers.toLocaleString(locale)}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {t("kpi.activePipelineHint")}
                </p>
              </div>

              <div className="rounded-md border border-[#1E293B] bg-[#0F1623] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    {t("kpi.signedPlayers")}
                  </span>
                  <CheckCircle2 className="size-4 text-[#10B981]" />
                </div>
                <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#10B981]">
                  {data.summary.signedPlayers.toLocaleString(locale)}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {t("kpi.signedPlayersHint")}
                </p>
              </div>
            </section>

            {/* Middle Grid: 6-Month Velocity + Pipeline Funnel */}
            <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
              {/* 6-Month Scouting Velocity Chart */}
              <div className="rounded-md border border-[#1E293B] bg-[#0F1623] p-5 xl:col-span-7">
                <div className="mb-4 flex flex-col gap-3 border-b border-[#1E293B] pb-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="size-4 text-[#10B981]" />
                      <h2 className="text-sm font-semibold text-foreground">
                        {t("velocity.title")}
                      </h2>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t("velocity.subtitle")}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2.5 rounded-[2px] bg-[#10B981]" />
                      <span>{t("velocity.reportsLegend")}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2.5 rounded-[2px] bg-[#0EA5E9]" />
                      <span>{t("velocity.completedAssignmentsLegend")}</span>
                    </span>
                  </div>
                </div>

                {!hasVelocityActivity ? (
                  <div className="flex h-52 items-center justify-center rounded-md border border-dashed border-[#1E293B] bg-[#090D16] px-4 text-center text-xs text-muted-foreground">
                    {t("velocity.empty")}
                  </div>
                ) : (
                  /* Chronological chart plot stays dir="ltr" so SVG geometry & time progression stay stable across RTL locales */
                  <div dir="ltr" className="space-y-2">
                    <div className="relative h-52 rounded-md border border-[#1E293B] bg-[#090D16] px-4 pt-5 pb-3">
                      {/* Horizontal Hairline Grid */}
                      <div className="pointer-events-none absolute inset-x-4 top-5 bottom-8 flex flex-col justify-between">
                        {[1, 0.5, 0].map((ratio) => {
                          const tick = Math.round(maxVelocityCount * ratio);
                          return (
                            <div
                              key={ratio}
                              className="flex items-center gap-2"
                            >
                              <span className="w-6 text-end font-mono text-[10px] tabular-nums text-muted-foreground">
                                {tick}
                              </span>
                              <div className="h-px flex-1 bg-[#1E293B]" />
                            </div>
                          );
                        })}
                      </div>

                      {/* 6 Monthly Bar Groups */}
                      <div className="relative z-10 flex h-full items-end gap-2 ps-8">
                        {data.monthlyVelocity.map((point) => {
                          const reportsHeightPct = Math.round(
                            (point.reportsCount / maxVelocityCount) * 100
                          );
                          const completedHeightPct = Math.round(
                            (point.completedAssignmentsCount /
                              maxVelocityCount) *
                              100
                          );
                          const monthLabel = formatMonthLabel(
                            point.month,
                            locale
                          );

                          return (
                            <div
                              key={point.month}
                              title={t("velocity.barSummary", {
                                month: monthLabel,
                                reports: point.reportsCount,
                                completed: point.completedAssignmentsCount,
                              })}
                              className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                            >
                              <div className="flex h-[calc(100%-1.5rem)] w-full items-end justify-center gap-1.5">
                                <div className="flex h-full w-4 flex-col items-center justify-end sm:w-5">
                                  <span className="mb-1 font-mono text-[10px] tabular-nums text-muted-foreground">
                                    {point.reportsCount > 0
                                      ? point.reportsCount
                                      : ""}
                                  </span>
                                  <div
                                    className="w-full rounded-t-[2px] bg-[#10B981] transition-all"
                                    style={{
                                      height: `${Math.max(
                                        point.reportsCount > 0 ? 6 : 2,
                                        reportsHeightPct
                                      )}%`,
                                      opacity: point.reportsCount > 0 ? 1 : 0.2,
                                    }}
                                  />
                                </div>
                                <div className="flex h-full w-4 flex-col items-center justify-end sm:w-5">
                                  <span className="mb-1 font-mono text-[10px] tabular-nums text-muted-foreground">
                                    {point.completedAssignmentsCount > 0
                                      ? point.completedAssignmentsCount
                                      : ""}
                                  </span>
                                  <div
                                    className="w-full rounded-t-[2px] bg-[#0EA5E9] transition-all"
                                    style={{
                                      height: `${Math.max(
                                        point.completedAssignmentsCount > 0
                                          ? 6
                                          : 2,
                                        completedHeightPct
                                      )}%`,
                                      opacity:
                                        point.completedAssignmentsCount > 0
                                          ? 1
                                          : 0.2,
                                    }}
                                  />
                                </div>
                              </div>
                              <span className="font-mono text-[10px] font-medium text-muted-foreground">
                                {monthLabel}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Recruitment Pipeline Funnel */}
              <div className="rounded-md border border-[#1E293B] bg-[#0F1623] p-5 xl:col-span-5">
                <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#1E293B] pb-3">
                  <div className="space-y-0.5">
                    <h2 className="text-sm font-semibold text-foreground">
                      {t("pipelineFunnel.title")}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {t("pipelineFunnel.subtitle")}
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className="rounded-[4px] border-[#1E293B] bg-[#151E2E] font-mono text-[10px] tabular-nums text-foreground"
                  >
                    {t("pipelineFunnel.totalLabel", {
                      count: totalPipelinePlayers.toLocaleString(locale),
                    })}
                  </Badge>
                </div>

                <div className="space-y-2.5">
                  {PIPELINE_STAGE_ORDER.map((stage) => {
                    const count = data.pipelineFunnel[stage] ?? 0;
                    const widthPct = Math.round(
                      (count / maxPipelineStageCount) * 100
                    );
                    return (
                      <div key={stage} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-foreground">
                            {t(`pipelineFunnel.stages.${stage}`)}
                          </span>
                          <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                            {count.toLocaleString(locale)}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-[4px] bg-[#151E2E]">
                          <div
                            className={cn(
                              "h-full rounded-[4px] transition-all",
                              getStageBarColor(stage)
                            )}
                            style={{ width: `${count > 0 ? Math.max(4, widthPct) : 0}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Bottom Grid: Scout & Analyst Productivity + Recommendations */}
            <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
              {/* Scout & Analyst Productivity Table */}
              <div className="rounded-md border border-[#1E293B] bg-[#0F1623] p-5 xl:col-span-7">
                <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#1E293B] pb-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Users className="size-4 text-[#0EA5E9]" />
                      <h2 className="text-sm font-semibold text-foreground">
                        {t("scoutPerformance.title")}
                      </h2>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t("scoutPerformance.subtitle")}
                    </p>
                  </div>
                </div>

                {data.scoutPerformance.length === 0 ? (
                  <p className="rounded-md border border-dashed border-[#1E293B] bg-[#090D16] py-8 text-center text-xs text-muted-foreground">
                    {t("scoutPerformance.empty")}
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-md border border-[#1E293B]">
                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#1E293B] bg-[#090D16] text-start text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                          <th className="px-3 py-2.5 text-start">
                            {t("scoutPerformance.columns.member")}
                          </th>
                          <th className="px-3 py-2.5 text-start">
                            {t("scoutPerformance.columns.role")}
                          </th>
                          <th className="px-3 py-2.5 text-end">
                            {t("scoutPerformance.columns.reportsWritten")}
                          </th>
                          <th className="px-3 py-2.5 text-end">
                            {t("scoutPerformance.columns.assignments")}
                          </th>
                          <th className="min-w-36 px-3 py-2.5 text-end">
                            {t("scoutPerformance.columns.completionRate")}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.scoutPerformance.map((member, index) => (
                          <tr
                            key={member.userId}
                            className={cn(
                              "border-b border-[#1E293B] last:border-b-0 hover:bg-[#151E2E]",
                              index % 2 === 1 && "bg-[#0C121E]"
                            )}
                          >
                            <td className="px-3 py-2.5 font-medium text-foreground">
                              {member.fullName}
                            </td>
                            <td className="px-3 py-2.5">
                              <Badge
                                variant="outline"
                                className="rounded-[4px] border-[#1E293B] bg-[#151E2E] font-mono text-[10px] text-muted-foreground"
                              >
                                {tCommon(`roles.${member.role}`)}
                              </Badge>
                            </td>
                            <td className="px-3 py-2.5 text-end font-mono font-semibold tabular-nums text-foreground">
                              {member.reportsWritten.toLocaleString(locale)}
                            </td>
                            <td className="px-3 py-2.5 text-end font-mono tabular-nums text-muted-foreground">
                              {member.assignmentsCompleted.toLocaleString(
                                locale
                              )}{" "}
                              /{" "}
                              {member.assignmentsTotal.toLocaleString(locale)}
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="flex items-center justify-end gap-2">
                                <div className="h-1.5 w-20 overflow-hidden rounded-[2px] bg-[#151E2E]">
                                  <div
                                    className="h-full rounded-[2px] bg-[#10B981]"
                                    style={{
                                      width: `${Math.min(
                                        100,
                                        Math.max(0, member.completionRate)
                                      )}%`,
                                    }}
                                  />
                                </div>
                                <span className="w-11 text-end font-mono text-[11px] font-semibold tabular-nums text-foreground">
                                  {member.completionRate.toLocaleString(locale)}%
                                </span>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Recommendations & Average Pillar Scores */}
              <div className="rounded-md border border-[#1E293B] bg-[#0F1623] p-5 xl:col-span-5">
                <div className="mb-4 border-b border-[#1E293B] pb-3">
                  <h2 className="text-sm font-semibold text-foreground">
                    {t("recommendations.title")}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {t("recommendations.subtitle")}
                  </p>
                </div>

                <div className="space-y-5">
                  <div className="space-y-2.5">
                    <p className="font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                      {t("recommendations.countsHeading")}
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {RECOMMENDATION_ORDER.map((type) => {
                        const count = data.recommendations.counts[type] ?? 0;
                        return (
                          <div
                            key={type}
                            className="flex items-center justify-between gap-2 rounded-md border border-[#1E293B] bg-[#090D16] px-3 py-2.5"
                          >
                            <Badge
                              variant="outline"
                              className={cn(
                                "rounded-[4px] text-[10px] font-semibold",
                                getRecommendationBadgeClass(type)
                              )}
                            >
                              {t(`recommendations.types.${type}`)}
                            </Badge>
                            <span className="font-mono text-base font-bold tabular-nums text-foreground">
                              {count.toLocaleString(locale)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <p className="font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                      {t("recommendations.scoresHeading")}
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {ratingPillars.map(({ key, value }) => {
                        const barWidth =
                          value !== null
                            ? Math.min(100, Math.max(0, (value / 10) * 100))
                            : 0;
                        return (
                          <div
                            key={key}
                            className="space-y-2 rounded-md border border-[#1E293B] bg-[#090D16] p-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs text-muted-foreground">
                                {t(`recommendations.pillars.${key}`)}
                              </span>
                              <span className="font-mono text-sm font-bold tabular-nums text-foreground">
                                {value !== null ? (
                                  <>
                                    {value.toFixed(1)}
                                    <span className="ms-0.5 text-[10px] font-normal text-muted-foreground">
                                      {t("recommendations.outOfTen")}
                                    </span>
                                  </>
                                ) : (
                                  <span className="text-xs font-normal text-muted-foreground">
                                    {t("recommendations.noRatings")}
                                  </span>
                                )}
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-[2px] bg-[#151E2E]">
                              <div
                                className="h-full rounded-[2px] bg-[#0EA5E9]"
                                style={{ width: `${barWidth}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
