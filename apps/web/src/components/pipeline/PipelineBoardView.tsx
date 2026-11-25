"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import {
  AlertCircle,
  CheckCircle2,
  GitPullRequest,
  RefreshCw,
  UserCheck,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/context/AuthContext";
import { Link } from "@/i18n/navigation";
import { apiClient, ApiError } from "@/lib/api-client";
import { getRatingBadgeClass } from "@/lib/player-metrics";
import { cn } from "@/lib/utils";
import type {
  BackendPipelineStage,
  PriorityLevel,
  WorkspacePipelineEntry,
} from "@/types/scouting";

const PIPELINE_STAGES: BackendPipelineStage[] = [
  "IDENTIFIED",
  "INITIAL_REVIEW",
  "SCOUTING",
  "SHORTLISTED",
  "CONTACT",
  "NEGOTIATION",
  "SIGNED",
  "REJECTED",
];

function getStageDotClass(stage: BackendPipelineStage): string {
  switch (stage) {
    case "SIGNED":
      return "bg-signal-emerald";
    case "NEGOTIATION":
    case "CONTACT":
    case "SHORTLISTED":
      return "bg-signal-cyan";
    case "SCOUTING":
    case "INITIAL_REVIEW":
    case "IDENTIFIED":
      return "bg-signal-amber";
    case "REJECTED":
      return "bg-signal-crimson";
  }
}

function getPriorityBadgeClass(priority: PriorityLevel): string {
  switch (priority) {
    case "HIGH":
      return "border-signal-crimson/40 bg-signal-crimson/15 text-signal-crimson";
    case "MEDIUM":
      return "border-signal-cyan/40 bg-signal-cyan/15 text-signal-cyan";
    case "LOW":
      return "border-border bg-secondary text-muted-foreground";
  }
}

