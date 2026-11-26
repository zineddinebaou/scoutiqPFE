"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { SubscriptionLimitBanner } from "@/components/billing/SubscriptionLimitBanner";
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
import { Progress } from "@/components/ui/progress";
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
import { useAuth } from "@/context/AuthContext";
import { Link } from "@/i18n/navigation";
import { apiClient, ApiError } from "@/lib/api-client";
import type { WorkspaceRole } from "@/lib/auth-storage";
import { extractSubscriptionLimitError } from "@/lib/billing-errors";
import { cn } from "@/lib/utils";
import type { SubscriptionLimitErrorPayload } from "@/types/billing";
import type {
  AddedWorkspaceMemberResponse,
  AddWorkspaceMemberPayload,
  WorkspaceMemberDto,
  WorkspaceMembersResponse,
} from "@/types/workspaces";

const ALL_ROLES: WorkspaceRole[] = [
  "CLUB_ADMIN",
  "SPORTING_DIRECTOR",
  "HEAD_SCOUT",
  "SCOUT",
  "ANALYST",
  "VIEWER",
];

function getRoleBadgeClass(role: WorkspaceRole): string {
  switch (role) {
    case "CLUB_ADMIN":
      return "border-signal-emerald/40 bg-signal-emerald/15 text-signal-emerald";
    case "SPORTING_DIRECTOR":
    case "HEAD_SCOUT":
      return "border-signal-cyan/40 bg-signal-cyan/15 text-signal-cyan";
    case "SCOUT":
    case "ANALYST":
      return "border-border bg-secondary text-foreground";
    case "VIEWER":
      return "border-border bg-secondary/60 text-muted-foreground";
  }
}

