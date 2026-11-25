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
import type { DashboardKpi, KpiKey } from "@/types/scouting";
import { ACCENT_TIER_STYLES } from "./styles";

interface KpiGridProps {
  kpis: DashboardKpi[];
}

const KPI_ICONS: Record<KpiKey, LucideIcon> = {
  playersTracked: Database,
  shortlistedTargets: ListChecks,
  activeAssignments: Eye,
  reportsAwaitingReview: ClipboardCheck,
};

export function KpiGrid({ kpis }: KpiGridProps) {
  const t = useTranslations("Dashboard");

  return (
    <section
      aria-label={t("kpiSectionAria")}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {kpis.map((kpi) => {
        const Icon = KPI_ICONS[kpi.key];
        const tier = ACCENT_TIER_STYLES[kpi.accentTier];
        const label = t(`kpis.${kpi.key}.label`);
        const tag = t(`kpis.${kpi.key}.tag`);
        const hint = t(`kpis.${kpi.key}.hint`);
        const delta = t(`kpis.${kpi.key}.delta`, { count: kpi.deltaCount });

        return (
          <Card
            key={kpi.key}
            className="rounded-lg border border-border bg-card py-4 ring-0 transition-colors hover:border-border-elevated"
          >
            <CardContent className="flex h-full flex-col justify-between gap-3 px-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                    {tag}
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
                    {label}
                  </span>
                  <span
                    className={cn(
                      "tabular-metric shrink-0 font-mono text-[11px] font-semibold",
                      tier.text
                    )}
                  >
                    {delta}
                  </span>
                </div>

                <Progress
                  value={kpi.progressPercent}
                  aria-label={label}
                  className={cn(
                    "gap-0 [&_[data-slot=progress-track]]:h-[3px] [&_[data-slot=progress-track]]:bg-secondary",
                    tier.indicator
                  )}
                />

                <p className="truncate text-[11px] text-muted-foreground">
                  {hint}
                </p>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
}
