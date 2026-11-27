"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  FileDown,
  GitCompareArrows,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { SubscriptionLimitBanner } from "@/components/billing/SubscriptionLimitBanner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { Link } from "@/i18n/navigation";
import { apiClient, ApiError } from "@/lib/api-client";
import { extractSubscriptionLimitError } from "@/lib/billing-errors";
import { getRatingBadgeClass } from "@/lib/player-metrics";
import { cn } from "@/lib/utils";
import type { SubscriptionLimitErrorPayload } from "@/types/billing";
import type {
  CreateShortlistPayload,
  PriorityLevel,
  WorkspaceShortlist,
} from "@/types/scouting";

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

export function ShortlistsView() {
  const locale = useLocale();
  const t = useTranslations("Shortlists");
  const { formatMoney } = useCurrency();
  const { isHydrated, isAuthenticated, activeWorkspaceId } = useAuth();

  const [shortlists, setShortlists] = React.useState<WorkspaceShortlist[]>([]);
  const [reloadNonce, setReloadNonce] = React.useState(0);
  const [resolvedKey, setResolvedKey] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const [createOpen, setCreateOpen] = React.useState(false);
  const [nameDraft, setNameDraft] = React.useState("");
  const [descriptionDraft, setDescriptionDraft] = React.useState("");
  const [priorityDraft, setPriorityDraft] =
    React.useState<PriorityLevel>("HIGH");
  const [createBusy, setCreateBusy] = React.useState(false);
  const [dialogError, setDialogError] = React.useState<string | null>(null);
  const [limitError, setLimitError] =
    React.useState<SubscriptionLimitErrorPayload | null>(null);

  const [removingKey, setRemovingKey] = React.useState<string | null>(null);
  const [exportingShortlistId, setExportingShortlistId] = React.useState<
    string | null
  >(null);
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
      .get<WorkspaceShortlist[]>("/scouting/shortlists")
      .then((data) => {
        if (cancelled) return;
        setShortlists(data);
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

  const handleCreateShortlist = async (e: React.FormEvent) => {
    e.preventDefault();
    setDialogError(null);

    const trimmedName = nameDraft.trim();
    if (trimmedName.length < 2) {
      setDialogError(t("dialog.nameMinError"));
      return;
    }

    const payload: CreateShortlistPayload = {
      name: trimmedName,
      description: descriptionDraft.trim() || undefined,
      priority: priorityDraft,
    };

    setCreateBusy(true);
    try {
      await apiClient.post("/scouting/shortlists", payload);
      setCreateOpen(false);
      setNameDraft("");
      setDescriptionDraft("");
      setPriorityDraft("HIGH");
      setFeedback({
        type: "success",
        text: t("dialog.createSuccess", { name: trimmedName }),
      });
      setReloadNonce((n) => n + 1);
    } catch (err: unknown) {
      const limitPayload = extractSubscriptionLimitError(err);
      if (limitPayload) {
        setLimitError(limitPayload);
        setCreateOpen(false);
        return;
      }
      setDialogError(
        err instanceof Error ? err.message : t("dialog.createError")
      );
    } finally {
      setCreateBusy(false);
    }
  };

  const handleRemovePlayer = async (
    shortlist: WorkspaceShortlist,
    playerId: string,
    playerName: string
  ) => {
    const opKey = `${shortlist.id}:${playerId}`;
    if (removingKey) return;

    setRemovingKey(opKey);
    setFeedback(null);

    try {
      await apiClient.delete(
        `/scouting/shortlists/${shortlist.id}/players/${playerId}`
      );
      setShortlists((prev) =>
        prev.map((item) => {
          if (item.id !== shortlist.id) return item;
          const remaining = item.players.filter((p) => p.playerId !== playerId);
          return {
            ...item,
            players: remaining,
            playerCount: remaining.length,
          };
        })
      );
      setFeedback({
        type: "success",
        text: t("removeSuccess", {
          name: playerName,
          shortlist: shortlist.name,
        }),
      });
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : t("removeError"),
      });
    } finally {
      setRemovingKey(null);
    }
  };

  const handleExportCsv = async (shortlist: WorkspaceShortlist) => {
    if (exportingShortlistId) return;
    setExportingShortlistId(shortlist.id);
    setFeedback(null);
    setLimitError(null);

    try {
      const { blob } = await apiClient.getBlob(
        `/scouting/shortlists/${encodeURIComponent(shortlist.id)}/export/csv`,
        { workspaceId: activeWorkspaceId }
      );
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = `scoutiq-shortlist-${shortlist.id}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);

      setFeedback({
        type: "success",
        text: t("exportCsvSuccess", { name: shortlist.name }),
      });
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) return;
      const limitPayload = extractSubscriptionLimitError(err);
      if (limitPayload) {
        setLimitError(limitPayload);
        return;
      }
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : t("exportCsvError"),
      });
    } finally {
      setExportingShortlistId(null);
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

          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger
              render={
                <Button
                  size="sm"
                  className="h-9 gap-1.5 self-start bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 sm:self-auto"
                />
              }
            >
              <Plus className="size-4" />
              {t("createButton")}
            </DialogTrigger>
            <DialogContent
              showCloseButton={false}
              className="border border-border-elevated bg-card text-card-foreground sm:max-w-md"
            >
              <DialogHeader>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <DialogTitle className="text-base font-semibold text-foreground">
                      {t("dialog.title")}
                    </DialogTitle>
                    <DialogDescription className="mt-1 text-xs text-muted-foreground">
                      {t("dialog.description")}
                    </DialogDescription>
                  </div>
                  <DialogClose
                    render={
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t("dialog.cancel")}
                      />
                    }
                  >
                    <X className="size-4" />
                  </DialogClose>
                </div>
              </DialogHeader>

              <form onSubmit={handleCreateShortlist} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="shortlist-name" className="text-xs">
                    {t("dialog.nameLabel")}
                  </Label>
                  <Input
                    id="shortlist-name"
                    required
                    minLength={2}
                    maxLength={120}
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    placeholder={t("dialog.namePlaceholder")}
                    className="h-9 border-border bg-secondary text-xs text-foreground"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="shortlist-priority" className="text-xs">
                    {t("dialog.priorityLabel")}
                  </Label>
                  <Select
                    value={priorityDraft}
                    onValueChange={(value) =>
                      setPriorityDraft(value as PriorityLevel)
                    }
                  >
                    <SelectTrigger
                      id="shortlist-priority"
                      className="h-9 w-full border-border bg-secondary text-xs text-foreground"
                    >
                      <SelectValue>{t(`priority.${priorityDraft}`)}</SelectValue>
                    </SelectTrigger>
                    <SelectContent className="border border-border-elevated bg-popover text-popover-foreground">
                      {(["HIGH", "MEDIUM", "LOW"] as const).map((level) => (
                        <SelectItem
                          key={level}
                          value={level}
                          className="text-xs"
                        >
                          {t(`priority.${level}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="shortlist-description" className="text-xs">
                    {t("dialog.descriptionLabel")}
                  </Label>
                  <Textarea
                    id="shortlist-description"
                    rows={3}
                    maxLength={500}
                    value={descriptionDraft}
                    onChange={(e) => setDescriptionDraft(e.target.value)}
                    placeholder={t("dialog.descriptionPlaceholder")}
                    className="border-border bg-secondary text-xs text-foreground"
                  />
                </div>

                {dialogError && (
                  <p className="rounded-md border border-signal-crimson/35 bg-signal-crimson/10 px-3 py-2 text-xs text-signal-crimson">
                    {dialogError}
                  </p>
                )}

                <DialogFooter className="gap-2 border-t border-border bg-transparent px-0 pt-3 pb-0">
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
                    {t("dialog.cancel")}
                  </DialogClose>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={createBusy}
                    className="h-8 bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                  >
                    {createBusy ? t("dialog.submitting") : t("dialog.submit")}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Status Feedback */}
        {limitError && (
          <SubscriptionLimitBanner
            limitError={limitError}
            onDismiss={() => setLimitError(null)}
          />
        )}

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
              aria-label={t("dialog.cancel")}
              className="opacity-75 hover:opacity-100"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="space-y-4">
            <div className="h-56 animate-pulse rounded-xl border border-border bg-card" />
            <div className="h-56 animate-pulse rounded-xl border border-border bg-card" />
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
        {!loading && !error && shortlists.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center">
            <Bookmark className="mb-3 size-9 text-primary/70" />
            <p className="text-base font-semibold text-foreground">
              {t("emptyTitle")}
            </p>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              {t("emptyDescription")}
            </p>
          </div>
        )}

        {/* Shortlists Cards */}
        {!loading && !error && shortlists.length > 0 && (
          <div className="space-y-5">
            {shortlists.map((shortlist) => {
              const memberIds = shortlist.players.map((entry) => entry.playerId);
              const canCompare =
                memberIds.length >= 2 && memberIds.length <= 4;
              const formattedDate = new Intl.DateTimeFormat(locale, {
                dateStyle: "medium",
              }).format(new Date(shortlist.updatedAt));

              return (
                <section
                  key={shortlist.id}
                  className="overflow-hidden rounded-xl border border-border bg-card"
                >
                  {/* Card Header */}
                  <div className="flex flex-col gap-3 border-b border-border bg-secondary/40 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="text-base font-semibold text-foreground">
                          {shortlist.name}
                        </h2>
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] font-semibold uppercase tracking-wider",
                            getPriorityBadgeClass(shortlist.priority)
                          )}
                        >
                          {t(`priority.${shortlist.priority}`)}
                        </Badge>
                        <Badge
                          variant="outline"
                          className="border-border bg-secondary font-mono text-[11px] text-foreground"
                        >
                          {t("playersCount", { count: shortlist.playerCount })}
                        </Badge>
                      </div>

                      {shortlist.description && (
                        <p className="text-xs text-muted-foreground">
                          {shortlist.description}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                        <span>
                          {t("createdBy", { name: shortlist.createdBy.fullName })}
                        </span>
                        <span>· {t("updatedAt", { date: formattedDate })}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={exportingShortlistId === shortlist.id}
                        onClick={() => handleExportCsv(shortlist)}
                        className="h-8 gap-1.5 rounded-lg border-border bg-secondary px-3 text-xs font-medium text-foreground hover:bg-accent"
                      >
                        {exportingShortlistId === shortlist.id ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <FileDown className="size-3.5" />
                        )}
                        {exportingShortlistId === shortlist.id
                          ? t("exportingCsv")
                          : t("exportCsv")}
                      </Button>

                      {canCompare ? (
                        <Link
                          href={`/compare?ids=${encodeURIComponent(
                            memberIds.join(",")
                          )}`}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                        >
                          <GitCompareArrows className="size-3.5" />
                          {t("comparePlayers")}
                        </Link>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">
                          {t("compareHint")}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Member Players Table */}
                  {shortlist.players.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-2 px-5 py-8 text-center">
                      <p className="text-xs text-muted-foreground">
                        {t("emptyShortlistPlayers")}
                      </p>
                      <Link
                        href="/players"
                        className="text-xs font-medium text-primary hover:underline"
                      >
                        {t("browseDatabase")}
                      </Link>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader className="bg-secondary/30">
                          <TableRow className="border-border hover:bg-transparent">
                            <TableHead className="text-start text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                              {t("tableHeaders.player")}
                            </TableHead>
                            <TableHead className="text-start text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                              {t("tableHeaders.club")}
                            </TableHead>
                            <TableHead className="text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                              {t("tableHeaders.position")}
                            </TableHead>
                            <TableHead className="text-end text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                              {t("tableHeaders.marketValue")}
                            </TableHead>
                            <TableHead className="text-end text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                              {t("tableHeaders.rating")}
                            </TableHead>
                            <TableHead className="text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                              {t("tableHeaders.priority")}
                            </TableHead>
                            <TableHead className="text-start text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                              {t("tableHeaders.notes")}
                            </TableHead>
                            <TableHead className="text-end text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                              {t("tableHeaders.actions")}
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {shortlist.players.map((entry) => {
                            const rating =
                              entry.player.seasonStats[0]?.scoutIqRating ?? null;
                            const isRemoving =
                              removingKey ===
                              `${shortlist.id}:${entry.playerId}`;

                            return (
                              <TableRow
                                key={entry.id}
                                className="border-border hover:bg-secondary/30"
                              >
                                <TableCell className="text-xs font-semibold">
                                  <div className="flex items-center gap-2">
                                    <Link
                                      href={`/players/${entry.player.id}`}
                                      className="text-foreground transition-colors hover:text-primary"
                                    >
                                      {entry.player.fullName}
                                    </Link>
                                    {entry.player.isSynthetic && (
                                      <Badge
                                        variant="outline"
                                        className="gap-1 border-signal-amber/40 bg-signal-amber/10 font-mono text-[9px] text-signal-amber"
                                      >
                                        <Sparkles className="size-2.5" />
                                        {t("syntheticBadge")}
                                      </Badge>
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell className="text-xs text-muted-foreground">
                                  {entry.player.currentClub?.name ??
                                    t("clubFreeAgent")}
                                </TableCell>
                                <TableCell className="text-center">
                                  <Badge
                                    variant="outline"
                                    className="border-border bg-secondary font-mono text-[11px]"
                                  >
                                    {entry.player.primaryPosition}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-end font-mono text-xs tabular-nums text-foreground">
                                  {entry.player.marketValueEur !== null &&
                                  entry.player.marketValueEur !== undefined
                                    ? formatMoney(entry.player.marketValueEur, {
                                        compact: true,
                                      })
                                    : "—"}
                                </TableCell>
                                <TableCell className="text-end">
                                  <span
                                    className={cn(
                                      "inline-flex min-w-10 items-center justify-center rounded border px-1.5 py-0.5 font-mono text-xs font-bold tabular-nums",
                                      getRatingBadgeClass(rating)
                                    )}
                                  >
                                    {rating !== null ? rating.toFixed(1) : "—"}
                                  </span>
                                </TableCell>
                                <TableCell className="text-center">
                                  <Badge
                                    variant="outline"
                                    className={cn(
                                      "text-[10px]",
                                      getPriorityBadgeClass(entry.priority)
                                    )}
                                  >
                                    {t(`priority.${entry.priority}`)}
                                  </Badge>
                                </TableCell>
                                <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                                  {entry.notes || "—"}
                                </TableCell>
                                <TableCell className="text-end">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    disabled={isRemoving}
                                    onClick={() =>
                                      handleRemovePlayer(
                                        shortlist,
                                        entry.playerId,
                                        entry.player.fullName
                                      )
                                    }
                                    className="h-7 gap-1 px-2 text-xs text-signal-crimson hover:bg-signal-crimson/10 hover:text-signal-crimson"
                                  >
                                    <Trash2 className="size-3.5" />
                                    {isRemoving
                                      ? t("removing")
                                      : t("removeButton")}
                                  </Button>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
