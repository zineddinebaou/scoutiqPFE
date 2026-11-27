"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  Flame,
  Plus,
  Radio,
  ShieldAlert,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { Link } from "@/i18n/navigation";
import { apiClient, ApiError } from "@/lib/api-client";
import { getRatingBadgeClass } from "@/lib/player-metrics";
import { cn } from "@/lib/utils";
import type { PlayerListItem, PlayersListResponse } from "@/types/players";
import type {
  CreateMatchScorecardPayload,
  MatchScorecardItem,
  ScorecardVerdict,
} from "@/types/scouting";

type PillarKey = "technical" | "tactical" | "physical" | "mental";

const PILLAR_KEYS: PillarKey[] = ["technical", "tactical", "physical", "mental"];
const RATING_STEPS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
const MINUTE_PRESETS = [30, 45, 60, 75, 90] as const;
const VERDICTS: ScorecardVerdict[] = ["SIGN", "MONITOR", "PASS"];

const STRENGTH_TAG_KEYS = [
  "firstTouch",
  "pressResistance",
  "lineBreaking",
  "defending1v1",
  "aerialDominance",
  "transitionPace",
  "spatialAwareness",
  "workRate",
] as const;

const WEAKNESS_TAG_KEYS = [
  "weakFoot",
  "decisionSpeed",
  "trackingBack",
  "aerialTiming",
  "lateFatigue",
  "positionalDiscipline",
  "finalBall",
  "foulRisk",
] as const;

function getVerdictBadgeClass(verdict: ScorecardVerdict): string {
  switch (verdict) {
    case "SIGN":
      return "border-signal-emerald/45 bg-signal-emerald/15 text-signal-emerald";
    case "MONITOR":
      return "border-signal-amber/45 bg-signal-amber/15 text-signal-amber";
    case "PASS":
      return "border-signal-rose/45 bg-signal-rose/15 text-signal-rose";
  }
}

function appendTagToken(current: string, label: string): string {
  const tokens = current
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  if (tokens.some((item) => item.toLowerCase() === label.toLowerCase())) {
    return tokens
      .filter((item) => item.toLowerCase() !== label.toLowerCase())
      .join(", ");
  }
  return [...tokens, label].join(", ");
}

function hasTagToken(current: string, label: string): boolean {
  return current
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)
    .includes(label.toLowerCase());
}

