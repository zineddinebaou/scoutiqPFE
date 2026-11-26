"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FilePlus2,
  Plus,
  RefreshCw,
  Search,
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
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { Link } from "@/i18n/navigation";
import { apiClient, ApiError } from "@/lib/api-client";
import { getRatingBadgeClass } from "@/lib/player-metrics";
import { cn } from "@/lib/utils";
import type { WorkspaceRole } from "@/lib/auth-storage";
import type { PlayerListItem, PlayersListResponse } from "@/types/players";
import type {
  AssignmentStatus,
  CreateAssignmentPayload,
  PriorityLevel,
  WorkspaceScoutingAssignment,
} from "@/types/scouting";
import type {
  WorkspaceMemberDto,
  WorkspaceMembersResponse,
} from "@/types/workspaces";

type StatusFilter = "ALL" | AssignmentStatus;

const STATUS_FILTERS: StatusFilter[] = [
  "ALL",
  "PENDING",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];

const ASSIGNMENT_STATUSES: AssignmentStatus[] = [
  "PENDING",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];

const MANAGEMENT_ROLES: readonly WorkspaceRole[] = [
  "CLUB_ADMIN",
  "SPORTING_DIRECTOR",
  "HEAD_SCOUT",
];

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

function getStatusBadgeClass(status: AssignmentStatus): string {
  switch (status) {
    case "PENDING":
      return "border-signal-amber/40 bg-signal-amber/15 text-signal-amber";
    case "IN_PROGRESS":
      return "border-signal-cyan/40 bg-signal-cyan/15 text-signal-cyan";
    case "COMPLETED":
      return "border-signal-emerald/40 bg-signal-emerald/15 text-signal-emerald";
    case "CANCELLED":
      return "border-border bg-secondary text-muted-foreground";
  }
}

