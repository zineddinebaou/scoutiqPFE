"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Binoculars, Plus, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import { Textarea } from "@/components/ui/textarea";
import { apiClient, ApiError } from "@/lib/api-client";
import type { PlayerListItem } from "@/types/players";
import type {
  CreateMatchLogPayload,
  MatchScoutingLogItem,
  MatchVenue,
  ScoutingMode,
} from "@/types/scouting";

export interface FixedMatchLogPlayer {
  id: string;
  fullName: string;
  primaryPosition: string;
  clubName: string | null;
}

interface LogMatchObservationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  players?: PlayerListItem[];
  fixedPlayer?: FixedMatchLogPlayer;
  onCreated: (created: MatchScoutingLogItem) => void;
}

const VENUES: MatchVenue[] = ["HOME", "AWAY", "NEUTRAL"];
const MODES: ScoutingMode[] = ["LIVE_STADIUM", "VIDEO_ANALYSIS"];

function getTodayDateInput(): string {
  return new Date().toISOString().slice(0, 10);
}

export function LogMatchObservationDialog({
  open,
  onOpenChange,
  players = [],
  fixedPlayer,
  onCreated,
}: LogMatchObservationDialogProps) {
  const t = useTranslations("MatchLogs");

  const [playerSearch, setPlayerSearch] = React.useState("");
  const [selectedPlayerId, setSelectedPlayerId] = React.useState(
    fixedPlayer?.id ?? ""
  );
  const [opponent, setOpponent] = React.useState("");
  const [competition, setCompetition] = React.useState("");
  const [matchDate, setMatchDate] = React.useState(getTodayDateInput);
  const [venue, setVenue] = React.useState<MatchVenue>("HOME");
  const [scoutingMode, setScoutingMode] =
    React.useState<ScoutingMode>("LIVE_STADIUM");
  const [minutesPlayed, setMinutesPlayed] = React.useState("90");
  const [startedMatch, setStartedMatch] = React.useState(true);
  const [matchRating, setMatchRating] = React.useState("7.5");
  const [tacticalNotes, setTacticalNotes] = React.useState("");

  const [submitting, setSubmitting] = React.useState(false);
  const [dialogError, setDialogError] = React.useState<string | null>(null);

  const activePlayerId =
    fixedPlayer?.id ?? (selectedPlayerId || players[0]?.id || "");

  const filteredPlayers = React.useMemo(() => {
    const q = playerSearch.trim().toLowerCase();
    if (!q) return players;
    return players.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.primaryPosition.toLowerCase().includes(q) ||
        (p.currentClub?.name.toLowerCase().includes(q) ?? false)
    );
  }, [players, playerSearch]);

  const selectedPlayerObj = React.useMemo(
    () => players.find((p) => p.id === activePlayerId) ?? null,
    [players, activePlayerId]
  );

  const resetForm = React.useCallback(() => {
    setPlayerSearch("");
    setOpponent("");
    setCompetition("");
    setMatchDate(getTodayDateInput());
    setVenue("HOME");
    setScoutingMode("LIVE_STADIUM");
    setMinutesPlayed("90");
    setStartedMatch(true);
    setMatchRating("7.5");
    setTacticalNotes("");
    setDialogError(null);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !activePlayerId) return;

    const parsedMinutes = Number.parseInt(minutesPlayed, 10);
    const parsedRating = Number.parseFloat(matchRating);

    if (
      !opponent.trim() ||
      !competition.trim() ||
      !matchDate ||
      !tacticalNotes.trim() ||
      Number.isNaN(parsedMinutes) ||
      parsedMinutes < 0 ||
      parsedMinutes > 130 ||
      Number.isNaN(parsedRating) ||
      parsedRating < 1 ||
      parsedRating > 10
    ) {
      setDialogError(t("dialog.error"));
      return;
    }

    const payload: CreateMatchLogPayload = {
      playerId: activePlayerId,
      opponent: opponent.trim(),
      competition: competition.trim(),
      matchDate: new Date(`${matchDate}T12:00:00Z`).toISOString(),
      venue,
      scoutingMode,
      minutesPlayed: parsedMinutes,
      startedMatch,
      matchRating: Math.round(parsedRating * 100) / 100,
      tacticalNotes: tacticalNotes.trim(),
    };

    setSubmitting(true);
    setDialogError(null);

    try {
      const created = await apiClient.post<MatchScoutingLogItem>(
        "/scouting/match-logs",
        payload
      );
      onCreated(created);
      resetForm();
      onOpenChange(false);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) return;
      setDialogError(err instanceof Error ? err.message : t("dialog.error"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          setDialogError(null);
        }
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="border border-border-elevated bg-[#0F1623] text-card-foreground sm:max-w-xl"
      >
        <DialogHeader>
          <div className="flex items-start justify-between gap-3">
            <div>
              <DialogTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
                <Binoculars className="size-4 text-[#10B981]" />
                {t("dialog.title")}
              </DialogTitle>
              <DialogDescription className="mt-1 text-xs text-muted-foreground">
                {t("dialog.description")}
              </DialogDescription>
            </div>
            <DialogClose
              render={
                <Button
                  type="button"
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

        <form onSubmit={handleSubmit} className="space-y-4">
          {fixedPlayer ? (
            <div className="flex items-center justify-between gap-2 rounded-md border border-[#1E293B] bg-[#090D16] px-3 py-2.5">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-muted-foreground">
                  {t("dialog.playerLabel")}
                </p>
                <p className="truncate text-sm font-semibold text-foreground">
                  {fixedPlayer.fullName}
                  {fixedPlayer.clubName ? ` · ${fixedPlayer.clubName}` : ""}
                </p>
              </div>
              <Badge
                variant="outline"
                className="rounded-[4px] border-[#10B981]/35 bg-[#10B981]/12 font-mono text-[10px] text-[#10B981]"
              >
                {fixedPlayer.primaryPosition}
              </Badge>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="match-log-player-search" className="text-xs">
                  {t("dialog.playerSearchLabel")}
                </Label>
                <div className="relative">
                  <Search className="pointer-events-none absolute start-2.5 top-2.5 size-3.5 text-muted-foreground" />
                  <Input
                    id="match-log-player-search"
                    value={playerSearch}
                    onChange={(e) => setPlayerSearch(e.target.value)}
                    placeholder={t("dialog.playerSearchPlaceholder")}
                    className="h-9 rounded-md border-[#1E293B] bg-[#090D16] ps-8 text-xs text-foreground"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="match-log-player-select" className="text-xs">
                  {t("dialog.playerLabel")}
                </Label>
                <Select
                  value={activePlayerId}
                  onValueChange={(value) => setSelectedPlayerId(String(value))}
                >
                  <SelectTrigger
                    id="match-log-player-select"
                    className="h-9 w-full rounded-md border-[#1E293B] bg-[#090D16] text-xs text-foreground"
                  >
                    <SelectValue placeholder={t("dialog.playerPlaceholder")}>
                      {selectedPlayerObj
                        ? `${selectedPlayerObj.fullName} (${selectedPlayerObj.primaryPosition})`
                        : t("dialog.playerPlaceholder")}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="max-h-64 border border-border-elevated bg-popover text-popover-foreground">
                    {filteredPlayers.length === 0 ? (
                      <div className="px-3 py-2 text-xs text-muted-foreground">
                        {t("dialog.noPlayers")}
                      </div>
                    ) : (
                      filteredPlayers.map((p) => (
                        <SelectItem key={p.id} value={p.id} className="text-xs">
                          {p.fullName} · {p.primaryPosition}
                          {p.currentClub?.name ? ` (${p.currentClub.name})` : ""}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="match-log-opponent" className="text-xs">
                {t("dialog.opponentLabel")}
              </Label>
              <Input
                id="match-log-opponent"
                required
                minLength={2}
                maxLength={120}
                value={opponent}
                onChange={(e) => setOpponent(e.target.value)}
                placeholder={t("dialog.opponentPlaceholder")}
                className="h-9 rounded-md border-[#1E293B] bg-[#090D16] text-xs text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="match-log-competition" className="text-xs">
                {t("dialog.competitionLabel")}
              </Label>
              <Input
                id="match-log-competition"
                required
                minLength={2}
                maxLength={120}
                value={competition}
                onChange={(e) => setCompetition(e.target.value)}
                placeholder={t("dialog.competitionPlaceholder")}
                className="h-9 rounded-md border-[#1E293B] bg-[#090D16] text-xs text-foreground"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="match-log-date" className="text-xs">
                {t("dialog.matchDateLabel")}
              </Label>
              <Input
                id="match-log-date"
                type="date"
                required
                value={matchDate}
                onChange={(e) => setMatchDate(e.target.value)}
                className="h-9 rounded-md border-[#1E293B] bg-[#090D16] text-xs text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="match-log-venue" className="text-xs">
                {t("dialog.venueLabel")}
              </Label>
              <Select
                value={venue}
                onValueChange={(value) => setVenue(value as MatchVenue)}
              >
                <SelectTrigger
                  id="match-log-venue"
                  className="h-9 w-full rounded-md border-[#1E293B] bg-[#090D16] text-xs text-foreground"
                >
                  <SelectValue>{t(`venues.${venue}`)}</SelectValue>
                </SelectTrigger>
                <SelectContent className="border border-border-elevated bg-popover text-popover-foreground">
                  {VENUES.map((v) => (
                    <SelectItem key={v} value={v} className="text-xs">
                      {t(`venues.${v}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="match-log-mode" className="text-xs">
                {t("dialog.scoutingModeLabel")}
              </Label>
              <Select
                value={scoutingMode}
                onValueChange={(value) =>
                  setScoutingMode(value as ScoutingMode)
                }
              >
                <SelectTrigger
                  id="match-log-mode"
                  className="h-9 w-full rounded-md border-[#1E293B] bg-[#090D16] text-xs text-foreground"
                >
                  <SelectValue>{t(`modes.${scoutingMode}`)}</SelectValue>
                </SelectTrigger>
                <SelectContent className="border border-border-elevated bg-popover text-popover-foreground">
                  {MODES.map((m) => (
                    <SelectItem key={m} value={m} className="text-xs">
                      {t(`modes.${m}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="match-log-minutes" className="text-xs">
                {t("dialog.minutesPlayedLabel")}
              </Label>
              <Input
                id="match-log-minutes"
                type="number"
                required
                min={0}
                max={130}
                step={1}
                value={minutesPlayed}
                onChange={(e) => setMinutesPlayed(e.target.value)}
                className="h-9 rounded-md border-[#1E293B] bg-[#090D16] font-mono text-xs tabular-nums text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="match-log-rating" className="text-xs">
                {t("dialog.matchRatingLabel")}
              </Label>
              <Input
                id="match-log-rating"
                type="number"
                required
                min={1}
                max={10}
                step={0.1}
                value={matchRating}
                onChange={(e) => setMatchRating(e.target.value)}
                className="h-9 rounded-md border-[#1E293B] bg-[#090D16] font-mono text-xs tabular-nums text-foreground"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-[#1E293B] bg-[#090D16] px-3 py-2.5">
            <Checkbox
              checked={startedMatch}
              onCheckedChange={(checked) => setStartedMatch(Boolean(checked))}
              className="mt-0.5"
            />
            <div className="space-y-0.5">
              <span className="block text-xs font-medium text-foreground">
                {t("dialog.startedMatchLabel")}
              </span>
              <span className="block text-[11px] text-muted-foreground">
                {t("dialog.startedMatchHint")}
              </span>
            </div>
          </label>

          <div className="space-y-1.5">
            <Label htmlFor="match-log-notes" className="text-xs">
              {t("dialog.tacticalNotesLabel")}
            </Label>
            <Textarea
              id="match-log-notes"
              required
              minLength={3}
              maxLength={4000}
              rows={3}
              value={tacticalNotes}
              onChange={(e) => setTacticalNotes(e.target.value)}
              placeholder={t("dialog.tacticalNotesPlaceholder")}
              className="rounded-md border-[#1E293B] bg-[#090D16] text-xs text-foreground"
            />
          </div>

          {dialogError && (
            <p className="rounded-md border border-[#EF4444]/35 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#EF4444]">
              {dialogError}
            </p>
          )}

          <DialogFooter className="gap-2 border-t border-[#1E293B] bg-transparent px-0 pt-3 pb-0">
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 rounded-md border-[#1E293B] bg-[#151E2E] text-xs"
                />
              }
            >
              {t("dialog.cancel")}
            </DialogClose>
            <Button
              type="submit"
              size="sm"
              disabled={submitting || !activePlayerId}
              className="h-8 gap-1.5 rounded-md bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
            >
              <Plus className="size-3.5" />
              {submitting ? t("dialog.submitting") : t("dialog.submit")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
