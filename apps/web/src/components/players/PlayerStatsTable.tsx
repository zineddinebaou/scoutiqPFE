"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  formatPer90MetricValue,
  formatRawStatValue,
  getNumericPercentile,
  getPeerGroup,
  getPercentileBarColor,
  STAT_DEFINITIONS,
} from "@/lib/player-metrics";
import { cn } from "@/lib/utils";
import type { PlayerSeasonStatDetail } from "@/types/players";

interface PlayerStatsTableProps {
  stat: PlayerSeasonStatDetail | null;
}

const CATEGORY_ORDER = [
  "attacking",
  "progression",
  "defending",
  "duels",
] as const;

export function PlayerStatsTable({ stat }: PlayerStatsTableProps) {
  const locale = useLocale();
  const t = useTranslations("PlayerProfile");

  if (!stat) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
        {t("noSeasonStats")}
      </div>
    );
  }

  const peerGroup = getPeerGroup(stat.percentiles) ?? "—";

  return (
    <div className="space-y-4">
      {/* Volume Context Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-card px-4 py-3">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
            {t("metrics.appearances")}
          </p>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-foreground">
            {stat.rawStats.appearances ?? "—"}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card px-4 py-3">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
            {t("metrics.starts")}
          </p>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-foreground">
            {stat.rawStats.starts ?? "—"}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card px-4 py-3">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
            {t("metrics.minutesPlayed")}
          </p>
          <p className="mt-1 font-mono text-xl font-bold tabular-nums text-foreground">
            {stat.rawStats.minutesPlayed !== null
              ? stat.rawStats.minutesPlayed.toLocaleString(locale)
              : "—"}
          </p>
        </div>
      </div>

      {/* Categorized Breakdown Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold text-foreground">
            {t("statsTitle")}
          </h2>
          <p className="text-xs text-muted-foreground">
            {t("statsSubtitle", { group: peerGroup })} · {stat.season.label} (
            {stat.competition.name})
          </p>
        </div>

        <Table>
          <TableHeader className="bg-secondary/60">
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="text-start text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t("tableHeaders.metric")}
              </TableHead>
              <TableHead className="text-end text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t("tableHeaders.rawTotal")}
              </TableHead>
              <TableHead className="text-end text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t("tableHeaders.per90")}
              </TableHead>
              <TableHead className="w-[220px] text-end text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {t("tableHeaders.percentile")}
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {CATEGORY_ORDER.map((category) => {
              const items = STAT_DEFINITIONS.filter(
                (def) => def.category === category
              );
              return (
                <React.Fragment key={category}>
                  <TableRow className="border-border bg-secondary/40 hover:bg-secondary/40">
                    <TableCell
                      colSpan={4}
                      className="py-2 text-[11px] font-semibold uppercase tracking-wider text-primary"
                    >
                      {t(`categories.${category}`)}
                    </TableCell>
                  </TableRow>
                  {items.map((item) => {
                    const per90Val = stat.per90Metrics?.[item.per90Key];
                    const pct = getNumericPercentile(
                      stat.percentiles,
                      item.per90Key
                    );
                    return (
                      <TableRow
                        key={item.per90Key}
                        className="border-border hover:bg-secondary/30"
                      >
                        <TableCell className="text-xs font-medium text-foreground">
                          {t(`metrics.${item.per90Key}`)}
                        </TableCell>
                        <TableCell className="text-end font-mono text-xs tabular-nums text-muted-foreground">
                          {formatRawStatValue(stat, item.per90Key)}
                        </TableCell>
                        <TableCell className="text-end font-mono text-xs font-semibold tabular-nums text-foreground">
                          {formatPer90MetricValue(per90Val, item.isPercent)}
                        </TableCell>
                        <TableCell className="text-end">
                          <div className="flex items-center justify-end gap-2.5">
                            <div className="h-1.5 w-28 overflow-hidden rounded-full bg-secondary">
                              <div
                                className={cn(
                                  "h-full rounded-full transition-all",
                                  getPercentileBarColor(pct)
                                )}
                                style={{ width: `${pct ?? 0}%` }}
                              />
                            </div>
                            <span className="w-8 text-end font-mono text-xs font-semibold tabular-nums text-foreground">
                              {pct !== null ? pct : "—"}
                            </span>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