export function AssignmentsView() {
  const locale = useLocale();
  const t = useTranslations("Assignments");
  const tCommon = useTranslations("Common");
  const { isHydrated, isAuthenticated, user, activeWorkspace, activeWorkspaceId } =
    useAuth();

  const [assignments, setAssignments] = React.useState<
    WorkspaceScoutingAssignment[]
  >([]);
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("ALL");
  const [reloadNonce, setReloadNonce] = React.useState(0);
  const [resolvedKey, setResolvedKey] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const [updatingId, setUpdatingId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Create Assignment Dialog State
  const [createOpen, setCreateOpen] = React.useState(false);
  const [players, setPlayers] = React.useState<PlayerListItem[]>([]);
  const [members, setMembers] = React.useState<WorkspaceMemberDto[]>([]);
  const [playerSearch, setPlayerSearch] = React.useState("");
  const [playerIdDraft, setPlayerIdDraft] = React.useState("");
  const [assigneeIdDraft, setAssigneeIdDraft] = React.useState("");
  const [titleDraft, setTitleDraft] = React.useState("");
  const [priorityDraft, setPriorityDraft] =
    React.useState<PriorityLevel>("HIGH");
  const [dueDateDraft, setDueDateDraft] = React.useState("");
  const [notesDraft, setNotesDraft] = React.useState("");
  const [createBusy, setCreateBusy] = React.useState(false);
  const [dialogError, setDialogError] = React.useState<string | null>(null);

  const role = activeWorkspace?.role ?? "VIEWER";
  const canCreateAssignment = MANAGEMENT_ROLES.includes(role);

  const requestKey =
    isHydrated && isAuthenticated
      ? `${activeWorkspaceId ?? "none"}:${reloadNonce}`
      : null;

  React.useEffect(() => {
    if (!requestKey) return;
    let cancelled = false;

    const loadData = async () => {
      try {
        const assignmentsPromise = apiClient.get<
          WorkspaceScoutingAssignment[]
        >("/scouting/assignments");

        const playersPromise = canCreateAssignment
          ? apiClient
              .get<PlayersListResponse>(
                "/players?limit=100&sortBy=scoutIqRating&sortOrder=desc"
              )
              .then((res) => res.data)
              .catch(() => [] as PlayerListItem[])
          : Promise.resolve([] as PlayerListItem[]);

        const membersPromise = canCreateAssignment
          ? apiClient
              .get<WorkspaceMembersResponse>("/workspaces/members")
              .then((res) => res.members)
              .catch(() => [] as WorkspaceMemberDto[])
          : Promise.resolve([] as WorkspaceMemberDto[]);

        const [assignmentsData, playersData, membersData] = await Promise.all([
          assignmentsPromise,
          playersPromise,
          membersPromise,
        ]);

        if (cancelled) return;
        setAssignments(assignmentsData);
        setPlayers(playersData);
        setMembers(membersData);
        if (playersData.length > 0 && !playerIdDraft) {
          setPlayerIdDraft(playersData[0].id);
        }
        if (membersData.length > 0 && !assigneeIdDraft) {
          setAssigneeIdDraft(membersData[0].userId);
        }
        setError(null);
        setResolvedKey(requestKey);
      } catch (err: unknown) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) return;
        setError(err instanceof Error ? err.message : t("errorTitle"));
        setResolvedKey(requestKey);
      }
    };

    void loadData();

    return () => {
      cancelled = true;
    };
  }, [requestKey, canCreateAssignment, t, playerIdDraft, assigneeIdDraft]);

  const loading = requestKey !== null && resolvedKey !== requestKey;

  const countsByStatus = React.useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      ALL: assignments.length,
      PENDING: 0,
      IN_PROGRESS: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };
    for (const item of assignments) {
      counts[item.status] += 1;
    }
    return counts;
  }, [assignments]);

  const filteredAssignments = React.useMemo(() => {
    if (statusFilter === "ALL") return assignments;
    return assignments.filter((item) => item.status === statusFilter);
  }, [assignments, statusFilter]);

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

  const selectedPlayer = React.useMemo(
    () => players.find((p) => p.id === playerIdDraft) ?? null,
    [players, playerIdDraft]
  );

  const selectedAssignee = React.useMemo(
    () => members.find((m) => m.userId === assigneeIdDraft) ?? null,
    [members, assigneeIdDraft]
  );

  const formatDate = (iso: string | null) => {
    if (!iso) return t("card.noDueDate");
    return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
      new Date(iso)
    );
  };

  const handleStatusChange = async (
    assignmentId: string,
    nextStatus: AssignmentStatus
  ) => {
    setUpdatingId(assignmentId);
    setFeedback(null);
    try {
      const updated = await apiClient.patch<WorkspaceScoutingAssignment>(
        `/scouting/assignments/${assignmentId}/status`,
        { status: nextStatus }
      );
      setAssignments((prev) =>
        prev.map((item) => (item.id === assignmentId ? updated : item))
      );
      setFeedback({
        type: "success",
        text: t("card.statusUpdated", {
          status: t(`statuses.${updated.status}`),
        }),
      });
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) return;
      setFeedback({
        type: "error",
        text:
          err instanceof Error ? err.message : t("card.statusUpdateError"),
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerIdDraft || !assigneeIdDraft || !titleDraft.trim()) return;

    setCreateBusy(true);
    setDialogError(null);
    setFeedback(null);

    const payload: CreateAssignmentPayload = {
      playerId: playerIdDraft,
      assignedToUserId: assigneeIdDraft,
      title: titleDraft.trim(),
      priority: priorityDraft,
      notes: notesDraft.trim() || undefined,
      dueDate: dueDateDraft
        ? new Date(`${dueDateDraft}T18:00:00Z`).toISOString()
        : undefined,
    };

    try {
      const created = await apiClient.post<WorkspaceScoutingAssignment>(
        "/scouting/assignments",
        payload
      );
      setAssignments((prev) => [created, ...prev]);
      setTitleDraft("");
      setNotesDraft("");
      setDueDateDraft("");
      setPriorityDraft("HIGH");
      setCreateOpen(false);
      setFeedback({
        type: "success",
        text: t("dialog.success", {
          assignee: created.assignedTo.fullName,
        }),
      });
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) return;
      setDialogError(err instanceof Error ? err.message : t("dialog.error"));
    } finally {
      setCreateBusy(false);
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

          {canCreateAssignment && (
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
                {t("newAssignmentButton")}
              </DialogTrigger>
              <DialogContent
                showCloseButton={false}
                className="border border-border-elevated bg-card text-card-foreground sm:max-w-lg"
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

                <form onSubmit={handleCreateAssignment} className="space-y-4">
                  {/* Player quick filter */}
                  <div className="space-y-1.5">
                    <Label htmlFor="assignment-player-search" className="text-xs">
                      {t("dialog.playerSearchLabel")}
                    </Label>
                    <div className="relative flex items-center">
                      <Search className="pointer-events-none absolute start-2.5 size-3.5 text-muted-foreground" />
                      <Input
                        id="assignment-player-search"
                        value={playerSearch}
                        onChange={(e) => setPlayerSearch(e.target.value)}
                        placeholder={t("dialog.playerSearchPlaceholder")}
                        className="h-8 border-border bg-secondary ps-8 text-xs text-foreground"
                      />
                    </div>
                  </div>

                  {/* Target Player */}
                  <div className="space-y-1.5">
                    <Label htmlFor="assignment-player" className="text-xs">
                      {t("dialog.playerLabel")}
                    </Label>
                    <Select
                      value={playerIdDraft}
                      onValueChange={(value) =>
                        setPlayerIdDraft(value ?? "")
                      }
                    >
                      <SelectTrigger
                        id="assignment-player"
                        className="h-9 w-full border-border bg-secondary text-xs text-foreground"
                      >
                        <SelectValue>
                          {selectedPlayer
                            ? `${selectedPlayer.fullName} (${selectedPlayer.primaryPosition} · ${
                                selectedPlayer.currentClub?.shortName ??
                                selectedPlayer.currentClub?.name ??
                                "—"
                              })`
                            : t("dialog.playerPlaceholder")}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="max-h-64 border border-border-elevated bg-popover text-popover-foreground">
                        {filteredPlayers.length === 0 ? (
                          <div className="px-2.5 py-2 text-xs text-muted-foreground">
                            {t("dialog.noPlayers")}
                          </div>
                        ) : (
                          filteredPlayers.map((p) => (
                            <SelectItem
                              key={p.id}
                              value={p.id}
                              className="text-xs"
                            >
                              {p.fullName} ({p.primaryPosition} ·{" "}
                              {p.currentClub?.shortName ??
                                p.currentClub?.name ??
                                "—"}
                              )
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Assignee */}
                  <div className="space-y-1.5">
                    <Label htmlFor="assignment-assignee" className="text-xs">
                      {t("dialog.assigneeLabel")}
                    </Label>
                    <Select
                      value={assigneeIdDraft}
                      onValueChange={(value) =>
                        setAssigneeIdDraft(value ?? "")
                      }
                    >
                      <SelectTrigger
                        id="assignment-assignee"
                        className="h-9 w-full border-border bg-secondary text-xs text-foreground"
                      >
                        <SelectValue>
                          {selectedAssignee
                            ? `${selectedAssignee.fullName} (${tCommon(
                                `roles.${selectedAssignee.role}`
                              )})`
                            : t("dialog.assigneePlaceholder")}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="border border-border-elevated bg-popover text-popover-foreground">
                        {members.length === 0 ? (
                          <div className="px-2.5 py-2 text-xs text-muted-foreground">
                            {t("dialog.noMembers")}
                          </div>
                        ) : (
                          members.map((m) => (
                            <SelectItem
                              key={m.userId}
                              value={m.userId}
                              className="text-xs"
                            >
                              {m.fullName} ({tCommon(`roles.${m.role}`)})
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Title */}
                  <div className="space-y-1.5">
                    <Label htmlFor="assignment-title" className="text-xs">
                      {t("dialog.titleLabel")}
                    </Label>
                    <Input
                      id="assignment-title"
                      required
                      minLength={2}
                      maxLength={160}
                      value={titleDraft}
                      onChange={(e) => setTitleDraft(e.target.value)}
                      placeholder={t("dialog.titlePlaceholder")}
                      className="h-9 border-border bg-secondary text-xs text-foreground"
                    />
                  </div>

                  {/* Priority & Due Date */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="assignment-priority" className="text-xs">
                        {t("dialog.priorityLabel")}
                      </Label>
                      <Select
                        value={priorityDraft}
                        onValueChange={(value) =>
                          setPriorityDraft(value as PriorityLevel)
                        }
                      >
                        <SelectTrigger
                          id="assignment-priority"
                          className="h-9 w-full border-border bg-secondary text-xs text-foreground"
                        >
                          <SelectValue>
                            {t(`priorities.${priorityDraft}`)}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent className="border border-border-elevated bg-popover text-popover-foreground">
                          {(["HIGH", "MEDIUM", "LOW"] as const).map((lvl) => (
                            <SelectItem
                              key={lvl}
                              value={lvl}
                              className="text-xs"
                            >
                              {t(`priorities.${lvl}`)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="assignment-due" className="text-xs">
                        {t("dialog.dueDateLabel")}
                      </Label>
                      <Input
                        id="assignment-due"
                        type="date"
                        value={dueDateDraft}
                        onChange={(e) => setDueDateDraft(e.target.value)}
                        className="h-9 border-border bg-secondary text-xs text-foreground"
                      />
                    </div>
                  </div>

                  {/* Focus Notes */}
                  <div className="space-y-1.5">
                    <Label htmlFor="assignment-notes" className="text-xs">
                      {t("dialog.notesLabel")}
                    </Label>
                    <Textarea
                      id="assignment-notes"
                      rows={3}
                      maxLength={2000}
                      value={notesDraft}
                      onChange={(e) => setNotesDraft(e.target.value)}
                      placeholder={t("dialog.notesPlaceholder")}
                      className="border-border bg-secondary text-xs text-foreground"
                    />
                  </div>

                  {dialogError && (
                    <p className="rounded border border-signal-crimson/35 bg-signal-crimson/10 px-3 py-2 text-xs text-signal-crimson">
                      {dialogError}
                    </p>
                  )}

                  <DialogFooter className="border-border bg-secondary/40">
                    <DialogClose
                      render={
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="border-border bg-secondary text-xs"
                        />
                      }
                    >
                      {t("dialog.cancel")}
                    </DialogClose>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={
                        createBusy ||
                        !playerIdDraft ||
                        !assigneeIdDraft ||
                        titleDraft.trim().length < 2
                      }
                      className="bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                    >
                      {createBusy
                        ? t("dialog.submitting")
                        : t("dialog.submit")}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          )}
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
              {feedback.type === "success" ? (
                <CheckCircle2 className="size-4 shrink-0" />
              ) : (
                <AlertCircle className="size-4 shrink-0" />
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

        {/* Status Filter Bar */}
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="me-1 text-xs font-medium text-muted-foreground">
              {t("filterLabel")}:
            </span>
            {STATUS_FILTERS.map((option) => {
              const active = statusFilter === option;
              return (
                <Button
                  key={option}
                  type="button"
                  variant={active ? "default" : "outline"}
                  size="sm"
                  onClick={() => setStatusFilter(option)}
                  className={cn(
                    "h-8 gap-1.5 text-xs",
                    active
                      ? "bg-primary font-semibold text-primary-foreground"
                      : "border-border bg-secondary text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span>{t(`statuses.${option}`)}</span>
                  <span
                    className={cn(
                      "rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums",
                      active
                        ? "bg-primary-foreground/15 text-primary-foreground"
                        : "bg-background/60 text-muted-foreground"
                    )}
                  >
                    {countsByStatus[option]}
                  </span>
                </Button>
              );
            })}
          </div>

          <p className="font-mono text-xs text-muted-foreground">
            {t("showingCount", {
              shown: filteredAssignments.length,
              total: assignments.length,
            })}
          </p>
        </div>

        {/* Loading */}
        {loading && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="h-52 animate-pulse rounded-xl border border-border bg-card" />
            <div className="h-52 animate-pulse rounded-xl border border-border bg-card" />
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
        {!loading && !error && filteredAssignments.length === 0 && (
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

        {/* Assignments Grid */}
        {!loading && !error && filteredAssignments.length > 0 && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filteredAssignments.map((assignment) => {
              const latestStat = assignment.player.seasonStats[0];
              const rating = latestStat?.scoutIqRating ?? null;
              const canEditStatus =
                canCreateAssignment || assignment.assignedToUserId === user?.id;

              return (
                <article
                  key={assignment.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5"
                >
                  <div className="space-y-3">
                    {/* Top badges */}
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant="outline"
                            className={cn(
                              "rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase",
                              getPriorityBadgeClass(assignment.priority)
                            )}
                          >
                            {t(`priorities.${assignment.priority}`)}
                          </Badge>
                          <Badge
                            variant="outline"
                            className={cn(
                              "rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold",
                              getStatusBadgeClass(assignment.status)
                            )}
                          >
                            {t(`statuses.${assignment.status}`)}
                          </Badge>
                          {assignment.player.isSynthetic && (
                            <Badge
                              variant="outline"
                              className="rounded border-signal-amber/35 bg-signal-amber/10 px-1.5 py-0.5 font-mono text-[10px] text-signal-amber"
                            >
                              {tCommon("syntheticDataBadge")}
                            </Badge>
                          )}
                        </div>
                        <h2 className="text-base font-semibold text-foreground">
                          {assignment.title}
                        </h2>
                      </div>

                      {rating !== null && (
                        <div
                          className={cn(
                            "flex shrink-0 flex-col items-end rounded-md border px-2 py-1",
                            getRatingBadgeClass(rating)
                          )}
                        >
                          <span className="font-mono text-[9px] tracking-wider uppercase opacity-80">
                            {t("card.ratingLabel")}
                          </span>
                          <span className="font-heading text-sm font-bold tabular-nums">
                            {rating.toFixed(1)}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Target Player Box */}
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-secondary/50 px-3 py-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Badge
                          variant="outline"
                          className="rounded border-border bg-card px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground"
                        >
                          {assignment.player.primaryPosition}
                        </Badge>
                        <div className="min-w-0">
                          <Link
                            href={`/players/${assignment.playerId}`}
                            className="block truncate text-sm font-semibold text-foreground transition-colors hover:text-primary"
                          >
                            {assignment.player.fullName}
                          </Link>
                          <p className="truncate text-[11px] text-muted-foreground">
                            {assignment.player.currentClub?.name ?? "—"} ·{" "}
                            {assignment.player.nationality}
                          </p>
                        </div>
                      </div>

                      <Link
                        href={`/players/${assignment.playerId}?tab=reports`}
                        className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded border border-primary/40 bg-primary/10 px-2.5 text-[11px] font-semibold text-primary transition-colors hover:bg-primary/20"
                      >
                        <FilePlus2 className="size-3.5" />
                        <span>{t("card.writeReport")}</span>
                      </Link>
                    </div>

                    {/* Notes */}
                    {assignment.notes && (
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {assignment.notes}
                      </p>
                    )}
                  </div>

                  {/* Metadata & Status Footer */}
                  <div className="flex flex-col gap-3 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <UserCheck className="size-3.5 text-primary" />
                        <span>
                          {t("card.assignedTo")}:{" "}
                          <strong className="font-medium text-foreground">
                            {assignment.assignedTo.fullName}
                          </strong>
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] tabular-nums">
                        <CalendarClock className="size-3.5 text-signal-cyan" />
                        <span>{formatDate(assignment.dueDate)}</span>
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {canEditStatus ? (
                        <Select
                          value={assignment.status}
                          disabled={updatingId === assignment.id}
                          onValueChange={(val) => {
                            if (val && val !== assignment.status) {
                              void handleStatusChange(
                                assignment.id,
                                val as AssignmentStatus
                              );
                            }
                          }}
                        >
                          <SelectTrigger
                            aria-label={t("card.statusLabel")}
                            className="h-8 min-w-36 border-border bg-secondary text-xs text-foreground"
                          >
                            <SelectValue>
                              {t(`statuses.${assignment.status}`)}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent className="border border-border-elevated bg-popover text-popover-foreground">
                            {ASSIGNMENT_STATUSES.map((st) => (
                              <SelectItem
                                key={st}
                                value={st}
                                className="text-xs"
                              >
                                {t(`statuses.${st}`)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {t("card.readOnlyStatus")}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
