"use client";

import { useTranslations } from "next-intl";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { PriorityTarget } from "@/types/scouting";
import {
  getPercentileChipClass,
  RECOMMENDATION_BADGE_CLASSES,
} from "./styles";

interface PriorityTargetsCardProps {
  targets: PriorityTarget[];
}

export function PriorityTargetsCard({ targets }: PriorityTargetsCardProps) {
  const tCommon = useTranslations("Common");
  const t = useTranslations("Dashboard");

  return (
    <Card className="rounded-lg border border-border bg-card py-4 ring-0">
      <CardHeader className="px-4 pb-1">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-primary" />
          <CardTitle className="font-heading text-base font-semibold tracking-tight text-foreground">
            {t("priorityTargets.title")}
          </CardTitle>
        </div>
        <CardDescription className="text-xs text-muted-foreground">
          {t("priorityTargets.subtitle")}
        </CardDescription>
        <CardAction>
          <Link
            href="/players"
            className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-signal-cyan hover:underline"
          >
            <span>{tCommon("viewAll")}</span>
            <ArrowUpRight className="size-3.5 rtl:-scale-x-100" />
          </Link>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-2.5 px-4">
        {targets.map((player) => {
          const isLowSample = player.minutesPlayed < 900;

          return (
            <div
              key={player.id}
              className="rounded-md border border-border bg-secondary p-3 transition-colors hover:border-border-elevated hover:bg-accent/50"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate font-heading text-sm font-semibold text-foreground">
                      {player.name}
                    </span>
                    <Badge
                      variant="outline"
                      className="rounded border-signal-cyan/30 bg-signal-cyan/10 px-1.5 py-0 font-mono text-[10px] font-semibold text-signal-cyan"
                    >
                      {player.position}
                    </Badge>
                    <span className="tabular-metric rounded bg-card px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                      {player.age} {tCommon("yearsOldUnit")}
                    </span>
                  </div>

                  <p className="truncate text-xs text-muted-foreground">
                    {player.club} • {t(`priorityTargets.roles.${player.roleKey}`)}
                  </p>
                </div>

                <div className="shrink-0 text-end">
                  <p className="font-mono text-[10px] text-muted-foreground uppercase">
                    {t("priorityTargets.ratingLabel")}
                  </p>
                  <p className="tabular-metric text-lg leading-tight font-bold text-primary">
                    {player.scoutIqRating.toFixed(1)}
                  </p>
                </div>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge
                    variant="outline"
                    className={cn(
                      "tabular-metric rounded px-1.5 py-0 font-mono text-[10px] font-semibold",
                      getPercentileChipClass(player.primaryMetricPercentile)
                    )}
                  >
                    {player.primaryMetricPercentile}
                    {tCommon("percentileSuffix")} •{" "}
                    {t(`priorityTargets.metrics.${player.primaryMetricKey}`)} (
                    {player.primaryMetricValue})
                  </Badge>
                  <Badge
                    variant="outline"
                    className={cn(
                      "tabular-metric rounded px-1.5 py-0 font-mono text-[10px] font-semibold",
                      getPercentileChipClass(player.secondaryMetricPercentile)
                    )}
                  >
                    {player.secondaryMetricPercentile}
                    {tCommon("percentileSuffix")} •{" "}
                    {t(`priorityTargets.metrics.${player.secondaryMetricKey}`)}
                  </Badge>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground">
                  <span className="tabular-metric">
                    {player.minutesPlayed.toLocaleString()}{" "}
                    {tCommon("minutesUnit")}
                  </span>
                  {isLowSample && (
                    <Badge
                      variant="outline"
                      className="rounded border-signal-amber/30 bg-signal-amber/10 px-1.5 py-0 font-mono text-[9px] text-signal-amber"
                    >
                      {t("priorityTargets.lowSampleWarning")}
                    </Badge>
                  )}
                </div>

                <Badge
                  variant="outline"
                  className={cn(
                    "rounded px-2 py-0 font-mono text-[10px] font-semibold",
                    RECOMMENDATION_BADGE_CLASSES[player.recommendation]
                  )}
                >
                  {t(`recommendations.${player.recommendation}`)}
                </Badge>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
