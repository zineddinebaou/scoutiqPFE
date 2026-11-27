"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertTriangle,
  ArrowLeft,
  BookmarkPlus,
  CheckCircle2,
  FileDown,
  GitCompareArrows,
  GitPullRequest,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { Link } from "@/i18n/navigation";
import { apiClient, ApiError } from "@/lib/api-client";
import { extractSubscriptionLimitError } from "@/lib/billing-errors";
import { getContractStatus } from "@/lib/contract-status";
import { getPeerGroup, getRatingBadgeClass } from "@/lib/player-metrics";
import { cn } from "@/lib/utils";
import type {
  SubscriptionLimitErrorPayload,
  WorkspaceUsageResponse,
} from "@/types/billing";
import type {
  PlayerProfile,
  PlayerSeasonStatDetail,
  WorkspaceShortlistSummary,
} from "@/types/players";
import type { PriorityLevel } from "@/types/scouting";

interface PlayerProfileHeaderProps {
  player: PlayerProfile;
  activeStat: PlayerSeasonStatDetail | null;
  shortlists: WorkspaceShortlistSummary[];
  initialInPipeline: boolean;
}

const KNOWN_NATIONALITIES = new Set([
  "Algeria",
  "Tunisia",
  "Morocco",
  "Mali",
  "Ivory Coast",
  "Senegal",
]);

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function PlayerProfileHeader({
  player,
  activeStat,
  shortlists,
  initialInPipeline,
}: PlayerProfileHeaderProps) {
  const locale = useLocale();
  const t = useTranslations("PlayerProfile");
  const tPlayers = useTranslations("Players");
  const tComparison = useTranslations("Comparison");
  const { formatMoney } = useCurrency();
  const { activeWorkspaceId } = useAuth();

  const [addedToPipeline, setAddedToPipeline] = React.useState(false);
  const inPipeline = initialInPipeline || addedToPipeline;
  const [pipelineBusy, setPipelineBusy] = React.useState(false);
  const [exportingPdf, setExportingPdf] = React.useState(false);

  const [shortlistDialogOpen, setShortlistDialogOpen] = React.useState(false);
  const [selectedShortlistId, setSelectedShortlistId] = React.useState("");
  const activeShortlistId = selectedShortlistId || shortlists[0]?.id || "";
  const [selectedPriority, setSelectedPriority] =
    React.useState<PriorityLevel>("HIGH");
  const [shortlistNotes, setShortlistNotes] = React.useState("");
  const [shortlistBusy, setShortlistBusy] = React.useState(false);

  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [limitError, setLimitError] =
    React.useState<SubscriptionLimitErrorPayload | null>(null);
  const [canExportPdf, setCanExportPdf] = React.useState(true);

  React.useEffect(() => {
    if (!activeWorkspaceId) return;
    let cancelled = false;
    apiClient
      .get<WorkspaceUsageResponse>("/workspaces/current/usage")
      .then((res) => {
        if (!cancelled) {
          setCanExportPdf(res.usage.canExportPdf);
        }
      })
      .catch(() => {
        // Keep optimistic default; backend still enforces Export PDF strictly
      });
    return () => {
      cancelled = true;
    };
  }, [activeWorkspaceId]);

  const rating = activeStat?.scoutIqRating ?? player.latestStat?.scoutIqRating ?? null;
  const minutesPlayed =
    activeStat?.rawStats.minutesPlayed ?? player.latestStat?.minutesPlayed ?? null;
  const appearances =
    activeStat?.rawStats.appearances ?? player.latestStat?.appearances ?? null;
  const starts =
    activeStat?.rawStats.starts ?? player.latestStat?.starts ?? null;
  const sampleSufficient =
    activeStat?.sampleSizeSufficient ??
    player.latestStat?.sampleSizeSufficient ??
    false;
  const peerGroup = getPeerGroup(
    activeStat?.percentiles ?? player.latestStat?.percentiles
  );

  const nationalityLabel = KNOWN_NATIONALITIES.has(player.nationality)
    ? tPlayers(`nationalities.${player.nationality}`)
    : player.nationality;

  const footKey = player.preferredFoot ?? "UNKNOWN";
  const confidencePct =
    player.dataTransparency.dataConfidence !== null
      ? Math.round(player.dataTransparency.dataConfidence * 100)
      : null;

  const formattedContract = player.contractExpiresAt
    ? new Intl.DateTimeFormat(locale, {
        year: "numeric",
        month: "short",
      }).format(new Date(player.contractExpiresAt))
    : null;

  const handleAddToPipeline = async () => {
    if (pipelineBusy || inPipeline) return;
    setPipelineBusy(true);
    setFeedback(null);
    try {
      await apiClient.post("/scouting/pipeline", {
        playerId: player.id,
        stage: "IDENTIFIED",
        priority: "MEDIUM",
      });
      setAddedToPipeline(true);
      setFeedback({
        type: "success",
        text: t("pipelineSuccess", { name: player.fullName }),
      });
    } catch (err: unknown) {
      const limitPayload = extractSubscriptionLimitError(err);
      if (limitPayload) {
        setShortlistDialogOpen(false);
        setLimitError(limitPayload);
        return;
      }
      if (err instanceof ApiError && err.status === 409) {
        setAddedToPipeline(true);
        setFeedback({
          type: "error",
          text: t("pipelineConflict", { name: player.fullName }),
        });
      } else {
        setFeedback({
          type: "error",
          text: t("pipelineError"),
        });
      }
    } finally {
      setPipelineBusy(false);
    }
  };

  const handleAddToShortlist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShortlistId || shortlistBusy) return;
    const target = shortlists.find((s) => s.id === activeShortlistId);
    setShortlistBusy(true);
    setFeedback(null);

    try {
      await apiClient.post(
        `/scouting/shortlists/${activeShortlistId}/players`,
        {
          playerId: player.id,
          priority: selectedPriority,
          notes: shortlistNotes.trim() || undefined,
        }
      );
      setShortlistDialogOpen(false);
      setShortlistNotes("");
      setFeedback({
        type: "success",
        text: t("shortlistSuccess", {
          name: player.fullName,
          shortlist: target?.name ?? "",
        }),
      });
    } catch (err: unknown) {
      const limitPayload = extractSubscriptionLimitError(err);
      if (limitPayload) {
        setShortlistDialogOpen(false);
        setLimitError(limitPayload);
        return;
      }
      if (err instanceof ApiError && err.status === 409) {
        setShortlistDialogOpen(false);
        setFeedback({
          type: "error",
          text: t("shortlistConflict", {
            name: player.fullName,
            shortlist: target?.name ?? "",
          }),
        });
      } else {
        setFeedback({
          type: "error",
          text: t("shortlistError"),
        });
      }
    } finally {
      setShortlistBusy(false);
    }
  };

  const handleExportPdf = async () => {
    if (exportingPdf) return;
    setExportingPdf(true);
    setFeedback(null);
    setLimitError(null);

    try {
      const { blob } = await apiClient.getBlob(
        `/players/${encodeURIComponent(player.id)}/export/pdf`,
        { workspaceId: activeWorkspaceId }
      );
      const safePlayerName = player.fullName
        .trim()
        .replace(/[\\/:*?"<>|]+/g, "");
      const objectUrl = URL.createObjectURL(blob);
      const downloadLink = document.createElement("a");
      downloadLink.href = objectUrl;
      downloadLink.download = `scoutiq-dossier-${safePlayerName || player.id}.pdf`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);

      setFeedback({
        type: "success",
        text: t("exportPdfSuccess", { name: player.fullName }),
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
        text: t("exportPdfError"),
      });
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/players"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5 rtl:rotate-180" />
          {t("backToDatabase")}
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant="outline"
            className={cn(
              "font-mono text-[10px] font-semibold uppercase tracking-wider",
              player.scope === "CLUB_PRIVATE" || Boolean(player.workspaceId)
                ? "border-signal-emerald/40 bg-signal-emerald/10 text-signal-emerald"
                : "border-signal-cyan/40 bg-signal-cyan/10 text-signal-cyan"
            )}
          >
            {player.scope === "CLUB_PRIVATE" || Boolean(player.workspaceId)
              ? t("dataTransparency.clubPrivateBadge")
              : t("dataTransparency.globalCatalogBadge")}
          </Badge>
          {player.dataTransparency.isSynthetic ? (
            <Badge
              variant="outline"
              className="gap-1 border-signal-amber/40 bg-signal-amber/10 font-mono text-[10px] font-semibold uppercase tracking-wider text-signal-amber"
            >
              <Sparkles className="size-3" />
              {t("dataTransparency.syntheticBadge")}
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="gap-1 border-signal-emerald/40 bg-signal-emerald/10 font-mono text-[10px] font-semibold uppercase tracking-wider text-signal-emerald"
            >
              <ShieldCheck className="size-3" />
              {t("dataTransparency.verifiedBadge")}
            </Badge>
          )}
          <span className="font-mono text-[11px] text-muted-foreground">
            {t("dataTransparency.sourceLabel", {
              source: player.dataTransparency.dataSource,
            })}
          </span>
          {confidencePct !== null && (
            <span className="font-mono text-[11px] text-muted-foreground">
              · {t("dataTransparency.confidenceLabel", { pct: confidencePct })}
            </span>
          )}
        </div>
      </div>

      {/* Main Identity & Quick Actions Card */}
      <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          {/* Left: Avatar + Name + Metadata */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex size-16 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 font-mono text-xl font-bold text-primary">
              {getInitials(player.fullName)}
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-foreground">
                  {player.fullName}
                </h1>
                <Badge
                  variant="outline"
                  className="border-primary/40 bg-primary/10 font-mono text-xs font-semibold text-primary"
                >
                  {player.primaryPosition}
                </Badge>
                {player.secondaryPositions.map((pos) => (
                  <Badge
                    key={pos}
                    variant="outline"
                    className="border-border bg-secondary font-mono text-[11px] text-muted-foreground"
                  >
                    {pos}
                  </Badge>
                ))}
                {!sampleSufficient && (
                  <Badge
                    variant="outline"
                    className="gap-1 border-signal-amber/40 bg-signal-amber/10 text-[11px] text-signal-amber"
                  >
                    <AlertTriangle className="size-3" />
                    {t("dataTransparency.lowSampleBadge")}
                  </Badge>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">
                  {player.currentClub?.name ?? t("clubFreeAgent")}
                </span>
                {player.currentClub?.competition && (
                  <span>{player.currentClub.competition.name}</span>
                )}
                <span>· {nationalityLabel}</span>
                {formattedContract && (
                  <span>· {t("contractUntil", { date: formattedContract })}</span>
                )}
                {(() => {
                  const contractStatus = getContractStatus(
                    player.contractExpiresAt
                  );
                  if (contractStatus === "FREE_AGENT") {
                    return (
                      <Badge
                        variant="outline"
                        className="rounded border-signal-emerald/40 bg-signal-emerald/12 px-1.5 py-0 font-mono text-[10px] font-semibold text-signal-emerald"
                      >
                        {tPlayers("contractBadges.FREE_AGENT")}
                      </Badge>
                    );
                  }
                  if (contractStatus === "EXPIRING_6M") {
                    return (
                      <Badge
                        variant="outline"
                        className="rounded border-signal-amber/40 bg-signal-amber/12 px-1.5 py-0 font-mono text-[10px] font-semibold text-signal-amber"
                      >
                        {tPlayers("contractBadges.EXPIRING_6M")}
                      </Badge>
                    );
                  }
                  return null;
                })()}
              </div>

              <div className="grid grid-cols-2 gap-x-6 gap-y-2 pt-2 sm:grid-cols-4">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    {tComparison("attributes.age")}
                  </p>
                  <p className="font-mono text-sm font-semibold tabular-nums text-foreground">
                    {player.age !== null
                      ? t("ageYears", { age: player.age })
                      : t("ageUnknown")}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    {t("preferredFootLabel")}
                  </p>
                  <p className="text-sm font-semibold text-foreground">
                    {t(`foot.${footKey}`)}
                    {player.heightCm !== null
                      ? ` · ${t("heightValue", { cm: player.heightCm })}`
                      : ""}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    {t("minutesPlayed")}
                  </p>
                  <p className="font-mono text-sm font-semibold tabular-nums text-foreground">
                    {minutesPlayed !== null
                      ? minutesPlayed.toLocaleString(locale)
                      : "—"}
                    {appearances !== null && starts !== null && (
                      <span className="ms-1.5 text-xs font-normal text-muted-foreground">
                        {t("appearancesStarts", { appearances, starts })}
                      </span>
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    {t("marketValue")}
                  </p>
                  <p className="font-mono text-sm font-semibold tabular-nums text-foreground">
                    {player.marketValueEur !== null
                      ? formatMoney(player.marketValueEur, { compact: true })
                      : "—"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: ScoutIQ Rating + Workspace Action Buttons */}
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center xl:flex-col xl:items-end">
            <div className="flex items-center gap-3 rounded-lg border border-border bg-secondary/70 px-4 py-2.5">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  {t("scoutIqRating")}
                </p>
                {peerGroup && (
                  <p className="font-mono text-[10px] text-muted-foreground">
                    {t("peerGroupLabel", { group: peerGroup })}
                  </p>
                )}
              </div>
              <span
                className={cn(
                  "inline-flex min-w-12 items-center justify-center rounded-md border px-2.5 py-1 font-mono text-xl font-bold tabular-nums",
                  getRatingBadgeClass(rating)
                )}
              >
                {rating !== null ? rating.toFixed(1) : "—"}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Dialog
                open={shortlistDialogOpen}
                onOpenChange={setShortlistDialogOpen}
              >
                <DialogTrigger
                  render={
                    <Button
                      variant="default"
                      size="sm"
                      className="h-9 gap-1.5 bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                    />
                  }
                >
                  <BookmarkPlus className="size-3.5" />
                  {t("addToShortlist")}
                </DialogTrigger>
                <DialogContent
                  showCloseButton={false}
                  className="border border-border-elevated bg-card text-card-foreground sm:max-w-md"
                >
                  <DialogHeader>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <DialogTitle className="text-base font-semibold text-foreground">
                          {t("shortlistDialogTitle", { name: player.fullName })}
                        </DialogTitle>
                        <DialogDescription className="mt-1 text-xs text-muted-foreground">
                          {t("shortlistDialogDescription")}
                        </DialogDescription>
                      </div>
                      <DialogClose
                        render={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={t("cancel")}
                          />
                        }
                      >
                        <X className="size-4" />
                      </DialogClose>
                    </div>
                  </DialogHeader>

                  {shortlists.length === 0 ? (
                    <p className="rounded-md border border-dashed border-border bg-secondary/40 p-4 text-center text-xs text-muted-foreground">
                      {t("noShortlists")}
                    </p>
                  ) : (
                    <form onSubmit={handleAddToShortlist} className="space-y-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="shortlist-select" className="text-xs">
                          {t("selectShortlistLabel")}
                        </Label>
                        <Select
                          value={activeShortlistId}
                          onValueChange={(value) =>
                            setSelectedShortlistId(String(value))
                          }
                        >
                          <SelectTrigger
                            id="shortlist-select"
                            className="h-9 w-full border-border bg-secondary text-xs text-foreground"
                          >
                            <SelectValue placeholder={t("selectShortlistPlaceholder")}>
                              {shortlists.find((s) => s.id === activeShortlistId)
                                ?.name ?? t("selectShortlistPlaceholder")}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent className="border border-border-elevated bg-popover text-popover-foreground">
                            {shortlists.map((s) => (
                              <SelectItem key={s.id} value={s.id} className="text-xs">
                                {s.name} ({s.playerCount})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="priority-select" className="text-xs">
                          {t("priorityLabel")}
                        </Label>
                        <Select
                          value={selectedPriority}
                          onValueChange={(value) =>
                            setSelectedPriority(value as PriorityLevel)
                          }
                        >
                          <SelectTrigger
                            id="priority-select"
                            className="h-9 w-full border-border bg-secondary text-xs text-foreground"
                          >
                            <SelectValue>
                              {t(`priority.${selectedPriority}`)}
                            </SelectValue>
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
                        <Label htmlFor="shortlist-notes" className="text-xs">
                          {t("notesLabel")}
                        </Label>
                        <Textarea
                          id="shortlist-notes"
                          rows={3}
                          value={shortlistNotes}
                          onChange={(e) => setShortlistNotes(e.target.value)}
                          placeholder={t("notesPlaceholder")}
                          className="border-border bg-secondary text-xs text-foreground"
                        />
                      </div>

                      <DialogFooter className="gap-2 bg-transparent border-t border-border px-0 pt-3 pb-0">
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
                          {t("cancel")}
                        </DialogClose>
                        <Button
                          type="submit"
                          size="sm"
                          disabled={shortlistBusy || !activeShortlistId}
                          className="h-8 bg-primary text-xs font-medium text-primary-foreground hover:bg-primary/90"
                        >
                          {shortlistBusy
                            ? t("submitting")
                            : t("confirmAddShortlist")}
                        </Button>
                      </DialogFooter>
                    </form>
                  )}
                </DialogContent>
              </Dialog>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={pipelineBusy || inPipeline}
                onClick={handleAddToPipeline}
                className={cn(
                  "h-9 gap-1.5 border-border bg-secondary px-3 text-xs",
                  inPipeline &&
                    "border-signal-emerald/40 bg-signal-emerald/15 text-signal-emerald"
                )}
              >
                {inPipeline ? (
                  <>
                    <CheckCircle2 className="size-3.5" />
                    {t("addedToPipeline")}
                  </>
                ) : (
                  <>
                    <GitPullRequest className="size-3.5" />
                    {t("addToPipeline")}
                  </>
                )}
              </Button>

              <Link
                href={`/compare?ids=${encodeURIComponent(player.id)}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-secondary px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent"
              >
                <GitCompareArrows className="size-3.5" />
                {t("comparePlayer")}
              </Link>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={exportingPdf || !canExportPdf}
                title={!canExportPdf ? t("exportPdfStarterHint") : undefined}
                onClick={handleExportPdf}
                className={cn(
                  "h-9 gap-1.5 border-border bg-secondary px-3 text-xs font-medium text-foreground hover:bg-accent",
                  !canExportPdf && "cursor-not-allowed opacity-70"
                )}
              >
                {exportingPdf ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : !canExportPdf ? (
                  <Lock className="size-3.5 text-[#F59E0B]" />
                ) : (
                  <FileDown className="size-3.5" />
                )}
                <span>
                  {exportingPdf
                    ? t("exportPdfDownloading")
                    : t("exportPdfDossier")}
                </span>
                {!canExportPdf && (
                  <Badge
                    variant="outline"
                    className="ms-1 rounded border-[#F59E0B]/40 bg-[#F59E0B]/15 px-1.5 py-0 font-mono text-[9px] font-semibold text-[#F59E0B]"
                  >
                    {t("exportPdfProBadge")}
                  </Badge>
                )}
              </Button>
            </div>
          </div>
        </div>

        {limitError && (
          <div className="mt-4">
            <SubscriptionLimitBanner
              limitError={limitError}
              onDismiss={() => setLimitError(null)}
            />
          </div>
        )}

        {feedback && (
          <div
            role="status"
            className={cn(
              "mt-4 flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-xs",
              feedback.type === "success"
                ? "border-signal-emerald/35 bg-signal-emerald/10 text-signal-emerald"
                : "border-signal-amber/35 bg-signal-amber/10 text-signal-amber"
            )}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label={t("cancel")}
              className="opacity-75 hover:opacity-100"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
