"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircle,
  ClipboardList,
  Clock,
  Eye,
  RefreshCw,
  UserCheck,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/context/AuthContext";
import { Link } from "@/i18n/navigation";
import { apiClient, ApiError } from "@/lib/api-client";
import {
  getRatingBadgeClass,
  getRecommendationBadgeClass,
} from "@/lib/player-metrics";
import { cn } from "@/lib/utils";
import type {
  RecommendationType,
  WorkspaceScoutingReport,
} from "@/types/scouting";

type RecommendationFilter = "ALL" | RecommendationType;

const FILTER_OPTIONS: RecommendationFilter[] = [
  "ALL",
  "RECOMMEND",
  "SHORTLIST",
  "WATCH",
  "REJECT",
];

export function ReportsArchiveView() {
  const locale = useLocale();
  const t = useTranslations("Reports");
  const { isHydrated, isAuthenticated, activeWorkspaceId } = useAuth();

  const [reports, setReports] = React.useState<WorkspaceScoutingReport[]>([]);
  const [filter, setFilter] = React.useState<RecommendationFilter>("ALL");
  const [selectedReport, setSelectedReport] =
    React.useState<WorkspaceScoutingReport | null>(null);
  const [reloadNonce, setReloadNonce] = React.useState(0);
  const [resolvedKey, setResolvedKey] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const requestKey =
    isHydrated && isAuthenticated
      ? `${activeWorkspaceId ?? "none"}:${reloadNonce}`
      : null;

  React.useEffect(() => {
    if (!requestKey) return;
    let cancelled = false;

    apiClient
      .get<WorkspaceScoutingReport[]>("/scouting/reports")
      .then((data) => {
        if (cancelled) return;
        setReports(data);
        setError(null);
        setResolvedKey(requestKey);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) return;
        setError(err instanceof Error ? err.message : t("errorTitle"));
        setResolvedKey(requestKey);
      });

    return () => {
      cancelled = true;
    };
  }, [requestKey, t]);

  const loading = requestKey !== null && resolvedKey !== requestKey;

  const filteredReports = React.useMemo(() => {
    if (filter === "ALL") return reports;
    return reports.filter((r) => r.recommendation === filter);
  }, [reports, filter]);

  const countsByRec = React.useMemo(() => {
    const counts: Record<RecommendationFilter, number> = {
      ALL: reports.length,
      RECOMMEND: 0,
      SHORTLIST: 0,
      WATCH: 0,
      REJECT: 0,
    };
    for (const report of reports) {
      counts[report.recommendation] += 1;
    }
    return counts;
  }, [reports]);

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t("title")}
          </h1>
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="me-1 text-xs font-medium text-muted-foreground">
              {t("filterLabel")}:
            </span>
            {FILTER_OPTIONS.map((option) => {
              const active = filter === option;
              return (
                <Button
                  key={option}
                  type="button"
                  variant={active ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilter(option)}
                  className={cn(
                    "h-8 gap-1.5 text-xs",
                    active
                      ? "bg-primary font-semibold text-primary-foreground"
                      : "border-border bg-secondary text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span>{t(`recommendations.${option}`)}</span>
                  <span
                    className={cn(
                      "rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums",
                      active
                        ? "bg-primary-foreground/15 text-primary-foreground"
                        : "bg-background/60 text-muted-foreground"
                    )}
                  >
                    {countsByRec[option]}
                  </span>
                </Button>
              );
            })}
          </div>

          <p className="font-mono text-xs text-muted-foreground">
            {t("showingCount", {
              shown: filteredReports.length,
              total: reports.length,
            })}
          </p>
        </div>

        {/* Loading */}
        {loading && (
          <div className="h-80 animate-pulse rounded-xl border border-border bg-card" />
        )}

        {/* Error */}
        {!loading && error && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-signal-crimson/35 bg-card px-6 py-14 text-center">
            <AlertCircle className="mb-3 size-8 text-signal-crimson" />
            <p className="text-sm font-semibold text-foreground">
              {t("errorTitle")}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{error}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="mt-4 h-8 gap-1.5 border-border bg-secondary text-xs"
            >
              <RefreshCw className="size-3.5" />
              {t("retry")}
            </Button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && filteredReports.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center">
            <ClipboardList className="mb-3 size-9 text-primary/70" />
            <p className="text-base font-semibold text-foreground">
              {t("emptyTitle")}
            </p>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              {t("emptyDescription")}
            </p>
          </div>
        )}

        {/* Reports Table */}
        {!loading && !error && filteredReports.length > 0 && (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-secondary/60">
                  <TableRow className="border-border hover:bg-transparent">
                    <TableHead className="text-start text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {t("tableHeaders.player")}
                    </TableHead>
                    <TableHead className="text-start text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {t("tableHeaders.matchContext")}
                    </TableHead>
                    <TableHead className="text-start text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {t("tableHeaders.author")}
                    </TableHead>
                    <TableHead className="text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {t("tableHeaders.scores")}
                    </TableHead>
                    <TableHead className="text-end text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {t("tableHeaders.overall")}
                    </TableHead>
                    <TableHead className="text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {t("tableHeaders.recommendation")}
                    </TableHead>
                    <TableHead className="text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {t("tableHeaders.status")}
                    </TableHead>
                    <TableHead className="text-end text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {t("tableHeaders.actions")}
                    </TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {filteredReports.map((report) => {
                    const formattedDate = new Intl.DateTimeFormat(locale, {
                      dateStyle: "medium",
                    }).format(new Date(report.createdAt));

                    return (
                      <TableRow
                        key={report.id}
                        className="border-border hover:bg-secondary/30"
                      >
                        <TableCell>
                          <div className="space-y-0.5">
                            <Link
                              href={`/players/${report.player.id}`}
                              className="text-xs font-semibold text-foreground transition-colors hover:text-primary"
                            >
                              {report.player.fullName}
                            </Link>
                            <p className="text-[11px] text-muted-foreground">
                              {report.player.primaryPosition} ·{" "}
                              {report.player.currentClub?.name ??
                                t("clubFreeAgent")}
                            </p>
                          </div>
                        </TableCell>

                        <TableCell className="max-w-xs">
                          <p className="truncate text-xs font-medium text-foreground">
                            {report.matchContext || "—"}
                          </p>
                          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                            <span>{formattedDate}</span>
                            {report.minutesObserved !== null && (
                              <span className="inline-flex items-center gap-1 font-mono">
                                <Clock className="size-3" />
                                {t("minutesObserved", {
                                  minutes: report.minutesObserved,
                                })}
                              </span>
                            )}
                          </div>
                        </TableCell>

                        <TableCell className="text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5">
                            <UserCheck className="size-3.5 text-muted-foreground/70" />
                            {report.author.fullName}
                          </span>
                        </TableCell>

                        <TableCell className="text-center font-mono text-xs tabular-nums text-foreground">
                          {report.technicalRating ?? "—"} /{" "}
                          {report.tacticalRating ?? "—"} /{" "}
                          {report.physicalRating ?? "—"} /{" "}
                          {report.mentalRating ?? "—"}
                        </TableCell>

                        <TableCell className="text-end">
                          <span
                            className={cn(
                              "inline-flex min-w-12 items-center justify-center rounded border px-2 py-0.5 font-mono text-xs font-bold tabular-nums",
                              getRatingBadgeClass(report.overallRating * 10)
                            )}
                          >
                            {report.overallRating.toFixed(1)}
                          </span>
                        </TableCell>

                        <TableCell className="text-center">
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-[11px] font-semibold",
                              getRecommendationBadgeClass(report.recommendation)
                            )}
                          >
                            {t(`recommendations.${report.recommendation}`)}
                          </Badge>
                        </TableCell>

                        <TableCell className="text-center">
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-[10px]",
                              report.isApproved
                                ? "border-signal-emerald/35 bg-signal-emerald/10 text-signal-emerald"
                                : "border-border bg-secondary text-muted-foreground"
                            )}
                          >
                            {report.isApproved ? t("approved") : t("pending")}
                          </Badge>
                        </TableCell>

                        <TableCell className="text-end">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedReport(report)}
                            className="h-7 gap-1.5 border-border bg-secondary px-2.5 text-xs"
                          >
                            <Eye className="size-3.5" />
                            {t("viewNotes")}
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        {/* Full Notes Inspection Dialog */}
        <Dialog
          open={selectedReport !== null}
          onOpenChange={(open) => {
            if (!open) setSelectedReport(null);
          }}
        >
          <DialogContent
            showCloseButton={false}
            className="border border-border-elevated bg-card text-card-foreground sm:max-w-lg"
          >
            {selectedReport && (
              <>
                <DialogHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <DialogTitle className="text-base font-semibold text-foreground">
                        {selectedReport.player.fullName} —{" "}
                        {t("dialog.title")}
                      </DialogTitle>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span>
                          {t("dialog.authorLabel", {
                            author: selectedReport.author.fullName,
                          })}
                        </span>
                        <span>
                          ·{" "}
                          {t("dialog.dateLabel", {
                            date: new Intl.DateTimeFormat(locale, {
                              dateStyle: "medium",
                            }).format(new Date(selectedReport.createdAt)),
                          })}
                        </span>
                      </div>
                    </div>

                    <DialogClose
                      render={
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={t("dialog.close")}
                        />
                      }
                    >
                      <X className="size-4" />
                    </DialogClose>
                  </div>
                </DialogHeader>

                <div className="space-y-4">
                  {/* Ratings Strip */}
                  <div className="grid grid-cols-5 gap-2 rounded-lg border border-border bg-secondary/60 p-3 text-center">
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground">
                        {t("dialog.overallLabel")}
                      </p>
                      <p className="font-mono text-sm font-bold text-primary">
                        {selectedReport.overallRating.toFixed(1)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground">
                        {t("dialog.technical")}
                      </p>
                      <p className="font-mono text-sm font-semibold text-foreground">
                        {selectedReport.technicalRating ?? "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground">
                        {t("dialog.tactical")}
                      </p>
                      <p className="font-mono text-sm font-semibold text-foreground">
                        {selectedReport.tacticalRating ?? "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground">
                        {t("dialog.physical")}
                      </p>
                      <p className="font-mono text-sm font-semibold text-foreground">
                        {selectedReport.physicalRating ?? "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground">
                        {t("dialog.mental")}
                      </p>
                      <p className="font-mono text-sm font-semibold text-foreground">
                        {selectedReport.mentalRating ?? "—"}
                      </p>
                    </div>
                  </div>

                  {/* Strengths & Weaknesses */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-signal-emerald/25 bg-signal-emerald/5 p-3">
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-signal-emerald">
                        {t("dialog.strengths")}
                      </p>
                      <p className="text-xs leading-relaxed text-foreground/90">
                        {selectedReport.strengths || t("dialog.noNotes")}
                      </p>
                    </div>

                    <div className="rounded-lg border border-signal-amber/25 bg-signal-amber/5 p-3">
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-signal-amber">
                        {t("dialog.weaknesses")}
                      </p>
                      <p className="text-xs leading-relaxed text-foreground/90">
                        {selectedReport.weaknesses || t("dialog.noNotes")}
                      </p>
                    </div>
                  </div>

                  {/* Overall Assessment */}
                  <div className="rounded-lg border border-border bg-secondary/40 p-3">
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {t("dialog.assessment")}
                    </p>
                    <p className="text-xs leading-relaxed text-foreground/90">
                      {selectedReport.overallAssessment || t("dialog.noNotes")}
                    </p>
                  </div>
                </div>

                <DialogFooter className="gap-2 border-t border-border bg-transparent px-0 pt-3 pb-0">
                  <Link
                    href={`/players/${selectedReport.player.id}`}
                    className="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    {t("dialog.openProfile")}
                  </Link>
                  <DialogClose
                    render={
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 border-border bg-secondary text-xs"
                      />
                    }
                  >
                    {t("dialog.close")}
                  </DialogClose>
                </DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AppShell>
  );
}
