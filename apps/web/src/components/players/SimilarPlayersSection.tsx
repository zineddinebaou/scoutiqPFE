"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  GitCompareArrows,
  Sparkles,
  TrendingDown,
  UserRound,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useCurrency } from "@/contexts/CurrencyContext";
import { Link } from "@/i18n/navigation";
import { getContractStatus } from "@/lib/contract-status";
import { getRatingBadgeClass } from "@/lib/player-metrics";
import { cn } from "@/lib/utils";
import type { SimilarPlayerMatch } from "@/types/players";

interface SimilarPlayersSectionProps {
  targetPlayerId: string;
  targetPlayerName: string;
  similarPlayers: SimilarPlayerMatch[];
  loading: boolean;
}

export function SimilarPlayersSection({
  targetPlayerId,
  targetPlayerName,
  similarPlayers,
  loading,
}: SimilarPlayersSectionProps) {
  const locale = useLocale();
  const t = useTranslations("PlayerProfile");
  const tPlayers = useTranslations("Players");
  const { formatMoney } = useCurrency();

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-5">
      <div className="flex flex-col gap-1 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">
              {t("similar.title")}
            </h2>
          </div>
          <p className="text-xs text-muted-foreground">
            {t("similar.subtitle", { name: targetPlayerName })}
          </p>
        </div>

        <Badge
          variant="outline"
          className="self-start border-signal-cyan/35 bg-signal-cyan/10 font-mono text-[10px] font-semibold text-signal-cyan sm:self-auto"
        >
          {t("similar.cosineBadge")}
        </Badge>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
          {[1, 2, 3, 4, 5].map((idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-lg border border-border bg-secondary/50"
            />
          ))}
        </div>
      ) : similarPlayers.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-secondary/35 px-4 py-8 text-center text-xs text-muted-foreground">
          {t("similar.empty")}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
          {similarPlayers.map((match) => {
            const contractState = getContractStatus(match.contractExpiresAt);
            const matchBadgeClass =
              match.similarityScore >= 88
                ? "border-signal-emerald/40 bg-signal-emerald/15 text-signal-emerald"
                : match.similarityScore >= 75
                  ? "border-signal-cyan/40 bg-signal-cyan/15 text-signal-cyan"
                  : "border-signal-amber/40 bg-signal-amber/15 text-signal-amber";

            return (
              <article
                key={match.id}
                className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-secondary/45 p-3.5 transition-colors hover:border-border-elevated"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <Badge
                      variant="outline"
                      className={cn(
                        "rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums",
                        matchBadgeClass
                      )}
                    >
                      {t("similar.matchPct", {
                        pct: match.similarityScore.toFixed(1),
                      })}
                    </Badge>

                    {match.scoutIqRating !== null && (
                      <span
                        className={cn(
                          "rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums",
                          getRatingBadgeClass(match.scoutIqRating)
                        )}
                      >
                        {match.scoutIqRating.toFixed(1)}
                      </span>
                    )}
                  </div>

                  {match.isMoneyballBargain && (
                    <Badge
                      variant="outline"
                      className="gap-1 rounded border-signal-emerald/40 bg-signal-emerald/12 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-signal-emerald uppercase"
                    >
                      <TrendingDown className="size-2.5" />
                      {t("similar.moneyballBadge")}
                    </Badge>
                  )}

                  <div className="space-y-0.5">
                    <Link
                      href={`/players/${match.id}`}
                      className="block truncate text-xs font-semibold text-foreground transition-colors hover:text-primary hover:underline"
                    >
                      {match.fullName}
                    </Link>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {match.primaryPosition} ·{" "}
                      {match.clubName ?? t("clubFreeAgent")}
                    </p>
                  </div>

                  <div className="space-y-1.5 rounded-md border border-border bg-background/70 p-2.5 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">
                        {t("similar.ageLabel")}
                      </span>
                      <div className="flex items-center gap-1.5 font-mono tabular-nums">
                        <span className="font-semibold text-foreground">
                          {match.age !== null
                            ? t("ageYears", { age: match.age })
                            : "—"}
                        </span>
                        {match.ageDiff !== null && match.ageDiff !== 0 && (
                          <span
                            className={cn(
                              "text-[10px] font-semibold",
                              match.ageDiff < 0
                                ? "text-signal-emerald"
                                : "text-muted-foreground"
                            )}
                          >
                            {match.ageDiff > 0
                              ? `+${match.ageDiff}`
                              : match.ageDiff}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">
                        {t("marketValue")}
                      </span>
                      <div className="flex items-center gap-1.5 font-mono tabular-nums">
                        <span className="font-semibold text-foreground">
                          {match.marketValueEur !== null
                            ? formatMoney(match.marketValueEur, {
                                compact: true,
                              })
                            : "—"}
                        </span>
                        {match.marketValueDiffEur !== null &&
                          match.marketValueDiffEur < 0 && (
                            <span className="text-[10px] font-semibold text-signal-emerald">
                              -
                              {formatMoney(Math.abs(match.marketValueDiffEur), {
                                compact: true,
                              })}
                            </span>
                          )}
                      </div>
                    </div>

                    {contractState !== "ACTIVE" && (
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <span className="text-muted-foreground">
                          {tPlayers("columns.contract")}
                        </span>
                        <Badge
                          variant="outline"
                          className={cn(
                            "rounded px-1.5 py-0 font-mono text-[9px] font-semibold",
                            contractState === "FREE_AGENT"
                              ? "border-signal-emerald/40 bg-signal-emerald/12 text-signal-emerald"
                              : "border-signal-amber/40 bg-signal-amber/12 text-signal-amber"
                          )}
                        >
                          {tPlayers(`contractBadges.${contractState}`)}
                        </Badge>
                      </div>
                    )}

                    {match.minutesPlayed !== null && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">
                          {t("similar.minutesShort")}
                        </span>
                        <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
                          {match.minutesPlayed.toLocaleString(locale)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 pt-1">
                  <Link
                    href={`/players/${match.id}`}
                    className="inline-flex h-7 flex-1 items-center justify-center gap-1 rounded border border-border bg-card px-2 text-[11px] font-medium text-foreground transition-colors hover:border-border-elevated hover:bg-accent"
                  >
                    <UserRound className="size-3 text-primary" />
                    <span>{t("similar.view")}</span>
                  </Link>
                  <Link
                    href={`/compare?ids=${encodeURIComponent(
                      `${targetPlayerId},${match.id}`
                    )}`}
                    className="inline-flex h-7 items-center justify-center gap-1 rounded border border-primary/40 bg-primary/10 px-2 text-[11px] font-semibold text-primary transition-colors hover:bg-primary/20"
                  >
                    <GitCompareArrows className="size-3" />
                    <span>{t("comparePlayer")}</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