export function TeamManagementView() {
  const locale = useLocale();
  const t = useTranslations("Team");
  const tCommon = useTranslations("Common");
  const { isHydrated, isAuthenticated, user, activeWorkspace, activeWorkspaceId } =
    useAuth();

  const [roster, setRoster] = React.useState<WorkspaceMembersResponse | null>(
    null
  );
  const [reloadNonce, setReloadNonce] = React.useState(0);
  const [resolvedKey, setResolvedKey] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [limitError, setLimitError] =
    React.useState<SubscriptionLimitErrorPayload | null>(null);

  // Add Member Dialog State
  const [addOpen, setAddOpen] = React.useState(false);
  const [emailDraft, setEmailDraft] = React.useState("");
  const [fullNameDraft, setFullNameDraft] = React.useState("");
  const [roleDraft, setRoleDraft] = React.useState<WorkspaceRole>("SCOUT");
  const [passwordDraft, setPasswordDraft] = React.useState("");
  const [addBusy, setAddBusy] = React.useState(false);
  const [dialogError, setDialogError] = React.useState<string | null>(null);
  const [dialogLimitError, setDialogLimitError] =
    React.useState<SubscriptionLimitErrorPayload | null>(null);

  // Role & Removal State
  const [updatingMemberId, setUpdatingMemberId] = React.useState<string | null>(
    null
  );
  const [memberToRemove, setMemberToRemove] =
    React.useState<WorkspaceMemberDto | null>(null);
  const [removingBusy, setRemovingBusy] = React.useState(false);

  const currentRole = activeWorkspace?.role ?? "VIEWER";
  const isAdmin = currentRole === "CLUB_ADMIN";
  const canInviteMembers =
    currentRole === "CLUB_ADMIN" || currentRole === "SPORTING_DIRECTOR";

  const requestKey =
    isHydrated && isAuthenticated
      ? `${activeWorkspaceId ?? "none"}:${reloadNonce}`
      : null;

  React.useEffect(() => {
    if (!requestKey) return;
    let cancelled = false;

    apiClient
      .get<WorkspaceMembersResponse>("/workspaces/members")
      .then((data) => {
        if (cancelled) return;
        setRoster(data);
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

  const adminCount = React.useMemo(
    () =>
      roster?.members.filter((m) => m.role === "CLUB_ADMIN").length ?? 0,
    [roster]
  );

  const formatDate = (iso: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
      new Date(iso)
    );

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canInviteMembers) return;

    setAddBusy(true);
    setDialogError(null);
    setDialogLimitError(null);
    setFeedback(null);

    const payload: AddWorkspaceMemberPayload = {
      email: emailDraft.trim(),
      fullName: fullNameDraft.trim(),
      role: roleDraft,
      temporaryPassword: passwordDraft.trim() || undefined,
    };

    try {
      const created = await apiClient.post<AddedWorkspaceMemberResponse>(
        "/workspaces/members",
        payload
      );
      setRoster((prev) =>
        prev
          ? {
              ...prev,
              members: [...prev.members, created],
              currentMembers: prev.currentMembers + 1,
            }
          : prev
      );
      setEmailDraft("");
      setFullNameDraft("");
      setRoleDraft("SCOUT");
      setPasswordDraft("");
      setLimitError(null);
      setAddOpen(false);
      setFeedback({
        type: "success",
        text: created.createdNewAccount
          ? t("dialog.successNewAccount", { name: created.fullName })
          : t("dialog.successExisting", { name: created.fullName }),
      });
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) return;
      const limitPayload = extractSubscriptionLimitError(err);
      if (limitPayload) {
        setDialogLimitError(limitPayload);
        setLimitError(limitPayload);
      } else {
        setDialogError(err instanceof Error ? err.message : t("dialog.error"));
      }
    } finally {
      setAddBusy(false);
    }
  };

  const handleRoleChange = async (
    member: WorkspaceMemberDto,
    nextRole: WorkspaceRole
  ) => {
    if (!isAdmin || nextRole === member.role) return;

    setUpdatingMemberId(member.id);
    setFeedback(null);

    try {
      const updated = await apiClient.patch<WorkspaceMemberDto>(
        `/workspaces/members/${member.id}/role`,
        { role: nextRole }
      );
      setRoster((prev) =>
        prev
          ? {
              ...prev,
              members: prev.members.map((m) =>
                m.id === member.id ? updated : m
              ),
            }
          : prev
      );
      setFeedback({
        type: "success",
        text: t("feedback.roleUpdated", {
          name: updated.fullName,
          role: tCommon(`roles.${updated.role}`),
        }),
      });
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) return;
      setFeedback({
        type: "error",
        text:
          err instanceof Error ? err.message : t("feedback.roleUpdateError"),
      });
    } finally {
      setUpdatingMemberId(null);
    }
  };

  const handleConfirmRemove = async () => {
    if (!isAdmin || !memberToRemove) return;

    setRemovingBusy(true);
    setFeedback(null);

    try {
      await apiClient.delete(`/workspaces/members/${memberToRemove.id}`);
      const removedName = memberToRemove.fullName;
      setRoster((prev) =>
        prev
          ? {
              ...prev,
              members: prev.members.filter((m) => m.id !== memberToRemove.id),
              currentMembers: Math.max(0, prev.currentMembers - 1),
            }
          : prev
      );
      setMemberToRemove(null);
      setFeedback({
        type: "success",
        text: t("feedback.memberRemoved", { name: removedName }),
      });
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) return;
      setMemberToRemove(null);
      setFeedback({
        type: "error",
        text:
          err instanceof Error ? err.message : t("feedback.memberRemoveError"),
      });
    } finally {
      setRemovingBusy(false);
    }
  };

  const seatPct =
    roster && roster.maxMembers && roster.maxMembers > 0
      ? Math.min(
          100,
          Math.round((roster.currentMembers / roster.maxMembers) * 100)
        )
      : 0;
  const seatsAtCapacity = Boolean(
    roster &&
      roster.maxMembers !== null &&
      roster.currentMembers >= roster.maxMembers
  );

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

          {canInviteMembers && (
            <Dialog
              open={addOpen}
              onOpenChange={(open) => {
                setAddOpen(open);
                if (open) {
                  setDialogError(null);
                  setDialogLimitError(null);
                }
              }}
            >
              <DialogTrigger
                render={
                  <Button
                    size="sm"
                    className="h-9 gap-1.5 self-start bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 sm:self-auto"
                  />
                }
              >
                <Plus className="size-4" />
                {t("addMemberButton")}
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

                <form onSubmit={handleAddMember} className="space-y-4">
                  {dialogLimitError && (
                    <SubscriptionLimitBanner limitError={dialogLimitError} />
                  )}

                  <div className="space-y-1.5">
                    <Label htmlFor="member-email" className="text-xs">
                      {t("dialog.emailLabel")}
                    </Label>
                    <Input
                      id="member-email"
                      type="email"
                      required
                      value={emailDraft}
                      onChange={(e) => setEmailDraft(e.target.value)}
                      placeholder={t("dialog.emailPlaceholder")}
                      className="h-9 border-border bg-secondary text-xs text-foreground"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="member-fullName" className="text-xs">
                      {t("dialog.fullNameLabel")}
                    </Label>
                    <Input
                      id="member-fullName"
                      required
                      minLength={2}
                      maxLength={120}
                      value={fullNameDraft}
                      onChange={(e) => setFullNameDraft(e.target.value)}
                      placeholder={t("dialog.fullNamePlaceholder")}
                      className="h-9 border-border bg-secondary text-xs text-foreground"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="member-role" className="text-xs">
                      {t("dialog.roleLabel")}
                    </Label>
                    <Select
                      value={roleDraft}
                      onValueChange={(value) =>
                        setRoleDraft(value as WorkspaceRole)
                      }
                    >
                      <SelectTrigger
                        id="member-role"
                        className="h-9 w-full border-border bg-secondary text-xs text-foreground"
                      >
                        <SelectValue>
                          {tCommon(`roles.${roleDraft}`)}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent className="border border-border-elevated bg-popover text-popover-foreground">
                        {ALL_ROLES.map((r) => (
                          <SelectItem key={r} value={r} className="text-xs">
                            {tCommon(`roles.${r}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="member-password" className="text-xs">
                      {t("dialog.passwordLabel")}
                    </Label>
                    <Input
                      id="member-password"
                      type="password"
                      minLength={8}
                      maxLength={128}
                      value={passwordDraft}
                      onChange={(e) => setPasswordDraft(e.target.value)}
                      placeholder={t("dialog.passwordPlaceholder")}
                      className="h-9 border-border bg-secondary text-xs text-foreground"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      {t("dialog.passwordHint")}
                    </p>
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
                        addBusy ||
                        !emailDraft.trim() ||
                        fullNameDraft.trim().length < 2
                      }
                      className="bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                    >
                      {addBusy ? t("dialog.submitting") : t("dialog.submit")}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Subscription Seat Limit Banner (triggered on 403 SUBSCRIPTION_LIMIT_REACHED) */}
        {limitError && (
          <SubscriptionLimitBanner
            limitError={limitError}
            onDismiss={() => setLimitError(null)}
          />
        )}

        {/* Role Notices */}
        {!canInviteMembers && (
          <div className="flex items-start gap-2.5 rounded-lg border border-border bg-secondary/60 px-4 py-3 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-signal-cyan" />
            <span>
              {t("readOnlyNotice", {
                role: tCommon(`roles.${currentRole}`),
              })}
            </span>
          </div>
        )}

        {currentRole === "SPORTING_DIRECTOR" && (
          <div className="flex items-start gap-2.5 rounded-lg border border-border bg-secondary/60 px-4 py-3 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-signal-cyan" />
            <span>{t("directorNotice")}</span>
          </div>
        )}

        {/* Status Feedback */}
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

        {/* Loading */}
        {loading && (
          <div className="space-y-4">
            <div className="h-28 animate-pulse rounded-xl border border-border bg-card" />
            <div className="h-64 animate-pulse rounded-xl border border-border bg-card" />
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

        {/* Loaded Seat Quota + Members Table */}
        {!loading && !error && roster && (
          <>
            {/* Seat Usage Meter */}
            <section className="rounded-xl border border-border bg-card p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-9 items-center justify-center rounded-lg border border-border bg-secondary text-primary">
                    <Users className="size-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">
                      {t("seatQuota.title")}
                    </h2>
                    <p className="font-mono text-xs text-muted-foreground tabular-nums">
                      {roster.maxMembers === null
                        ? t("seatQuota.usedUnlimited", {
                            used: roster.currentMembers,
                          })
                        : t("seatQuota.usedOfMax", {
                            used: roster.currentMembers,
                            max: roster.maxMembers,
                          })}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {roster.maxMembers === null ? (
                    <Badge
                      variant="outline"
                      className="rounded border-signal-emerald/35 bg-signal-emerald/15 px-2 py-0.5 font-mono text-[11px] text-signal-emerald"
                    >
                      {t("seatQuota.unlimitedTag")}
                    </Badge>
                  ) : (
                    <span
                      className={cn(
                        "font-mono text-xs font-semibold tabular-nums",
                        seatsAtCapacity
                          ? "text-signal-amber"
                          : "text-signal-emerald"
                      )}
                    >
                      {seatPct}%
                    </span>
                  )}

                  {seatsAtCapacity && (
                    <Link
                      href="/billing"
                      className="inline-flex h-8 items-center gap-1 rounded bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                    >
                      <span>{t("seatQuota.upgradeLink")}</span>
                      <ArrowUpRight className="size-3.5 rtl:-scale-x-100" />
                    </Link>
                  )}
                </div>
              </div>

              {roster.maxMembers !== null && (
                <div className="mt-4 space-y-2">
                  <Progress
                    value={seatPct}
                    className={cn(
                      "h-2 bg-secondary",
                      seatsAtCapacity
                        ? "[&_[data-slot=progress-indicator]]:bg-signal-amber"
                        : seatPct >= 80
                          ? "[&_[data-slot=progress-indicator]]:bg-signal-cyan"
                          : "[&_[data-slot=progress-indicator]]:bg-signal-emerald"
                    )}
                  />
                  {seatsAtCapacity && (
                    <p className="flex items-center gap-1.5 text-xs text-signal-amber">
                      <AlertTriangle className="size-3.5 shrink-0" />
                      <span>{t("seatQuota.limitReachedHint")}</span>
                    </p>
                  )}
                </div>
              )}
            </section>

            {/* Members Table */}
            <div className="overflow-hidden rounded-xl border border-border bg-card">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-secondary/60">
                    <TableRow className="border-border hover:bg-transparent">
                      <TableHead className="text-start text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {t("table.member")}
                      </TableHead>
                      <TableHead className="text-start text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {t("table.role")}
                      </TableHead>
                      <TableHead className="text-center text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {t("table.status")}
                      </TableHead>
                      <TableHead className="text-end text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {t("table.joinedAt")}
                      </TableHead>
                      {isAdmin && (
                        <TableHead className="text-end text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                          {t("table.actions")}
                        </TableHead>
                      )}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {roster.members.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={isAdmin ? 5 : 4}
                          className="py-10 text-center text-xs text-muted-foreground"
                        >
                          {t("table.empty")}
                        </TableCell>
                      </TableRow>
                    ) : (
                      roster.members.map((member) => {
                        const isSelf = member.userId === user?.id;
                        const isLastAdmin =
                          member.role === "CLUB_ADMIN" && adminCount <= 1;

                        return (
                          <TableRow
                            key={member.id}
                            className="border-border/70 transition-colors hover:bg-secondary/40"
                          >
                            <TableCell className="py-3">
                              <div className="space-y-0.5">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-semibold text-foreground">
                                    {member.fullName}
                                  </span>
                                  {isSelf && (
                                    <Badge
                                      variant="outline"
                                      className="rounded border-primary/40 bg-primary/10 px-1.5 py-0 font-mono text-[9px] text-primary"
                                    >
                                      {t("table.youBadge")}
                                    </Badge>
                                  )}
                                </div>
                                <p className="font-mono text-[11px] text-muted-foreground">
                                  {member.email}
                                </p>
                              </div>
                            </TableCell>

                            <TableCell className="py-3">
                              {isAdmin ? (
                                <Select
                                  value={member.role}
                                  disabled={
                                    updatingMemberId === member.id ||
                                    isLastAdmin
                                  }
                                  onValueChange={(next) => {
                                    if (next && next !== member.role) {
                                      void handleRoleChange(
                                        member,
                                        next as WorkspaceRole
                                      );
                                    }
                                  }}
                                >
                                  <SelectTrigger
                                    aria-label={t("table.changeRoleAria", {
                                      name: member.fullName,
                                    })}
                                    className="h-8 min-w-44 border-border bg-secondary text-xs text-foreground"
                                  >
                                    <SelectValue>
                                      {tCommon(`roles.${member.role}`)}
                                    </SelectValue>
                                  </SelectTrigger>
                                  <SelectContent className="border border-border-elevated bg-popover text-popover-foreground">
                                    {ALL_ROLES.map((r) => (
                                      <SelectItem
                                        key={r}
                                        value={r}
                                        className="text-xs"
                                      >
                                        {tCommon(`roles.${r}`)}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              ) : (
                                <Badge
                                  variant="outline"
                                  className={cn(
                                    "rounded px-2 py-0.5 font-mono text-[11px]",
                                    getRoleBadgeClass(member.role)
                                  )}
                                >
                                  {tCommon(`roles.${member.role}`)}
                                </Badge>
                              )}
                            </TableCell>

                            <TableCell className="py-3 text-center">
                              <Badge
                                variant="outline"
                                className={cn(
                                  "rounded px-2 py-0.5 font-mono text-[10px]",
                                  member.isActive
                                    ? "border-signal-emerald/35 bg-signal-emerald/15 text-signal-emerald"
                                    : "border-border bg-secondary text-muted-foreground"
                                )}
                              >
                                {member.isActive
                                  ? t("table.activeStatus")
                                  : t("table.inactiveStatus")}
                              </Badge>
                            </TableCell>

                            <TableCell className="py-3 text-end font-mono text-xs text-muted-foreground tabular-nums">
                              {formatDate(member.joinedAt)}
                            </TableCell>

                            {isAdmin && (
                              <TableCell className="py-3 text-end">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  disabled={isLastAdmin}
                                  onClick={() => setMemberToRemove(member)}
                                  className="h-8 gap-1.5 text-xs text-signal-crimson hover:bg-signal-crimson/10 hover:text-signal-crimson disabled:opacity-40"
                                >
                                  <Trash2 className="size-3.5" />
                                  <span>{t("table.removeButton")}</span>
                                </Button>
                              </TableCell>
                            )}
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </>
        )}

        {/* Localized Remove Member Confirmation Dialog */}
        <Dialog
          open={Boolean(memberToRemove)}
          onOpenChange={(open) => {
            if (!open && !removingBusy) {
              setMemberToRemove(null);
            }
          }}
        >
          <DialogContent
            showCloseButton={false}
            className="border border-border-elevated bg-card text-card-foreground sm:max-w-md"
          >
            <DialogHeader>
              <DialogTitle className="text-base font-semibold text-foreground">
                {t("feedback.confirmRemoveTitle")}
              </DialogTitle>
              <DialogDescription className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {memberToRemove
                  ? t("feedback.confirmRemoveDescription", {
                      name: memberToRemove.fullName,
                      email: memberToRemove.email,
                    })
                  : ""}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="border-border bg-secondary/40">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={removingBusy}
                onClick={() => setMemberToRemove(null)}
                className="border-border bg-secondary text-xs"
              >
                {t("feedback.confirmRemoveCancel")}
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={removingBusy}
                onClick={() => void handleConfirmRemove()}
                className="text-xs font-semibold"
              >
                {removingBusy
                  ? t("table.removing")
                  : t("feedback.confirmRemoveAction")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppShell>
  );
}
