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
import type { TopPriorityPlayerEntry } from "@/types/scouting";
import {
  getPercentileChipClass,
  PRIORITY_BADGE_CLASSES,
} from "./styles";

interface PriorityTargetsCardProps {
  targets: TopPriorityPlayerEntry[];
}

function computeAgeFromIso(iso: string | null): number | null {
  if (!iso) return null;
  const dob = new Date(iso);
  if (Number.isNaN(dob.getTime())) return null;
  const now = new Date();
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const m = now.getUTCMonth() - dob.getUTCMonth();
  if (m < 0 || (m === 0 && now.getUTCDate() < dob.getUTCDate())) {
    age -= 1;
  }
  return age;
}

function extractTopPercentile(
  percentiles: Record<string, number | string> | null | undefined
): number | null {
  if (!percentiles) return null;
  const numericValues = Object.values(percentiles).filter(
    (v): v is number => typeof v === "number"
  );
  if (numericValues.length === 0) return null;
  return Math.max(...numericValues);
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
            href="/shortlists"
            className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-signal-cyan hover:underline"
          >
            <span>{tCommon("viewAll")}</span>
            <ArrowUpRight className="size-3.5 rtl:-scale-x-100" />
          </Link>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-2.5 px-4">
        {targets.length === 0 ? (
          <p className="rounded-md border border-dashed border-border bg-secondary/50 px-3 py-6 text-center text-xs text-muted-foreground">
            {t("priorityTargets.empty")}
          </p>
        ) : (
          targets.map((entry) => {
            const { player } = entry;
            const latestStat = player.seasonStats[0] ?? null;
            const age = computeAgeFromIso(player.dateOfBirth);
            const minutes = latestStat?.minutesPlayed ?? null;
            const isLowSample = minutes === null || minutes < 900;
            const topPercentile = extractTopPercentile(latestStat?.percentiles);

            return (
              <div
                key={`${entry.shortlistId}-${player.id}`}
                className="rounded-md border border-border bg-secondary p-3 transition-colors hover:border-border-elevated hover:bg-accent/50"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate font-heading text-sm font-semibold text-foreground">
                        {player.fullName}
                      </span>
                      <Badge
                        variant="outline"
                        className="rounded border-signal-cyan/30 bg-signal-cyan/10 px-1.5 py-0 font-mono text-[10px] font-semibold text-signal-cyan"
                      >
                        {player.primaryPosition}
                      </Badge>
                      {age !== null && (
                        <span className="tabular-metric rounded bg-card px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                          {age} {tCommon("yearsOldUnit")}
                        </span>
                      )}
                    </div>

                    <p className="truncate text-xs text-muted-foreground">
                      {player.currentClub?.name ?? "—"} • {entry.shortlistName}
                    </p>
                  </div>

                  <div className="shrink-0 text-end">
                    <p className="font-mono text-[10px] text-muted-foreground uppercase">
                      {t("priorityTargets.ratingLabel")}
                    </p>
                    <p className="tabular-metric text-lg leading-tight font-bold text-primary">
                      {latestStat?.scoutIqRating !== null &&
                      latestStat?.scoutIqRating !== undefined
                        ? latestStat.scoutIqRating.toFixed(1)
                        : "—"}
                    </p>
                  </div>
                </div>

                {entry.notes && (
                  <p className="mt-2 line-clamp-1 text-[11px] text-muted-foreground">
                    {entry.notes}
                  </p>
                )}

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground">
                    <span className="tabular-metric">
                      {minutes !== null
                        ? `${minutes.toLocaleString()} ${tCommon("minutesUnit")}`
                        : "—"}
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

                  <div className="flex items-center gap-1.5">
                    {topPercentile !== null && (
                      <Badge
                        variant="outline"
                        className={cn(
                          "tabular-metric rounded px-1.5 py-0 font-mono text-[10px] font-semibold",
                          getPercentileChipClass(topPercentile)
                        )}
                      >
                        {topPercentile}
                        {tCommon("percentileSuffix")}
                      </Badge>
                    )}
                    <Badge
                      variant="outline"
                      className={cn(
                        "rounded px-2 py-0 font-mono text-[10px] font-semibold",
                        PRIORITY_BADGE_CLASSES[entry.priority]
                      )}
                    >
                      {t(`priorityTargets.priorities.${entry.priority}`)}
                    </Badge>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
