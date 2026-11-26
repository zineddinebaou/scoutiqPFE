"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircle,
  ArrowUpRight,
  Bell,
  CheckCheck,
  RefreshCw,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/context/AuthContext";
import { Link } from "@/i18n/navigation";
import {
  formatRelativeActivityTime,
  getActivityBadgeStyle,
  resolveActivityActionKey,
} from "@/lib/activity-format";
import {
  markAllWorkspaceActivityRead,
  refreshWorkspaceActivity,
  useWorkspaceActivityStore,
} from "@/lib/activity-store";
import { cn } from "@/lib/utils";
import type { WorkspaceActivityAction } from "@/types/workspaces";

type NotificationCategory =
  | "ALL"
  | "ASSIGNMENTS"
  | "SCOUTING_PIPELINE"
  | "TEAM_BILLING";

const CATEGORY_TABS: NotificationCategory[] = [
  "ALL",
  "ASSIGNMENTS",
  "SCOUTING_PIPELINE",
  "TEAM_BILLING",
];

const CATEGORY_ACTION_MAP: Record<
  Exclude<NotificationCategory, "ALL">,
  ReadonlySet<WorkspaceActivityAction>
> = {
  ASSIGNMENTS: new Set(["ASSIGNMENT_CREATED", "ASSIGNMENT_COMPLETED"]),
  SCOUTING_PIPELINE: new Set([
    "REPORT_CREATED",
    "MATCH_LOG_CREATED",
    "PIPELINE_MOVED",
  ]),
  TEAM_BILLING: new Set([
    "MEMBER_ADDED",
    "SUBSCRIPTION_UPDATED",
    "WORKSPACE_UPDATED",
    "DATA_EXPORTED",
  ]),
};

