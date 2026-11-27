"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircle,
  Clock,
  Compass,
  Crosshair,
  GitCompareArrows,
  RefreshCw,
  Shield,
  Sparkles,
  TrendingUp,
  UserRound,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { Link } from "@/i18n/navigation";
import { apiClient, ApiError } from "@/lib/api-client";
import { getContractStatus } from "@/lib/contract-status";
import { getRatingBadgeClass } from "@/lib/player-metrics";
import { cn } from "@/lib/utils";
import type {
  ContractStatusFilter,
  DiscoveryCohortsResponse,
  DiscoveryPlayerItem,
  PlayerScopeFilter,
} from "@/types/players";

const DISCOVERY_SCOPES: PlayerScopeFilter[] = ["ALL", "GLOBAL", "PRIVATE"];
const DISCOVERY_CONTRACT_FILTERS: ContractStatusFilter[] = [
  "ALL",
  "EXPIRING_6M",
  "FREE_AGENT",
];

type CohortKey =
  | "u21Talents"
  | "progressivePassers"
  | "clinicalAttackers"
  | "ballWinners";

const COHORT_SPECS: Array<{
  key: CohortKey;
  icon: React.ComponentType<{ className?: string }>;
  accentClass: string;
}> = [
  {
    key: "u21Talents",
    icon: Sparkles,
    accentClass: "text-signal-emerald",
  },
  {
    key: "progressivePassers",
    icon: TrendingUp,
    accentClass: "text-signal-cyan",
  },
  {
    key: "clinicalAttackers",
    icon: Crosshair,
    accentClass: "text-signal-amber",
  },
  {
    key: "ballWinners",
    icon: Shield,
    accentClass: "text-signal-emerald",
  },
];