export function LiveScorecardView() {
  const locale = useLocale();
  const searchParams = useSearchParams();
  const initialPlayerId = searchParams.get("playerId") ?? "";

  const t = useTranslations("LiveScout");
  const { isHydrated, isAuthenticated, activeWorkspaceId, activeWorkspace } =
    useAuth();

  const [players, setPlayers] = React.useState<PlayerListItem[]>([]);
  const [scorecards, setScorecards] = React.useState<MatchScorecardItem[]>([]);
  const [resolvedKey, setResolvedKey] = React.useState<string | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [playerId, setPlayerId] = React.useState(initialPlayerId);
  const [matchTitle, setMatchTitle] = React.useState("");
  const [opponent, setOpponent] = React.useState("");
  const [matchDate, setMatchDate] = React.useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [minutesObserved, setMinutesObserved] = React.useState(90);
  const [ratings, setRatings] = React.useState<Record<PillarKey, number>>({
    technical: 7,
    tactical: 7,
    physical: 7,
    mental: 7,
  });
  const [strengths, setStrengths] = React.useState("");
  const [weaknesses, setWeaknesses] = React.useState("");
  const [verdict, setVerdict] = React.useState<ScorecardVerdict>("MONITOR");
  const [filterBySelectedPlayer, setFilterBySelectedPlayer] =
    React.useState(false);

  const [submitting, setSubmitting] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const role = activeWorkspace?.role ?? "VIEWER";
  const canCreate = role !== "VIEWER";

  const requestKey =
    isHydrated && isAuthenticated
      ? `${activeWorkspaceId ?? "none"}`
      : null;

  React.useEffect(() => {
    if (!requestKey) return;
    let cancelled = false;

    Promise.all([
      apiClient.get<PlayersListResponse>("/players?limit=100"),
      apiClient.get<MatchScorecardItem[]>("/scouting/scorecards"),
    ])
      .then(([playersRes, scorecardsRes]) => {
        if (cancelled) return;
        setPlayers(playersRes.data);
        setScorecards(scorecardsRes);
        setLoadError(null);
        setResolvedKey(requestKey);

        setPlayerId((current) => {
          if (current && playersRes.data.some((p) => p.id === current)) {
            return current;
          }
          if (
            initialPlayerId &&
            playersRes.data.some((p) => p.id === initialPlayerId)
          ) {
            return initialPlayerId;
          }
          return playersRes.data[0]?.id ?? "";
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) return;
        setLoadError(err instanceof Error ? err.message : t("loadError"));
        setResolvedKey(requestKey);
      });

    return () => {
      cancelled = true;
    };
  }, [requestKey, initialPlayerId, t]);

  const loading = Boolean(requestKey && resolvedKey !== requestKey);

  const computedOverall = Number(
    (
      (ratings.technical +
        ratings.tactical +
        ratings.physical +
        ratings.mental) /
      4
    ).toFixed(1)
  );

  const selectedPlayer = React.useMemo(
    () => players.find((p) => p.id === playerId) ?? null,
    [players, playerId]
  );

  const visibleScorecards = React.useMemo(() => {
    if (!filterBySelectedPlayer || !playerId) return scorecards;
    return scorecards.filter((card) => card.playerId === playerId);
  }, [scorecards, filterBySelectedPlayer, playerId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreate || submitting) return;

    const cleanMatchTitle = matchTitle.trim();
    const cleanOpponent = opponent.trim();
    const cleanStrengths = strengths.trim();
    const cleanWeaknesses = weaknesses.trim();

    if (
      !playerId ||
      !cleanMatchTitle ||
      !cleanOpponent ||
      !cleanStrengths ||
      !cleanWeaknesses
    ) {
      setFeedback({ type: "error", text: t("validationMissing") });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      const payload: CreateMatchScorecardPayload = {
        playerId,
        matchTitle: cleanMatchTitle,
        opponent: cleanOpponent,
        matchDate,
        minutesObserved: Math.max(0, Math.min(130, Math.round(minutesObserved))),
        technicalRating: ratings.technical,
        tacticalRating: ratings.tactical,
        physicalRating: ratings.physical,
        mentalRating: ratings.mental,
        overallRating: computedOverall,
        strengths: cleanStrengths,
        weaknesses: cleanWeaknesses,
        verdict,
      };

      const created = await apiClient.post<MatchScorecardItem>(
        "/scouting/scorecards",
        payload
      );

      setScorecards((prev) => [created, ...prev]);
      setMatchTitle("");
      setOpponent("");
      setStrengths("");
      setWeaknesses("");
      setFeedback({
        type: "success",
        text: t("submitSuccess", {
          player: created.player.fullName,
          rating: created.overallRating.toFixed(1),
        }),
      });
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : t("submitError"),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-5">
        {/* Header Bar */}
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Radio className="size-4 text-primary" />
              <h1 className="text-lg font-semibold tracking-tight text-foreground">
                {t("title")}
              </h1>
              <Badge
                variant="outline"
                className="border-primary/40 bg-primary/10 font-mono text-[10px] font-semibold uppercase text-primary"
              >
                {t("stadiumBadge")}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">{t("subtitle")}</p>
          </div>

          {selectedPlayer && (
            <Link
              href={`/players/${selectedPlayer.id}?tab=scorecards`}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "h-8 gap-1.5 self-start border-border bg-secondary/70 text-xs sm:self-auto"
              )}
            >
              <ExternalLink className="size-3.5 text-primary" />
              {t("viewPlayerProfile")}
            </Link>
          )}
        </div>

        {loadError && (
          <div className="rounded-lg border border-signal-rose/40 bg-signal-rose/10 px-4 py-3 text-xs text-signal-rose">
            {loadError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Mobile-First Stadium Scorecard Entry Form */}
          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-xl border border-border bg-card p-4 sm:p-5 lg:col-span-7"
          >
            <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="size-4 text-primary" />
                <h2 className="text-sm font-semibold text-foreground">
                  {t("form.title")}
                </h2>
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-border bg-secondary/70 px-3 py-1.5">
                <span className="text-[11px] font-medium text-muted-foreground">
                  {t("form.overallLabel")}
                </span>
                <span
                  className={cn(
                    "font-mono text-base font-bold tabular-nums",
                    computedOverall >= 8
                      ? "text-signal-emerald"
                      : computedOverall >= 6.5
                        ? "text-signal-cyan"
                        : "text-signal-amber"
                  )}
                >
                  {computedOverall.toFixed(1)}
                </span>
              </div>
            </div>

            {!canCreate && (
              <div className="flex items-center gap-2 rounded-lg border border-signal-amber/35 bg-signal-amber/10 px-3 py-2 text-xs text-signal-amber">
                <ShieldAlert className="size-4 shrink-0" />
                <span>{t("viewerNotice")}</span>
              </div>
            )}

            {/* Player & Match Context */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs font-medium text-muted-foreground">
                  {t("form.playerLabel")}
                </Label>
                <Select
                  value={playerId}
                  onValueChange={(value) => {
                    if (value) setPlayerId(value);
                  }}
                  disabled={loading || players.length === 0}
                >
                  <SelectTrigger className="h-10 w-full border-border bg-secondary/60 text-sm">
                    <SelectValue placeholder={t("form.playerPlaceholder")} />
                  </SelectTrigger>
                  <SelectContent>
                    {players.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        <span className="font-medium">{p.fullName}</span>
                        <span className="ms-2 font-mono text-[11px] text-muted-foreground">
                          {p.primaryPosition} · {p.currentClub?.name ?? "—"}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="live-match-title"
                  className="text-xs font-medium text-muted-foreground"
                >
                  {t("form.matchTitleLabel")}
                </Label>
                <Input
                  id="live-match-title"
                  value={matchTitle}
                  onChange={(e) => setMatchTitle(e.target.value)}
                  placeholder={t("form.matchTitlePlaceholder")}
                  disabled={!canCreate}
                  className="h-10 border-border bg-secondary/60 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="live-opponent"
                  className="text-xs font-medium text-muted-foreground"
                >
                  {t("form.opponentLabel")}
                </Label>
                <Input
                  id="live-opponent"
                  value={opponent}
                  onChange={(e) => setOpponent(e.target.value)}
                  placeholder={t("form.opponentPlaceholder")}
                  disabled={!canCreate}
                  className="h-10 border-border bg-secondary/60 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="live-match-date"
                  className="text-xs font-medium text-muted-foreground"
                >
                  {t("form.matchDateLabel")}
                </Label>
                <Input
                  id="live-match-date"
                  type="date"
                  value={matchDate}
                  onChange={(e) => setMatchDate(e.target.value)}
                  disabled={!canCreate}
                  className="h-10 border-border bg-secondary/60 font-mono text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="live-minutes"
                  className="text-xs font-medium text-muted-foreground"
                >
                  {t("form.minutesLabel")}
                </Label>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Input
                    id="live-minutes"
                    type="number"
                    min={0}
                    max={130}
                    value={minutesObserved}
                    onChange={(e) =>
                      setMinutesObserved(Number(e.target.value) || 0)
                    }
                    disabled={!canCreate}
                    className="h-10 w-20 border-border bg-secondary/60 font-mono text-sm tabular-nums"
                  />
                  {MINUTE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      disabled={!canCreate}
                      onClick={() => setMinutesObserved(preset)}
                      className={cn(
                        "h-10 rounded-md border px-2.5 font-mono text-xs font-semibold tabular-nums transition-colors",
                        minutesObserved === preset
                          ? "border-primary bg-primary/15 text-primary"
                          : "border-border bg-secondary/50 text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {preset}&apos;
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Touch-Friendly 4-Pillar Rating Controls */}
            <div className="space-y-3 rounded-lg border border-border bg-secondary/30 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("form.pillarsTitle")}
                </span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  1 – 10
                </span>
              </div>

              <div className="space-y-4">
                {PILLAR_KEYS.map((pillar) => {
                  const score = ratings[pillar];
                  return (
                    <div key={pillar} className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-foreground">
                          {t(`pillars.${pillar}`)}
                        </span>
                        <Badge
                          variant="outline"
                          className={cn(
                            "rounded px-2 py-0.5 font-mono text-xs font-bold tabular-nums",
                            getRatingBadgeClass(score)
                          )}
                        >
                          {score}/10
                        </Badge>
                      </div>

                      <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
                        {RATING_STEPS.map((val) => {
                          const active = score === val;
                          return (
                            <button
                              key={val}
                              type="button"
                              disabled={!canCreate}
                              onClick={() =>
                                setRatings((prev) => ({
                                  ...prev,
                                  [pillar]: val,
                                }))
                              }
                              className={cn(
                                "flex h-9 items-center justify-center rounded-md border font-mono text-xs font-bold tabular-nums transition-all active:scale-95",
                                active
                                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                                  : "border-border bg-card text-muted-foreground hover:border-border-elevated hover:text-foreground"
                              )}
                            >
                              {val}
                            </button>
                          );
                        })}
                      </div>

                      <input
                        type="range"
                        min={1}
                        max={10}
                        step={1}
                        value={score}
                        disabled={!canCreate}
                        aria-label={t(`pillars.${pillar}`)}
                        onChange={(e) =>
                          setRatings((prev) => ({
                            ...prev,
                            [pillar]: Number(e.target.value),
                          }))
                        }
                        className="h-1.5 w-full cursor-pointer accent-primary"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Strengths Quick Tags + Field */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="live-strengths"
                  className="text-xs font-medium text-muted-foreground"
                >
                  {t("form.strengthsLabel")}
                </Label>
                <span className="text-[11px] text-muted-foreground">
                  {t("form.quickTapHint")}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {STRENGTH_TAG_KEYS.map((tagKey) => {
                  const tagText = t(`strengthTags.${tagKey}`);
                  const selected = hasTagToken(strengths, tagText);
                  return (
                    <button
                      key={tagKey}
                      type="button"
                      disabled={!canCreate}
                      onClick={() =>
                        setStrengths((prev) => appendTagToken(prev, tagText))
                      }
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                        selected
                          ? "border-signal-emerald/50 bg-signal-emerald/15 text-signal-emerald"
                          : "border-border bg-secondary/60 text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Plus className="size-3" />
                      {tagText}
                    </button>
                  );
                })}
              </div>
              <Textarea
                id="live-strengths"
                rows={2}
                value={strengths}
                onChange={(e) => setStrengths(e.target.value)}
                placeholder={t("form.strengthsPlaceholder")}
                disabled={!canCreate}
                className="border-border bg-secondary/60 text-sm"
              />
            </div>

            {/* Weaknesses Quick Tags + Field */}
            <div className="space-y-2">
              <Label
                htmlFor="live-weaknesses"
                className="text-xs font-medium text-muted-foreground"
              >
                {t("form.weaknessesLabel")}
              </Label>
              <div className="flex flex-wrap gap-1.5">
                {WEAKNESS_TAG_KEYS.map((tagKey) => {
                  const tagText = t(`weaknessTags.${tagKey}`);
                  const selected = hasTagToken(weaknesses, tagText);
                  return (
                    <button
                      key={tagKey}
                      type="button"
                      disabled={!canCreate}
                      onClick={() =>
                        setWeaknesses((prev) => appendTagToken(prev, tagText))
                      }
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                        selected
                          ? "border-signal-rose/50 bg-signal-rose/15 text-signal-rose"
                          : "border-border bg-secondary/60 text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Plus className="size-3" />
                      {tagText}
                    </button>
                  );
                })}
              </div>
              <Textarea
                id="live-weaknesses"
                rows={2}
                value={weaknesses}
                onChange={(e) => setWeaknesses(e.target.value)}
                placeholder={t("form.weaknessesPlaceholder")}
                disabled={!canCreate}
                className="border-border bg-secondary/60 text-sm"
              />
            </div>

            {/* Verdict Selector */}
            <div className="space-y-2">
              <Label className="text-xs font-medium text-muted-foreground">
                {t("form.verdictLabel")}
              </Label>
              <div className="grid grid-cols-3 gap-2">
                {VERDICTS.map((option) => {
                  const active = verdict === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      disabled={!canCreate}
                      onClick={() => setVerdict(option)}
                      className={cn(
                        "flex h-11 items-center justify-center gap-1.5 rounded-lg border text-xs font-bold tracking-wide transition-all",
                        active
                          ? getVerdictBadgeClass(option)
                          : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {option === "SIGN" && <Sparkles className="size-3.5" />}
                      {option === "MONITOR" && <Flame className="size-3.5" />}
                      {t(`verdicts.${option}`)}
                    </button>
                  );
                })}
              </div>
            </div>

            {feedback && (
              <div
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs",
                  feedback.type === "success"
                    ? "border-signal-emerald/40 bg-signal-emerald/10 text-signal-emerald"
                    : "border-signal-rose/40 bg-signal-rose/10 text-signal-rose"
                )}
              >
                {feedback.type === "success" && (
                  <CheckCircle2 className="size-4 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <Button
              type="submit"
              disabled={!canCreate || submitting || !playerId}
              className="h-11 w-full gap-2 text-sm font-semibold"
            >
              <ClipboardCheck className="size-4" />
              {submitting ? t("form.submitting") : t("form.submitButton")}
            </Button>
          </form>

          {/* Recent Live Scorecards Feed */}
          <section className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5 lg:col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                  {t("feed.title")}
                </h2>
                <Badge
                  variant="outline"
                  className="border-border bg-secondary px-1.5 py-0 font-mono text-[10px] tabular-nums"
                >
                  {visibleScorecards.length}
                </Badge>
              </div>

              {playerId && (
                <button
                  type="button"
                  onClick={() => setFilterBySelectedPlayer((v) => !v)}
                  className={cn(
                    "rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors",
                    filterBySelectedPlayer
                      ? "border-primary/40 bg-primary/15 text-primary"
                      : "border-border bg-secondary/50 text-muted-foreground hover:text-foreground"
                  )}
                >
                  {filterBySelectedPlayer
                    ? t("feed.selectedOnly")
                    : t("feed.allPlayers")}
                </button>
              )}
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-32 animate-pulse rounded-lg border border-border bg-secondary/50"
                  />
                ))}
              </div>
            ) : visibleScorecards.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border bg-secondary/35 px-4 py-10 text-center text-xs text-muted-foreground">
                {t("feed.empty")}
              </div>
            ) : (
              <div className="space-y-3">
                {visibleScorecards.map((card) => (
                  <article
                    key={card.id}
                    className="space-y-3 rounded-lg border border-border bg-secondary/45 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <Link
                          href={`/players/${card.playerId}?tab=scorecards`}
                          className="block truncate text-sm font-semibold text-foreground hover:text-primary"
                        >
                          {card.player.fullName}
                        </Link>
                        <p className="truncate text-xs text-muted-foreground">
                          {card.matchTitle} · {t("feed.vsOpponent", { opponent: card.opponent })}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <Badge
                          variant="outline"
                          className={cn(
                            "rounded px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums",
                            getRatingBadgeClass(card.overallRating)
                          )}
                        >
                          {card.overallRating.toFixed(1)}
                        </Badge>
                        <Badge
                          variant="outline"
                          className={cn(
                            "rounded px-1.5 py-0.5 text-[10px] font-bold",
                            getVerdictBadgeClass(card.verdict)
                          )}
                        >
                          {t(`verdicts.${card.verdict}`)}
                        </Badge>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 text-center">
                      <div className="rounded border border-border bg-card/70 py-1">
                        <span className="block text-[9px] uppercase text-muted-foreground">
                          {t("pillarsShort.technical")}
                        </span>
                        <span className="font-mono text-xs font-bold tabular-nums text-foreground">
                          {card.technicalRating.toFixed(1)}
                        </span>
                      </div>
                      <div className="rounded border border-border bg-card/70 py-1">
                        <span className="block text-[9px] uppercase text-muted-foreground">
                          {t("pillarsShort.tactical")}
                        </span>
                        <span className="font-mono text-xs font-bold tabular-nums text-foreground">
                          {card.tacticalRating.toFixed(1)}
                        </span>
                      </div>
                      <div className="rounded border border-border bg-card/70 py-1">
                        <span className="block text-[9px] uppercase text-muted-foreground">
                          {t("pillarsShort.physical")}
                        </span>
                        <span className="font-mono text-xs font-bold tabular-nums text-foreground">
                          {card.physicalRating.toFixed(1)}
                        </span>
                      </div>
                      <div className="rounded border border-border bg-card/70 py-1">
                        <span className="block text-[9px] uppercase text-muted-foreground">
                          {t("pillarsShort.mental")}
                        </span>
                        <span className="font-mono text-xs font-bold tabular-nums text-foreground">
                          {card.mentalRating.toFixed(1)}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1 text-xs">
                      <p className="text-foreground">
                        <span className="font-semibold text-signal-emerald">
                          +{" "}
                        </span>
                        {card.strengths}
                      </p>
                      <p className="text-muted-foreground">
                        <span className="font-semibold text-signal-rose">
                          −{" "}
                        </span>
                        {card.weaknesses}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <UserCheck className="size-3" />
                        {card.author.fullName}
                      </span>
                      <span className="inline-flex items-center gap-2 font-mono tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3" />
                          {card.minutesObserved}&apos;
                        </span>
                        <span>
                          {new Date(card.matchDate).toLocaleDateString(locale)}
                        </span>
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
