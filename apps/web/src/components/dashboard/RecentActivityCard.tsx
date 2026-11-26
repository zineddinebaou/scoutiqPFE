"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Activity, ArrowUpRight, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import {
  formatRelativeActivityTime,
  getActivityBadgeStyle,
  resolveActivityActionKey,
} from "@/lib/activity-format";
import { apiClient, ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type { WorkspaceActivityResponse } from "@/types/workspaces";

interface RecentActivityCardProps {
  workspaceId: string | null;
}

export function RecentActivityCard({ workspaceId }: RecentActivityCardProps) {
  const locale = useLocale();
  const t = useTranslations("Activity");

  const [data, setData] = React.useState<WorkspaceActivityResponse | null>(
    null
  );
  const [reloadNonce, setReloadNonce] = React.useState(0);
  const [resolvedKey, setResolvedKey] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const requestKey = workspaceId ? `${workspaceId}:${reloadNonce}` : null;

  React.useEffect(() => {
    if (!requestKey) return;
    let cancelled = false;

    apiClient
      .get<WorkspaceActivityResponse>("/workspaces/activity")
      .then((res) => {
        if (cancelled) return;
        setData(res);
        setError(null);
        setResolvedKey(requestKey);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) return;
        setError(err instanceof Error ? err.message : t("error"));
        setResolvedKey(requestKey);
      });

    return () => {
      cancelled = true;
    };
  }, [requestKey, t]);

  const loading = requestKey !== null && resolvedKey !== requestKey;
  const items = data?.items.slice(0, 6) ?? [];

  return (
    <section className="rounded-lg border border-border bg-card p-5">
      <div className="mb-3.5 flex items-start justify-between gap-2 border-b border-border pb-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Activity className="size-4 text-primary" />
            <h2 className="font-heading text-sm font-semibold text-foreground">
              {t("dashboardTitle")}
            </h2>
          </div>
          <p className="text-[11px] text-muted-foreground">
            {t("dashboardSubtitle")}
          </p>
        </div>

        <Link
          href="/team"
          className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-primary hover:underline"
        >
          <span>{t("viewAllTeam")}</span>
          <ArrowUpRight className="size-3 rtl:-scale-x-100" />
        </Link>
      </div>

      {loading && (
        <div className="space-y-2.5">
          <div className="h-12 animate-pulse rounded border border-border bg-secondary/40" />
          <div className="h-12 animate-pulse rounded border border-border bg-secondary/40" />
        </div>
      )}

      {!loading && error && (
        <div className="flex items-center justify-between gap-2 rounded border border-signal-crimson/35 bg-signal-crimson/10 px-3 py-2 text-xs text-signal-crimson">
          <span>{error}</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="h-7 gap-1 px-2 text-xs"
          >
            <RefreshCw className="size-3" />
            {t("retry")}
          </Button>
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <p className="py-6 text-center text-xs text-muted-foreground">
          {t("empty")}
        </p>
      )}

      {!loading && !error && items.length > 0 && (
        <div className="divide-y divide-border/70">
          {items.map((item) => {
            const style = getActivityBadgeStyle(item.actionType);
            const Icon = style.icon;
            const actionKey = resolveActivityActionKey(item.actionType);
            const href = item.entityLink || "/";

            return (
              <Link
                key={item.id}
                href={href}
                className="flex items-start gap-2.5 py-2.5 transition-colors first:pt-0 last:pb-0 hover:bg-secondary/30"
              >
                <span
                  className={cn(
                    "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded border",
                    style.colorClass
                  )}
                >
                  <Icon className="size-3.5" />
                </span>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-[10px] font-semibold text-primary uppercase">
                      {t(`actions.${actionKey}`)}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-muted-foreground tabular-nums">
                      {formatRelativeActivityTime(item.createdAt, locale)}
                    </span>
                  </div>
                  <p className="truncate text-xs font-medium text-foreground">
                    {item.entityTitle}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {t("byActor", {
                      name: item.actor?.fullName ?? t("systemActor"),
                    })}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
