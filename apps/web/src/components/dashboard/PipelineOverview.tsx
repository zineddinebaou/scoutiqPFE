"use client";

import { useTranslations } from "next-intl";
import { ArrowUpRight, GitBranch } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { PipelineStageSummary } from "@/types/scouting";
import { ACCENT_TIER_STYLES } from "./styles";

interface PipelineOverviewProps {
  stages: PipelineStageSummary[];
}

export function PipelineOverview({ stages }: PipelineOverviewProps) {
  const tCommon = useTranslations("Common");
  const t = useTranslations("Dashboard");
  const totalCandidates = stages.reduce((sum, stage) => sum + stage.count, 0);

  return (
    <Card className="rounded-lg border border-border bg-card py-4 ring-0">
      <CardHeader className="px-4 pb-1">
        <div className="flex items-center gap-2">
          <GitBranch className="size-4 text-primary" />
          <CardTitle className="font-heading text-base font-semibold tracking-tight text-foreground">
            {t("pipeline.title")}
          </CardTitle>
        </div>
        <CardDescription className="text-xs text-muted-foreground">
          {t("pipeline.subtitle")}
        </CardDescription>
        <CardAction>
          <Link
            href="/pipeline"
            className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-signal-cyan hover:underline"
          >
            <span>{tCommon("viewAll")}</span>
            <ArrowUpRight className="size-3.5 rtl:-scale-x-100" />
          </Link>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-4 px-4">
        <div className="rounded-md border border-border bg-secondary p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              {t("pipeline.totalCandidates")}
            </span>
            <span className="tabular-metric font-heading text-sm font-bold text-foreground">
              {totalCandidates}
            </span>
          </div>

          <div className="flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-card">
            {stages.map((stage) => {
              const barColor =
                stage.accentTier === "emerald"
                  ? "bg-signal-emerald"
                  : stage.accentTier === "amber"
                    ? "bg-signal-amber"
                    : stage.accentTier === "crimson"
                      ? "bg-signal-crimson"
                      : "bg-signal-cyan";

              return (
                <div
                  key={stage.key}
                  style={{ width: `${stage.sharePercent}%` }}
                  title={`${t(`pipeline.stages.${stage.key}`)}: ${stage.count}`}
                  className={cn("h-full transition-all", barColor)}
                />
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
          {stages.map((stage) => {
            const tier = ACCENT_TIER_STYLES[stage.accentTier];
            const label = t(`pipeline.stages.${stage.key}`);

            return (
              <div
                key={stage.key}
                className="flex flex-col justify-between gap-2 rounded-md border border-border bg-secondary p-3 transition-colors hover:border-border-elevated"
              >
                <div className="flex items-start justify-between gap-1.5">
                  <span className="text-xs leading-tight font-medium text-foreground">
                    {label}
                  </span>
                  <Badge
                    variant="outline"
                    className={cn(
                      "tabular-metric rounded px-1.5 py-0 font-mono text-[10px] font-semibold",
                      tier.border,
                      tier.bgSoft,
                      tier.text
                    )}
                  >
                    {stage.sharePercent}%
                  </Badge>
                </div>

                <div>
                  <p className="tabular-metric text-xl font-bold tracking-tight text-foreground">
                    {stage.count}
                  </p>
                  <p className="tabular-metric mt-0.5 font-mono text-[10px] text-muted-foreground">
                    {t("pipeline.avgRatingLabel")}:{" "}
                    {stage.avgScoutRating !== null
                      ? stage.avgScoutRating.toFixed(1)
                      : "—"}
                  </p>
                </div>

                <Progress
                  value={stage.sharePercent}
                  aria-label={label}
                  className={cn(
                    "gap-0 [&_[data-slot=progress-track]]:h-[3px] [&_[data-slot=progress-track]]:bg-card",
                    tier.indicator
                  )}
                />
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
