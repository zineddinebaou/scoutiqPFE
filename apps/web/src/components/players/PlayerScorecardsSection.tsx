"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Clock, Plus, Radio, UserCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { Link } from "@/i18n/navigation";
import { getRatingBadgeClass } from "@/lib/player-metrics";
import { cn } from "@/lib/utils";
import type { MatchScorecardItem, ScorecardVerdict } from "@/types/scouting";

interface PlayerScorecardsSectionProps {
  playerId: string;
  playerName: string;
  scorecards: MatchScorecardItem[];
}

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

export function PlayerScorecardsSection({
  playerId,
  playerName,
  scorecards,
}: PlayerScorecardsSectionProps) {
  const locale = useLocale();
  const t = useTranslations("PlayerProfile");
  const tLive = useTranslations("LiveScout");
  const { activeWorkspace } = useAuth();
  const canCreate = (activeWorkspace?.role ?? "VIEWER") !== "VIEWER";

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-5">
      <div className="flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Radio className="size-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">
              {t("scorecards.title")}
            </h2>
            <Badge
              variant="outline"
              className="border-border bg-secondary px-1.5 py-0 font-mono text-[10px] tabular-nums"
            >
              {scorecards.length}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {t("scorecards.subtitle", { name: playerName })}
          </p>
        </div>

        {canCreate && (
          <Link
            href={`/live-scout?playerId=${encodeURIComponent(playerId)}`}
            className={cn(
              buttonVariants({ size: "sm" }),
              "h-8 gap-1.5 self-start text-xs font-semibold sm:self-auto"
            )}
          >
            <Plus className="size-3.5" />
            {t("scorecards.logButton")}
          </Link>
        )}
      </div>

      {scorecards.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-secondary/35 px-4 py-10 text-center text-xs text-muted-foreground">
          {t("scorecards.empty")}
        </div>
      ) : (
        <div className="space-y-3">
          {scorecards.map((card) => (
            <article
              key={card.id}
              className="space-y-3 rounded-lg border border-border bg-secondary/45 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-foreground">
                      {card.matchTitle}
                    </h3>
                    <span className="text-xs text-muted-foreground">
                      {tLive("feed.vsOpponent", { opponent: card.opponent })}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <UserCheck className="size-3" />
                      {card.author.fullName}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Clock className="size-3" />
                      {card.minutesObserved}&apos;
                    </span>
                    <span className="font-mono tabular-nums">
                      {new Date(card.matchDate).toLocaleDateString(locale)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge
                    variant="outline"
                    className={cn(
                      "rounded px-2 py-0.5 font-mono text-xs font-bold tabular-nums",
                      getRatingBadgeClass(card.overallRating)
                    )}
                  >
                    {card.overallRating.toFixed(1)}
                  </Badge>
                  <Badge
                    variant="outline"
                    className={cn(
                      "rounded px-2 py-0.5 text-[10px] font-bold uppercase",
                      getVerdictBadgeClass(card.verdict)
                    )}
                  >
                    {tLive(`verdicts.${card.verdict}`)}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-md border border-border bg-card/80 px-3 py-2 text-center">
                  <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
                    {tLive("pillars.technical")}
                  </span>
                  <span className="font-mono text-sm font-bold tabular-nums text-foreground">
                    {card.technicalRating.toFixed(1)}
                  </span>
                </div>
                <div className="rounded-md border border-border bg-card/80 px-3 py-2 text-center">
                  <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
                    {tLive("pillars.tactical")}
                  </span>
                  <span className="font-mono text-sm font-bold tabular-nums text-foreground">
                    {card.tacticalRating.toFixed(1)}
                  </span>
                </div>
                <div className="rounded-md border border-border bg-card/80 px-3 py-2 text-center">
                  <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
                    {tLive("pillars.physical")}
                  </span>
                  <span className="font-mono text-sm font-bold tabular-nums text-foreground">
                    {card.physicalRating.toFixed(1)}
                  </span>
                </div>
                <div className="rounded-md border border-border bg-card/80 px-3 py-2 text-center">
                  <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">
                    {tLive("pillars.mental")}
                  </span>
                  <span className="font-mono text-sm font-bold tabular-nums text-foreground">
                    {card.mentalRating.toFixed(1)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <div className="rounded-md border border-border/80 bg-card/50 p-2.5">
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-signal-emerald">
                    {tLive("form.strengthsLabel")}
                  </p>
                  <p className="text-foreground">{card.strengths}</p>
                </div>
                <div className="rounded-md border border-border/80 bg-card/50 p-2.5">
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-signal-rose">
                    {tLive("form.weaknessesLabel")}
                  </p>
                  <p className="text-muted-foreground">{card.weaknesses}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