export function DiscoveryView() {
  const locale = useLocale();
  const t = useTranslations("Discovery");
  const tPlayers = useTranslations("Players");
  const { formatMoney } = useCurrency();
  const { isHydrated, isAuthenticated, activeWorkspaceId } = useAuth();

  const [scope, setScope] = React.useState<PlayerScopeFilter>("ALL");
  const [contractStatus, setContractStatus] =
    React.useState<ContractStatusFilter>("ALL");
  const [cohorts, setCohorts] =
    React.useState<DiscoveryCohortsResponse | null>(null);
  const [reloadNonce, setReloadNonce] = React.useState(0);
  const [resolvedKey, setResolvedKey] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const requestKey =
    isHydrated && isAuthenticated
      ? `${activeWorkspaceId ?? "none"}:${scope}:${contractStatus}:${reloadNonce}`
      : null;

  React.useEffect(() => {
    if (!requestKey) return;
    let cancelled = false;

    const params = new URLSearchParams();
    if (scope !== "ALL") params.set("scope", scope);
    if (contractStatus !== "ALL") params.set("contractStatus", contractStatus);
    const querySuffix = params.toString() ? `?${params.toString()}` : "";

    apiClient
      .get<DiscoveryCohortsResponse>(`/players/discovery${querySuffix}`)
      .then((data) => {
        if (cancelled) return;
        setCohorts(data);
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
  }, [requestKey, scope, contractStatus, t]);

  const loading = requestKey !== null && resolvedKey !== requestKey;

  const formatHighlightNumber = (player: DiscoveryPlayerItem): string => {
    if (player.highlightMetric.per90 !== null) {
      return player.highlightMetric.per90.toFixed(2);
    }
    return player.highlightMetric.value.toFixed(1);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Compass className="size-5 text-primary" />
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                {t("title")}
              </h1>
            </div>
            <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-md border border-border bg-secondary p-1">
              {DISCOVERY_CONTRACT_FILTERS.map((contractOpt) => {
                const active = contractStatus === contractOpt;
                return (
                  <button
                    key={contractOpt}
                    type="button"
                    onClick={() => setContractStatus(contractOpt)}
                    className={cn(
                      "rounded px-2.5 py-1 text-[11px] font-medium transition-colors",
                      active
                        ? "bg-signal-amber/15 text-signal-amber"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {tPlayers(`filters.contractOptions.${contractOpt}`)}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 rounded-md border border-border bg-secondary p-1">
              {DISCOVERY_SCOPES.map((scopeValue) => {
                const active = scope === scopeValue;
                return (
                  <button
                    key={scopeValue}
                    type="button"
                    onClick={() => setScope(scopeValue)}
                    className={cn(
                      "rounded px-2.5 py-1 text-[11px] font-medium transition-colors",
                      active
                        ? "bg-primary/15 text-primary"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {t(`scopes.${scopeValue}`)}
                  </button>
                );
              })}
            </div>

            <Badge
              variant="outline"
              className="inline-flex h-8 items-center gap-1.5 self-start rounded-md border-border bg-secondary px-3 font-mono text-[11px] text-muted-foreground sm:self-auto"
            >
              <Clock className="size-3.5 text-signal-cyan" />
              <span className="tabular-nums">
                {t("sampleFilterNotice", {
                  minutes: (cohorts?.minMinutesThreshold ?? 270).toLocaleString(
                    locale
                  ),
                })}
              </span>
            </Badge>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="space-y-6">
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

        {/* 4 Discovery Cohorts */}
        {!loading && !error && cohorts && (
          <div className="space-y-6">
            {COHORT_SPECS.map((spec) => {
              const Icon = spec.icon;
              const items = cohorts[spec.key];
              const compareAllIds = items
                .slice(0, 4)
                .map((item) => item.id)
                .join(",");

              return (
                <section
                  key={spec.key}
                  className="rounded-xl border border-border bg-card p-5"
                >
                  {/* Cohort Header */}
                  <div className="mb-4 flex flex-col gap-3 border-b border-border pb-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Icon className={cn("size-4", spec.accentClass)} />
                        <h2 className="text-base font-semibold text-foreground">
                          {t(`cohorts.${spec.key}.title`)}
                        </h2>
                        <Badge
                          variant="outline"
                          className="rounded border-border bg-secondary px-1.5 py-0 font-mono text-[10px] tracking-wider text-muted-foreground uppercase"
                        >
                          {t(`cohorts.${spec.key}.badge`)}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {t(`cohorts.${spec.key}.subtitle`)}
                      </p>
                    </div>

                    {items.length >= 2 && (
                      <Link
                        href={`/compare?ids=${encodeURIComponent(compareAllIds)}`}
                        className="inline-flex h-8 shrink-0 items-center gap-1.5 self-start rounded border border-border bg-secondary px-3 text-xs font-medium text-foreground transition-colors hover:border-border-elevated hover:bg-accent sm:self-auto"
                      >
                        <GitCompareArrows className="size-3.5 text-primary" />
                        <span>
                          {t("compareCohort", { count: items.length })}
                        </span>
                      </Link>
                    )}
                  </div>

                  {/* Cohort Player Cards */}
                  {items.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-border bg-secondary/40 px-4 py-8 text-center text-xs text-muted-foreground">
                      {t("emptyCohort")}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-4">
                      {items.map((player) => (
                        <article
                          key={`${spec.key}-${player.id}`}
                          className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-secondary/45 p-4 transition-colors hover:border-border-elevated"
                        >
                          <div className="space-y-3">
                            {/* Top Row: Position + Synthetic + Rating */}
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Badge
                                  variant="outline"
                                  className="rounded border-border bg-card px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground"
                                >
                                  {player.primaryPosition}
                                </Badge>
                                <Badge
                                  variant="outline"
                                  className={cn(
                                    "rounded px-1.5 py-0.5 font-mono text-[10px]",
                                    player.scope === "CLUB_PRIVATE" ||
                                      Boolean(player.workspaceId)
                                      ? "border-signal-emerald/35 bg-signal-emerald/10 text-signal-emerald"
                                      : "border-signal-cyan/30 bg-signal-cyan/10 text-signal-cyan"
                                  )}
                                >
                                  {player.scope === "CLUB_PRIVATE" ||
                                  Boolean(player.workspaceId)
                                    ? t("card.privateBadge")
                                    : t("card.globalBadge")}
                                </Badge>
                                {player.isSynthetic && (
                                  <Badge
                                    variant="outline"
                                    className="rounded border-signal-amber/35 bg-signal-amber/10 px-1.5 py-0.5 font-mono text-[10px] text-signal-amber"
                                  >
                                    {t("card.syntheticBadge")}
                                  </Badge>
                                )}
                                {(() => {
                                  const contractBadge = getContractStatus(
                                    player.contractExpiresAt
                                  );
                                  if (contractBadge === "ACTIVE") return null;
                                  return (
                                    <Badge
                                      variant="outline"
                                      className={cn(
                                        "rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold",
                                        contractBadge === "FREE_AGENT"
                                          ? "border-signal-emerald/40 bg-signal-emerald/12 text-signal-emerald"
                                          : "border-signal-amber/40 bg-signal-amber/12 text-signal-amber"
                                      )}
                                    >
                                      {tPlayers(
                                        `contractBadges.${contractBadge}`
                                      )}
                                    </Badge>
                                  );
                                })()}
                              </div>

                              {player.scoutIqRating !== null && (
                                <span
                                  className={cn(
                                    "rounded border px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums",
                                    getRatingBadgeClass(player.scoutIqRating)
                                  )}
                                >
                                  {player.scoutIqRating.toFixed(1)}
                                </span>
                              )}
                            </div>

                            {/* Identity */}
                            <div className="space-y-0.5">
                              <Link
                                href={`/players/${player.id}`}
                                className="block truncate text-sm font-semibold text-foreground transition-colors hover:text-primary"
                              >
                                {player.fullName}
                              </Link>
                              <p className="truncate text-xs text-muted-foreground">
                                {player.clubName ?? t("card.unknownClub")}
                              </p>
                              <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                                {player.age !== null
                                  ? `${t("card.ageUnit", { age: player.age })} · `
                                  : ""}
                                {player.nationality}
                                {player.marketValueEur !== null &&
                                player.marketValueEur !== undefined
                                  ? ` · ${formatMoney(player.marketValueEur, { compact: true })}`
                                  : ""}
                              </p>
                            </div>

                            {/* Standout Metric Box */}
                            <div className="rounded-md border border-border bg-background/70 px-3 py-2.5">
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="text-[11px] font-medium text-muted-foreground">
                                  {t(`metrics.${player.highlightMetric.key}`)}
                                </span>
                                <span
                                  className={cn(
                                    "font-heading text-xl font-bold tabular-nums",
                                    spec.accentClass
                                  )}
                                >
                                  {formatHighlightNumber(player)}
                                </span>
                              </div>
                              <div className="mt-1.5 flex items-center justify-between gap-2 font-mono text-[10px] text-muted-foreground tabular-nums">
                                <span>
                                  {t("card.minutesBadge", {
                                    minutes:
                                      player.minutesPlayed.toLocaleString(
                                        locale
                                      ),
                                  })}
                                </span>
                                {player.highlightMetric.per90 !== null && (
                                  <span>
                                    {t("card.rawTotal", {
                                      value: player.highlightMetric.value,
                                    })}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Quick Actions */}
                          <div className="flex items-center gap-2 pt-1">
                            <Link
                              href={`/players/${player.id}`}
                              className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:border-border-elevated hover:bg-accent"
                            >
                              <UserRound className="size-3.5 text-primary" />
                              <span>{t("card.viewProfile")}</span>
                            </Link>
                            <Link
                              href={`/compare?ids=${encodeURIComponent(player.id)}`}
                              className="inline-flex h-8 items-center justify-center gap-1.5 rounded border border-primary/40 bg-primary/10 px-2.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/20"
                            >
                              <GitCompareArrows className="size-3.5" />
                              <span>{t("card.compare")}</span>
                            </Link>
                          </div>
                        </article>
                      ))}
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
