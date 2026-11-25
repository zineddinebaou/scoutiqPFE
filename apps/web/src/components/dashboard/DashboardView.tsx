"use client";

import { useTranslations } from "next-intl";
import { Database, GitCompareArrows, Globe2, ListChecks } from "lucide-react";
import { KpiGrid } from "@/components/dashboard/KpiGrid";
import { PipelineOverview } from "@/components/dashboard/PipelineOverview";
import { PriorityTargetsCard } from "@/components/dashboard/PriorityTargetsCard";
import { RecentReportsTable } from "@/components/dashboard/RecentReportsTable";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { ClubDashboardSnapshot } from "@/types/scouting";

interface DashboardViewProps {
  snapshot: ClubDashboardSnapshot;
}

export function DashboardView({ snapshot }: DashboardViewProps) {
  const tCommon = useTranslations("Common");
  const t = useTranslations("Dashboard");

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
              {snapshot.isSynthetic && (
                <Badge
                  variant="outline"
                  className="rounded border-signal-amber/35 bg-signal-amber/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-signal-amber"
                >
                  {tCommon("syntheticDataBadge")}
                </Badge>
              )}
              <Badge
                variant="outline"
                className="inline-flex items-center gap-1.5 rounded border-border bg-card px-2 py-0.5 font-mono text-[10px] font-medium text-muted-foreground"
              >
                <Globe2 className="size-3 text-signal-cyan" />
                <span>{t("marketLabel")}</span>
              </Badge>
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

        {/* 4 Key Metrics Cards */}
        <KpiGrid kpis={snapshot.kpis} />

        {/* Two-Column Analytical Workspace Grid (8 cols left / 4 cols right on desktop) */}
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className="flex flex-col gap-5 lg:col-span-8">
            <PipelineOverview stages={snapshot.pipelineStages} />
            <RecentReportsTable reports={snapshot.recentReports} />
          </div>

          <div className="lg:col-span-4">
            <PriorityTargetsCard targets={snapshot.priorityTargets} />
          </div>
        </div>
      </div>
    </AppShell>
  );
}
