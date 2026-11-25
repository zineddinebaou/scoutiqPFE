"use client";

import { useTranslations } from "next-intl";
import type { LucideIcon } from "lucide-react";
import {
  ClipboardCheck,
  Database,
  Eye,
  ListChecks,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { AccentTier, DashboardMetrics } from "@/types/scouting";
import { ACCENT_TIER_STYLES } from "./styles";

interface KpiGridProps {
  metrics: DashboardMetrics;
}

interface KpiCardModel {
  key:
    | "playersTracked"
    | "shortlistedTargets"
    | "activeAssignments"
    | "reportsAwaitingReview";
  icon: LucideIcon;
  value: number;
  accentTier: AccentTier;
  progressPercent: number;
  tag: string;
  label: string;
  meta: string;
  hint: string;
}

export function KpiGrid({ metrics }: KpiGridProps) {
  const t = useTranslations("Dashboard");

  const cards: KpiCardModel[] = [
    {
      key: "playersTracked",
      icon: Database,
      value: metrics.totalGlobalPlayersTracked,
      accentTier: "emerald",
      progressPercent: metrics.totalGlobalPlayersTracked > 0 ? 100 : 0,
      tag: t("kpis.playersTracked.tag"),
      label: t("kpis.playersTracked.label"),
      meta: t("kpis.playersTracked.meta"),
      hint: t("kpis.playersTracked.hint"),
    },
    {
      key: "shortlistedTargets",
      icon: ListChecks,
      value: metrics.shortlistedCount,
      accentTier: "cyan",
      progressPercent: Math.min(100, metrics.shortlistedCount * 10),
      tag: t("kpis.shortlistedTargets.tag"),
      label: t("kpis.shortlistedTargets.label"),
      meta: t("kpis.shortlistedTargets.meta", {
        count: metrics.shortlistListsCount,
      }),
      hint: t("kpis.shortlistedTargets.hint", {
        count: metrics.shortlistListsCount,
      }),
    },
    {
      key: "activeAssignments",
      icon: Eye,
      value: metrics.activeAssignmentsCount,
      accentTier: "amber",
      progressPercent: Math.min(100, metrics.activeAssignmentsCount * 10),
      tag: t("kpis.activeAssignments.tag"),
      label: t("kpis.activeAssignments.label"),
      meta: t("kpis.activeAssignments.meta"),
      hint: t("kpis.activeAssignments.hint"),
    },
    {
      key: "reportsAwaitingReview",
      icon: ClipboardCheck,
      value: metrics.reportsCount,
      accentTier:
        metrics.pendingReviewReportsCount > 0 ? "amber" : "emerald",
      progressPercent:
        metrics.reportsCount > 0
          ? Math.round(
              ((metrics.reportsCount - metrics.pendingReviewReportsCount) /
                metrics.reportsCount) *
                100
            )
          : 0,
      tag: t("kpis.reportsAwaitingReview.tag"),
      label: t("kpis.reportsAwaitingReview.label"),
      meta: t("kpis.reportsAwaitingReview.meta", {
        pending: metrics.pendingReviewReportsCount,
      }),
      hint: t("kpis.reportsAwaitingReview.hint", {
        pending: metrics.pendingReviewReportsCount,
      }),
    },
  ];

  return (
    <section
      aria-label={t("kpiSectionAria")}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {cards.map((kpi) => {
        const Icon = kpi.icon;
        const tier = ACCENT_TIER_STYLES[kpi.accentTier];

        return (
          <Card
            key={kpi.key}
            className="rounded-lg border border-border bg-card py-4 ring-0 transition-colors hover:border-border-elevated"
          >
            <CardContent className="flex h-full flex-col justify-between gap-3 px-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                    {kpi.tag}
                  </p>
                  <p className="tabular-metric mt-1 text-3xl leading-none font-bold tracking-tight text-foreground">
                    {kpi.value.toLocaleString()}
                  </p>
                </div>

                <div
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded border border-border bg-secondary",
                    tier.text
                  )}
                >
                  <Icon className="size-4" />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-foreground">
                    {kpi.label}
                  </span>
                  <span
                    className={cn(
                      "tabular-metric shrink-0 font-mono text-[11px] font-semibold",
                      tier.text
                    )}
                  >
                    {kpi.meta}
                  </span>
                </div>

                <Progress
                  value={kpi.progressPercent}
                  aria-label={kpi.label}
                  className={cn(
                    "gap-0 [&_[data-slot=progress-track]]:h-[3px] [&_[data-slot=progress-track]]:bg-secondary",
                    tier.indicator
                  )}
                />

                <p className="truncate text-[11px] text-muted-foreground">
                  {kpi.hint}
                </p>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
}