export function NotificationsView() {
  const locale = useLocale();
  const t = useTranslations("Activity");
  const { isHydrated, isAuthenticated, activeWorkspaceId } = useAuth();
  const activityStore = useWorkspaceActivityStore();

  const [category, setCategory] = React.useState<NotificationCategory>("ALL");
  const [unreadOnly, setUnreadOnly] = React.useState(false);
  const [markingRead, setMarkingRead] = React.useState(false);

  React.useEffect(() => {
    if (isHydrated && isAuthenticated && activeWorkspaceId) {
      void refreshWorkspaceActivity(activeWorkspaceId);
    }
  }, [isHydrated, isAuthenticated, activeWorkspaceId]);

  const items = React.useMemo(
    () => activityStore.data?.items ?? [],
    [activityStore.data]
  );
  const unreadCount = activityStore.data?.unreadCount ?? 0;
  const loading =
    activityStore.loading && activityStore.data === null;
  const error = activityStore.error;

  const countsByCategory = React.useMemo(() => {
    const counts: Record<NotificationCategory, number> = {
      ALL: items.length,
      ASSIGNMENTS: 0,
      SCOUTING_PIPELINE: 0,
      TEAM_BILLING: 0,
    };

    for (const item of items) {
      if (CATEGORY_ACTION_MAP.ASSIGNMENTS.has(item.actionType)) {
        counts.ASSIGNMENTS += 1;
      } else if (CATEGORY_ACTION_MAP.SCOUTING_PIPELINE.has(item.actionType)) {
        counts.SCOUTING_PIPELINE += 1;
      } else if (CATEGORY_ACTION_MAP.TEAM_BILLING.has(item.actionType)) {
        counts.TEAM_BILLING += 1;
      }
    }
    return counts;
  }, [items]);

  const filteredItems = React.useMemo(() => {
    return items.filter((item) => {
      const matchesCategory =
        category === "ALL" ||
        CATEGORY_ACTION_MAP[category].has(item.actionType);
      const matchesUnread = !unreadOnly || !item.isRead;
      return matchesCategory && matchesUnread;
    });
  }, [items, category, unreadOnly]);

  const handleMarkAllRead = async () => {
    if (markingRead || unreadCount === 0) return;
    setMarkingRead(true);
    try {
      await markAllWorkspaceActivityRead();
    } finally {
      setMarkingRead(false);
    }
  };

  const formatAbsoluteTimestamp = (iso: string) =>
    new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <Bell className="size-5 text-primary" />
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                {t("pageTitle")}
              </h1>
              <Badge
                variant="outline"
                className={cn(
                  "rounded px-2 py-0.5 font-mono text-[11px] tabular-nums",
                  unreadCount > 0
                    ? "border-signal-amber/40 bg-signal-amber/15 text-signal-amber"
                    : "border-border bg-secondary text-muted-foreground"
                )}
              >
                {unreadCount > 0
                  ? t("unreadCount", { count: unreadCount })
                  : t("allCaughtUp")}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">{t("pageSubtitle")}</p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={markingRead || unreadCount === 0}
            onClick={() => void handleMarkAllRead()}
            className="h-9 gap-1.5 self-start border-border bg-secondary px-3.5 text-xs font-semibold text-foreground hover:border-border-elevated hover:bg-accent disabled:opacity-50 sm:self-auto"
          >
            <CheckCheck className="size-4 text-primary" />
            <span>
              {markingRead ? t("markingRead") : t("markAllRead")}
            </span>
          </Button>
        </div>

        {/* Category Tabs + Unread-Only Toggle */}
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label={t("pageTitle")}
            className="flex flex-wrap items-center gap-2"
          >
            {CATEGORY_TABS.map((tab) => {
              const active = category === tab;
              return (
                <Button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  variant={active ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCategory(tab)}
                  className={cn(
                    "h-8 gap-1.5 text-xs",
                    active
                      ? "bg-primary font-semibold text-primary-foreground"
                      : "border-border bg-secondary text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span>{t(`categories.${tab}`)}</span>
                  <span
                    className={cn(
                      "rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums",
                      active
                        ? "bg-primary-foreground/15 text-primary-foreground"
                        : "bg-background/60 text-muted-foreground"
                    )}
                  >
                    {countsByCategory[tab]}
                  </span>
                </Button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
              <Checkbox
                checked={unreadOnly}
                onCheckedChange={(checked) => setUnreadOnly(Boolean(checked))}
              />
              <span>{t("unreadOnlyLabel")}</span>
            </label>

            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {t("showingCount", {
                shown: filteredItems.length,
                total: items.length,
              })}
            </span>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="space-y-3">
            <div className="h-20 animate-pulse rounded-xl border border-border bg-card" />
            <div className="h-20 animate-pulse rounded-xl border border-border bg-card" />
            <div className="h-20 animate-pulse rounded-xl border border-border bg-card" />
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-signal-crimson/35 bg-card px-6 py-14 text-center">
            <AlertCircle className="mb-3 size-8 text-signal-crimson" />
            <p className="text-sm font-semibold text-foreground">{t("error")}</p>
            <p className="mt-1 text-xs text-muted-foreground">{error}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refreshWorkspaceActivity(activeWorkspaceId)}
              className="mt-4 h-8 gap-1.5 border-border bg-secondary text-xs"
            >
              <RefreshCw className="size-3.5" />
              {t("retry")}
            </Button>
          </div>
        )}

        {/* Empty States */}
        {!loading && !error && filteredItems.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-16 text-center">
            <Bell className="mb-3 size-9 text-primary/70" />
            <p className="text-sm font-semibold text-foreground">
              {items.length === 0 ? t("empty") : t("emptyFiltered")}
            </p>
          </div>
        )}

        {/* Chronological Audit Feed */}
        {!loading && !error && filteredItems.length > 0 && (
          <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {filteredItems.map((item) => {
              const style = getActivityBadgeStyle(item.actionType);
              const Icon = style.icon;
              const actionKey = resolveActivityActionKey(item.actionType);
              const href = item.entityLink || "/";

              return (
                <div
                  key={item.id}
                  className={cn(
                    "flex flex-col gap-3 px-5 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between",
                    !item.isRead
                      ? "bg-secondary/45 hover:bg-secondary/70"
                      : "hover:bg-secondary/30"
                  )}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-2 size-2 shrink-0 rounded-full",
                        !item.isRead ? "bg-signal-amber" : "bg-border"
                      )}
                    />

                    <span
                      className={cn(
                        "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border",
                        style.colorClass
                      )}
                    >
                      <Icon className="size-4" />
                    </span>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant="outline"
                          className={cn(
                            "rounded px-1.5 py-0 font-mono text-[10px] font-semibold uppercase",
                            style.colorClass
                          )}
                        >
                          {t(`actions.${actionKey}`)}
                        </Badge>
                        <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                          {formatRelativeActivityTime(item.createdAt, locale)}
                        </span>
                        <span className="hidden font-mono text-[10px] text-muted-foreground/80 tabular-nums sm:inline">
                          · {formatAbsoluteTimestamp(item.createdAt)}
                        </span>
                      </div>

                      <p className="text-sm font-semibold text-foreground">
                        {item.entityTitle}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        {t("byActor", {
                          name: item.actor?.fullName ?? t("systemActor"),
                        })}
                      </p>
                    </div>
                  </div>

                  <Link
                    href={href}
                    className="inline-flex h-8 shrink-0 items-center gap-1.5 self-start rounded border border-border bg-secondary px-3 text-xs font-medium text-foreground transition-colors hover:border-border-elevated hover:bg-accent sm:self-auto"
                  >
                    <span>{t("openItem")}</span>
                    <ArrowUpRight className="size-3.5 text-primary rtl:-scale-x-100" />
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
