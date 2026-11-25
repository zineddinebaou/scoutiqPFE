"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { ArrowUpRight, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { RecentScoutingReport } from "@/types/scouting";
import {
  RECOMMENDATION_BADGE_CLASSES,
  REPORT_STATUS_BADGE_CLASSES,
} from "./styles";

interface RecentReportsTableProps {
  reports: RecentScoutingReport[];
}

type StatusFilter = "all" | "pending" | "approved";

export function RecentReportsTable({ reports }: RecentReportsTableProps) {
  const tCommon = useTranslations("Common");
  const t = useTranslations("Dashboard");
  const [filter, setFilter] = React.useState<StatusFilter>("all");

  const filteredReports = React.useMemo(() => {
    if (filter === "pending") {
      return reports.filter((r) => r.status === "Pending Review");
    }
    if (filter === "approved") {
      return reports.filter((r) => r.status === "Approved");
    }
    return reports;
  }, [reports, filter]);

  const filterOptions: { key: StatusFilter; label: string; count: number }[] = [
    {
      key: "all",
      label: t("recentReports.filters.all"),
      count: reports.length,
    },
    {
      key: "pending",
      label: t("recentReports.filters.pending"),
      count: reports.filter((r) => r.status === "Pending Review").length,
    },
    {
      key: "approved",
      label: t("recentReports.filters.approved"),
      count: reports.filter((r) => r.status === "Approved").length,
    },
  ];

  return (
    <Card className="rounded-lg border border-border bg-card py-4 ring-0">
      <CardHeader className="px-4 pb-2">
        <div className="flex items-center gap-2">
          <FileText className="size-4 text-signal-cyan" />
          <CardTitle className="font-heading text-base font-semibold tracking-tight text-foreground">
            {t("recentReports.title")}
          </CardTitle>
        </div>
        <CardDescription className="text-xs text-muted-foreground">
          {t("recentReports.subtitle")}
        </CardDescription>
        <CardAction className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded border border-border bg-secondary p-0.5 font-mono text-[11px]">
            {filterOptions.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setFilter(opt.key)}
                className={cn(
                  "rounded px-2 py-0.5 transition-colors",
                  filter === opt.key
                    ? "bg-accent font-semibold text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {opt.label}{" "}
                <span className="tabular-metric opacity-75">({opt.count})</span>
              </button>
            ))}
          </div>
          <Link
            href="/reports"
            className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-signal-cyan hover:underline"
          >
            <span>{tCommon("viewAll")}</span>
            <ArrowUpRight className="size-3.5 rtl:-scale-x-100" />
          </Link>
        </CardAction>
      </CardHeader>

      <CardContent className="px-0">
        <Table>
          <TableHeader>
            <TableRow className="border-b border-border hover:bg-transparent">
              <TableHead className="h-8 ps-4 text-start font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                {t("recentReports.columns.player")}
              </TableHead>
              <TableHead className="h-8 text-start font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                {t("recentReports.columns.position")}
              </TableHead>
              <TableHead className="h-8 text-start font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                {t("recentReports.columns.scout")}
              </TableHead>
              <TableHead className="h-8 text-end font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                {t("recentReports.columns.observed")}
              </TableHead>
              <TableHead className="h-8 text-end font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                {t("recentReports.columns.rating")}
              </TableHead>
              <TableHead className="h-8 text-start font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                {t("recentReports.columns.recommendation")}
              </TableHead>
              <TableHead className="h-8 pe-4 text-start font-mono text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                {t("recentReports.columns.status")}
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {filteredReports.map((report, index) => {
              const statusStyle = REPORT_STATUS_BADGE_CLASSES[report.status];
              return (
                <TableRow
                  key={report.id}
                  className={cn(
                    "h-10 border-b border-border/60 text-[13px] transition-colors hover:bg-accent/70",
                    index % 2 === 1 && "bg-surface-table-alt/70"
                  )}
                >
                  <TableCell className="ps-4 py-2">
                    <div className="flex flex-col">
                      <span className="font-semibold text-foreground">
                        {report.playerName}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {report.matchContext} •{" "}
                        <span className="tabular-metric font-mono">
                          {report.reportDate}
                        </span>
                      </span>
                    </div>
                  </TableCell>

                  <TableCell className="py-2">
                    <Badge
                      variant="outline"
                      className="rounded border-border bg-secondary px-1.5 py-0 font-mono text-[10px] font-semibold text-foreground"
                    >
                      {report.position}
                    </Badge>
                  </TableCell>

                  <TableCell className="py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full border border-border bg-secondary font-mono text-[10px] font-semibold text-primary">
                        {report.scoutInitials}
                      </span>
                      <span className="text-xs text-foreground">
                        {report.scoutName}
                      </span>
                    </div>
                  </TableCell>

                  <TableCell className="tabular-metric py-2 text-end font-mono text-xs text-muted-foreground">
                    {report.minutesObserved}&apos;
                  </TableCell>

                  <TableCell className="tabular-metric py-2 text-end font-heading text-sm font-bold text-foreground">
                    {report.overallRating.toFixed(1)}
                  </TableCell>

                  <TableCell className="py-2">
                    <Badge
                      variant="outline"
                      className={cn(
                        "rounded px-2 py-0 font-mono text-[10px] font-semibold",
                        RECOMMENDATION_BADGE_CLASSES[report.recommendation]
                      )}
                    >
                      {t(`recommendations.${report.recommendation}`)}
                    </Badge>
                  </TableCell>

                  <TableCell className="pe-4 py-2">
                    <Badge
                      variant="outline"
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded px-2 py-0 font-mono text-[10px] font-semibold",
                        statusStyle.badge
                      )}
                    >
                      <span
                        className={cn("size-1.5 rounded-full", statusStyle.dot)}
                      />
                      {t(`reportStatuses.${report.status}`)}
                    </Badge>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
