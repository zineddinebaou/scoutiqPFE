"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Plus, Save, UserPlus, X } from "lucide-react";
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
import { apiClient, ApiError } from "@/lib/api-client";
import type { AdminPlayerItem, UpsertAdminPlayerPayload } from "@/types/admin";

interface AdminPlayerModalProps {
  player: AdminPlayerItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

const POSITIONS = [
  "GK",
  "CB",
  "LB",
  "RB",
  "CDM",
  "CM",
  "CAM",
  "LW",
  "RW",
  "ST",
] as const;

export function AdminPlayerModal({
  player,
  open,
  onOpenChange,
  onSaved,
}: AdminPlayerModalProps) {
  const t = useTranslations("Admin");
  const isEdit = Boolean(player);
  const initialP90 = player?.latestStat?.per90Metrics ?? {};

  const [fullName, setFullName] = React.useState(player?.fullName ?? "");
  const [age, setAge] = React.useState(
    player && player.age !== null ? String(player.age) : "21"
  );
  const [nationality, setNationality] = React.useState(
    player?.nationality ?? ""
  );
  const [primaryPosition, setPrimaryPosition] = React.useState(
    player?.primaryPosition ?? "CM"
  );
  const [clubName, setClubName] = React.useState(player?.clubName ?? "");
  const [leagueName, setLeagueName] = React.useState(player?.leagueName ?? "");
  const [marketValueEur, setMarketValueEur] = React.useState(
    player && player.marketValueEur !== null
      ? String(player.marketValueEur)
      : ""
  );
  const [dataSource, setDataSource] = React.useState(
    player?.dataSource ?? "PLATFORM_ADMIN_ENTRY"
  );
  const [isSynthetic, setIsSynthetic] = React.useState(
    player?.isSynthetic ?? false
  );

  const [minutesPlayed, setMinutesPlayed] = React.useState(
    player?.latestStat?.minutesPlayed !== null &&
      player?.latestStat?.minutesPlayed !== undefined
      ? String(player.latestStat.minutesPlayed)
      : "1200"
  );
  const [scoutIqRating, setScoutIqRating] = React.useState(
    player?.latestStat?.scoutIqRating !== null &&
      player?.latestStat?.scoutIqRating !== undefined
      ? String(player.latestStat.scoutIqRating)
      : "75"
  );
  const [goalsPer90, setGoalsPer90] = React.useState(
    player ? String(initialP90.goalsPer90 ?? 0) : "0.20"
  );
  const [assistsPer90, setAssistsPer90] = React.useState(
    player ? String(initialP90.assistsPer90 ?? 0) : "0.15"
  );
  const [xgPer90, setXgPer90] = React.useState(
    player ? String(initialP90.xgPer90 ?? 0) : "0.18"
  );
  const [xaPer90, setXaPer90] = React.useState(
    player ? String(initialP90.xaPer90 ?? 0) : "0.14"
  );
  const [progressivePassesPer90, setProgressivePassesPer90] = React.useState(
    player ? String(initialP90.progressivePassesPer90 ?? 0) : "4.2"
  );
  const [tacklesWonPer90, setTacklesWonPer90] = React.useState(
    player ? String(initialP90.tacklesWonPer90 ?? 0) : "1.8"
  );
  const [interceptionsPer90, setInterceptionsPer90] = React.useState(
    player ? String(initialP90.interceptionsPer90 ?? 0) : "1.4"
  );

  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const toNum = (val: string): number | undefined => {
    const trimmed = val.trim();
    if (!trimmed) return undefined;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : undefined;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const payload: UpsertAdminPlayerPayload = {
      fullName: fullName.trim(),
      age: toNum(age),
      nationality: nationality.trim(),
      primaryPosition: primaryPosition.trim().toUpperCase(),
      clubName: clubName.trim() || undefined,
      leagueName: leagueName.trim() || undefined,
      marketValueEur: toNum(marketValueEur),
      dataSource: dataSource.trim() || "PLATFORM_ADMIN_ENTRY",
      isSynthetic,
      minutesPlayed: toNum(minutesPlayed),
      scoutIqRating: toNum(scoutIqRating),
      goalsPer90: toNum(goalsPer90),
      assistsPer90: toNum(assistsPer90),
      xgPer90: toNum(xgPer90),
      xaPer90: toNum(xaPer90),
      progressivePassesPer90: toNum(progressivePassesPer90),
      tacklesWonPer90: toNum(tacklesWonPer90),
      interceptionsPer90: toNum(interceptionsPer90),
    };

    setSaving(true);
    setError(null);

    try {
      if (isEdit && player) {
        await apiClient.patch(`/admin/players/${player.id}`, payload);
      } else {
        await apiClient.post("/admin/players", payload);
      }
      onSaved();
      onOpenChange(false);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) return;
      setError(err instanceof Error ? err.message : t("playerModal.error"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[90vh] overflow-y-auto border border-slate-200 bg-white text-slate-900 shadow-xl dark:border-border-elevated dark:bg-[#111921] dark:text-card-foreground sm:max-w-2xl"
      >
        <DialogHeader>
          <div className="flex items-start justify-between gap-3">
            <div>
              <DialogTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
                <UserPlus className="size-4 text-[#10B981]" />
                {isEdit ? t("playerModal.editTitle") : t("playerModal.addTitle")}
              </DialogTitle>
              <DialogDescription className="mt-1 text-xs text-muted-foreground">
                {t("playerModal.description")}
              </DialogDescription>
            </div>
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("playerModal.cancel")}
                />
              }
            >
              <X className="size-4" />
            </DialogClose>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="admin-player-name" className="text-xs">
                {t("playerModal.fullNameLabel")}
              </Label>
              <Input
                id="admin-player-name"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-9 rounded-md border-[#1E293B] bg-[#0B1116] text-xs text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-player-age" className="text-xs">
                {t("playerModal.ageLabel")}
              </Label>
              <Input
                id="admin-player-age"
                type="number"
                min={14}
                max={50}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="h-9 rounded-md border-[#1E293B] bg-[#0B1116] font-mono text-xs text-foreground"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="admin-player-nat" className="text-xs">
                {t("playerModal.nationalityLabel")}
              </Label>
              <Input
                id="admin-player-nat"
                required
                minLength={2}
                value={nationality}
                onChange={(e) => setNationality(e.target.value)}
                className="h-9 rounded-md border-[#1E293B] bg-[#0B1116] text-xs text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-player-pos" className="text-xs">
                {t("playerModal.positionLabel")}
              </Label>
              <Select
                value={primaryPosition}
                onValueChange={(v) => setPrimaryPosition(String(v))}
              >
                <SelectTrigger
                  id="admin-player-pos"
                  className="h-9 w-full rounded-md border-[#1E293B] bg-[#0B1116] text-xs text-foreground"
                >
                  <SelectValue>{primaryPosition}</SelectValue>
                </SelectTrigger>
                <SelectContent className="border border-border-elevated bg-popover text-popover-foreground">
                  {POSITIONS.map((pos) => (
                    <SelectItem key={pos} value={pos} className="text-xs">
                      {pos}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-player-val" className="text-xs">
                {t("playerModal.marketValueLabel")}
              </Label>
              <Input
                id="admin-player-val"
                type="number"
                min={0}
                value={marketValueEur}
                onChange={(e) => setMarketValueEur(e.target.value)}
                className="h-9 rounded-md border-[#1E293B] bg-[#0B1116] font-mono text-xs text-foreground"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="admin-player-club" className="text-xs">
                {t("playerModal.clubLabel")}
              </Label>
              <Input
                id="admin-player-club"
                value={clubName}
                onChange={(e) => setClubName(e.target.value)}
                className="h-9 rounded-md border-[#1E293B] bg-[#0B1116] text-xs text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-player-league" className="text-xs">
                {t("playerModal.leagueLabel")}
              </Label>
              <Input
                id="admin-player-league"
                value={leagueName}
                onChange={(e) => setLeagueName(e.target.value)}
                className="h-9 rounded-md border-[#1E293B] bg-[#0B1116] text-xs text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-player-source" className="text-xs">
                {t("playerModal.dataSourceLabel")}
              </Label>
              <Input
                id="admin-player-source"
                value={dataSource}
                onChange={(e) => setDataSource(e.target.value)}
                className="h-9 rounded-md border-[#1E293B] bg-[#0B1116] font-mono text-xs text-foreground"
              />
            </div>
          </div>

          <div className="rounded-md border border-[#1E293B] bg-[#0B1116] p-3.5">
            <p className="mb-3 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              {t("playerModal.statsSectionTitle")}
            </p>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="admin-stat-minutes" className="text-[11px]">
                  {t("playerModal.minutesLabel")}
                </Label>
                <Input
                  id="admin-stat-minutes"
                  type="number"
                  min={0}
                  max={6000}
                  value={minutesPlayed}
                  onChange={(e) => setMinutesPlayed(e.target.value)}
                  className="h-8 rounded-md border-[#1E293B] bg-[#111921] font-mono text-xs tabular-nums"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="admin-stat-rating" className="text-[11px]">
                  {t("playerModal.ratingLabel")}
                </Label>
                <Input
                  id="admin-stat-rating"
                  type="number"
                  step="0.1"
                  min={1}
                  max={100}
                  value={scoutIqRating}
                  onChange={(e) => setScoutIqRating(e.target.value)}
                  className="h-8 rounded-md border-[#1E293B] bg-[#111921] font-mono text-xs tabular-nums"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="admin-stat-g90" className="text-[11px]">
                  {t("playerModal.goalsPer90Label")}
                </Label>
                <Input
                  id="admin-stat-g90"
                  type="number"
                  step="0.01"
                  min={0}
                  value={goalsPer90}
                  onChange={(e) => setGoalsPer90(e.target.value)}
                  className="h-8 rounded-md border-[#1E293B] bg-[#111921] font-mono text-xs tabular-nums"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="admin-stat-a90" className="text-[11px]">
                  {t("playerModal.assistsPer90Label")}
                </Label>
                <Input
                  id="admin-stat-a90"
                  type="number"
                  step="0.01"
                  min={0}
                  value={assistsPer90}
                  onChange={(e) => setAssistsPer90(e.target.value)}
                  className="h-8 rounded-md border-[#1E293B] bg-[#111921] font-mono text-xs tabular-nums"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="admin-stat-xg90" className="text-[11px]">
                  {t("playerModal.xgPer90Label")}
                </Label>
                <Input
                  id="admin-stat-xg90"
                  type="number"
                  step="0.01"
                  min={0}
                  value={xgPer90}
                  onChange={(e) => setXgPer90(e.target.value)}
                  className="h-8 rounded-md border-[#1E293B] bg-[#111921] font-mono text-xs tabular-nums"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="admin-stat-xa90" className="text-[11px]">
                  {t("playerModal.xaPer90Label")}
                </Label>
                <Input
                  id="admin-stat-xa90"
                  type="number"
                  step="0.01"
                  min={0}
                  value={xaPer90}
                  onChange={(e) => setXaPer90(e.target.value)}
                  className="h-8 rounded-md border-[#1E293B] bg-[#111921] font-mono text-xs tabular-nums"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="admin-stat-prog90" className="text-[11px]">
                  {t("playerModal.progPassesPer90Label")}
                </Label>
                <Input
                  id="admin-stat-prog90"
                  type="number"
                  step="0.01"
                  min={0}
                  value={progressivePassesPer90}
                  onChange={(e) => setProgressivePassesPer90(e.target.value)}
                  className="h-8 rounded-md border-[#1E293B] bg-[#111921] font-mono text-xs tabular-nums"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="admin-stat-tkl90" className="text-[11px]">
                  {t("playerModal.tacklesPer90Label")}
                </Label>
                <Input
                  id="admin-stat-tkl90"
                  type="number"
                  step="0.01"
                  min={0}
                  value={tacklesWonPer90}
                  onChange={(e) => setTacklesWonPer90(e.target.value)}
                  className="h-8 rounded-md border-[#1E293B] bg-[#111921] font-mono text-xs tabular-nums"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="admin-stat-int90" className="text-[11px]">
                  {t("playerModal.interceptionsPer90Label")}
                </Label>
                <Input
                  id="admin-stat-int90"
                  type="number"
                  step="0.01"
                  min={0}
                  value={interceptionsPer90}
                  onChange={(e) => setInterceptionsPer90(e.target.value)}
                  className="h-8 rounded-md border-[#1E293B] bg-[#111921] font-mono text-xs tabular-nums"
                />
              </div>
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5">
            <Checkbox
              checked={isSynthetic}
              onCheckedChange={(checked) => setIsSynthetic(Boolean(checked))}
            />
            <span className="text-xs text-foreground">
              {t("playerModal.isSyntheticLabel")}
            </span>
          </label>

          {error && (
            <p className="rounded-md border border-[#EF4444]/35 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#EF4444]">
              {error}
            </p>
          )}

          <DialogFooter className="gap-2 border-t border-[#1E293B] bg-transparent px-0 pt-3 pb-0">
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 rounded-md border-[#1E293B] bg-[#0B1116] text-xs"
                />
              }
            >
              {t("playerModal.cancel")}
            </DialogClose>
            <Button
              type="submit"
              size="sm"
              disabled={saving}
              className="h-8 gap-1.5 rounded-md bg-[#10B981] text-xs font-semibold text-[#06281E] hover:bg-[#059669]"
            >
              {isEdit ? <Save className="size-3.5" /> : <Plus className="size-3.5" />}
              {saving ? t("playerModal.saving") : t("playerModal.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