export function PipelineBoardView() {
  const t = useTranslations("Pipeline");
  const { isHydrated, isAuthenticated, activeWorkspaceId } = useAuth();

  const [entries, setEntries] = React.useState<WorkspacePipelineEntry[]>([]);
  const [reloadNonce, setReloadNonce] = React.useState(0);
  const [resolvedKey, setResolvedKey] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const requestKey =
    isHydrated && isAuthenticated
      ? `${activeWorkspaceId ?? "none"}:${reloadNonce}`
      : null;

  React.useEffect(() => {
    if (!requestKey) return;
    let cancelled = false;

    apiClient
      .get<WorkspacePipelineEntry[]>("/scouting/pipeline")
      .then((data) => {
        if (cancelled) return;
        setEntries(data);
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

  const groupedByStage = React.useMemo(() => {
    const map = new Map<BackendPipelineStage, WorkspacePipelineEntry[]>();
    for (const stage of PIPELINE_STAGES) {
      map.set(stage, []);
    }
    for (const entry of entries) {
      const bucket = map.get(entry.stage);
      if (bucket) {
        bucket.push(entry);
      }
    }
    return map;
  }, [entries]);

  const handleStageChange = async (
    entry: WorkspacePipelineEntry,
    nextStage: BackendPipelineStage
  ) => {
    if (entry.stage === nextStage || updatingId) return;

    const previousEntries = entries;
    setUpdatingId(entry.id);
    setFeedback(null);

    // Optimistic state update moves the player card to its target column immediately
    setEntries((prev) =>
      prev.map((item) =>
        item.id === entry.id
          ? {
              ...item,
              stage: nextStage,
              stageUpdatedAt: new Date().toISOString(),
            }
          : item
      )
    );

    try {
      const updated = await apiClient.patch<WorkspacePipelineEntry>(
        `/scouting/pipeline/${entry.id}/stage`,
        { stage: nextStage }
      );
      setEntries((prev) =>
        prev.map((item) => (item.id === entry.id ? updated : item))
      );
      setFeedback({
        type: "success",
        text: t("stageUpdated", {
          name: entry.player.fullName,
          stage: t(`stages.${nextStage}`),
        }),
      });
    } catch (err: unknown) {
      setEntries(previousEntries);
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : t("stageUpdateError"),
      });
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {t("title")}
            </h1>
            <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
          </div>

          <Badge
            variant="outline"
            className="self-start border-border bg-card px-3 py-1.5 font-mono text-xs text-foreground sm:self-auto"
          >
            {t("totalTracked", { count: entries.length })}
          </Badge>
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            role="status"
            className={cn(
              "flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-xs",
              feedback.type === "success"
                ? "border-signal-emerald/35 bg-signal-emerald/10 text-signal-emerald"
                : "border-signal-crimson/35 bg-signal-crimson/10 text-signal-crimson"
            )}
          >
            <div className="flex items-center gap-2">
              {feedback.type === "success" && (
                <CheckCircle2 className="size-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label={t("retry")}
              className="opacity-75 hover:opacity-100"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex gap-4 overflow-x-auto pb-4">
            {PIPELINE_STAGES.slice(0, 4).map((stage) => (
              <div
                key={stage}
                className="h-96 w-72 shrink-0 animate-pulse rounded-xl border border-border bg-card"
              />
            ))}
          </div>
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
        {!loading && !error && entries.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center">
            <GitPullRequest className="mb-3 size-9 text-primary/70" />
            <p className="text-base font-semibold text-foreground">
              {t("emptyPipelineTitle")}
            </p>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              {t("emptyPipelineDescription")}
            </p>
            <Link
              href="/players"
              className="mt-4 inline-flex h-8 items-center rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              {t("browsePlayers")}
            </Link>
          </div>
        )}

        {/* Horizontal RTL/LTR-Safe Kanban Board */}
        {!loading && !error && entries.length > 0 && (
          <div className="flex items-start gap-4 overflow-x-auto pb-4">
            {PIPELINE_STAGES.map((stage) => {
              const stageEntries = groupedByStage.get(stage) ?? [];

              return (
                <section
                  key={stage}
                  className="flex w-72 shrink-0 flex-col rounded-xl border border-border bg-secondary/50"
                >
                  {/* Column Header */}
                  <div className="flex items-center justify-between gap-2 border-b border-border px-3.5 py-3">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "inline-block size-2 rounded-full",
                          getStageDotClass(stage)
                        )}
                      />
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                        {t(`stages.${stage}`)}
                      </h2>
                    </div>
                    <Badge
                      variant="outline"
                      className="border-border bg-card px-1.5 py-0 font-mono text-[11px] tabular-nums text-foreground"
                    >
                      {stageEntries.length}
                    </Badge>
                  </div>

                  {/* Column Cards */}
                  <div className="space-y-3 p-3">
                    {stageEntries.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-border/80 bg-background/30 px-3 py-6 text-center text-[11px] text-muted-foreground">
                        {t("emptyStage")}
                      </div>
                    ) : (
                      stageEntries.map((entry) => {
                        const rating =
                          entry.player.seasonStats[0]?.scoutIqRating ?? null;
                        const isUpdating = updatingId === entry.id;

                        return (
                          <article
                            key={entry.id}
                            className="space-y-3 rounded-lg border border-border bg-card p-3.5 shadow-xs transition-colors hover:border-border-elevated"
                          >
                            {/* Top Row: Name + Rating */}
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <Link
                                  href={`/players/${entry.player.id}`}
                                  className="block truncate text-sm font-semibold text-foreground transition-colors hover:text-primary"
                                >
                                  {entry.player.fullName}
                                </Link>
                                <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                                  {entry.player.currentClub?.name ??
                                    t("clubFreeAgent")}
                                </p>
                              </div>

                              <span
                                className={cn(
                                  "inline-flex shrink-0 items-center justify-center rounded border px-1.5 py-0.5 font-mono text-xs font-bold tabular-nums",
                                  getRatingBadgeClass(rating)
                                )}
                              >
                                {rating !== null ? rating.toFixed(1) : "—"}
                              </span>
                            </div>

                            {/* Badges: Position + Priority */}
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge
                                variant="outline"
                                className="border-border bg-secondary font-mono text-[10px]"
                              >
                                {entry.player.primaryPosition}
                              </Badge>
                              <Badge
                                variant="outline"
                                className={cn(
                                  "text-[10px] font-semibold",
                                  getPriorityBadgeClass(entry.priority)
                                )}
                              >
                                {t(`priority.${entry.priority}`)}
                              </Badge>
                            </div>

                            {entry.assignedScout && (
                              <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                <UserCheck className="size-3 shrink-0" />
                                <span className="truncate">
                                  {t("assignedScout", {
                                    name: entry.assignedScout.fullName,
                                  })}
                                </span>
                              </p>
                            )}

                            {entry.notes && (
                              <p className="line-clamp-2 rounded bg-secondary/50 px-2 py-1.5 text-[11px] text-muted-foreground">
                                {entry.notes}
                              </p>
                            )}

                            {/* Stage Move Selector */}
                            <div className="border-t border-border pt-2.5">
                              <Select
                                value={entry.stage}
                                disabled={isUpdating}
                                onValueChange={(value) => {
                                  if (value) {
                                    void handleStageChange(
                                      entry,
                                      value as BackendPipelineStage
                                    );
                                  }
                                }}
                              >
                                <SelectTrigger
                                  aria-label={t("stageLabel")}
                                  className="h-8 w-full border-border bg-secondary text-xs text-foreground"
                                >
                                  <SelectValue className="text-start">
                                    {isUpdating
                                      ? t("updatingStage")
                                      : t(`stages.${entry.stage}`)}
                                  </SelectValue>
                                </SelectTrigger>
                                <SelectContent className="border border-border-elevated bg-popover text-popover-foreground">
                                  {PIPELINE_STAGES.map((optionStage) => (
                                    <SelectItem
                                      key={optionStage}
                                      value={optionStage}
                                      className="text-xs"
                                    >
                                      {t(`stages.${optionStage}`)}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
