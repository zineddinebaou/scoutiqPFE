"use client";

import { useLocale, useTranslations } from "next-intl";
import {
  ArrowUpRight,
  Binoculars,
  Calendar,
  Clock,
  MapPin,
  Trash2,
  UserCheck,
  Video,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { MatchScoutingLogItem } from "@/types/scouting";

interface MatchLogCardProps {
  log: MatchScoutingLogItem;
  canDelete: boolean;
  deleting?: boolean;
  onDelete: (id: string) => void;
  showPlayerLink?: boolean;
}

function getMatchRatingBadgeClass(rating: number): string {
  if (rating >= 8.0) {
    return "border-[#10B981]/40 bg-[#10B981]/12 text-[#10B981]";
  }
  if (rating >= 6.5) {
    return "border-[#0EA5E9]/40 bg-[#0EA5E9]/12 text-[#0EA5E9]";
  }
  if (rating >= 5.0) {
    return "border-[#F59E0B]/40 bg-[#F59E0B]/12 text-[#F59E0B]";
  }
  return "border-[#EF4444]/40 bg-[#EF4444]/12 text-[#EF4444]";
}

export function MatchLogCard({
  log,
  canDelete,
  deleting = false,
  onDelete,
  showPlayerLink = true,
}: MatchLogCardProps) {
  const locale = useLocale();
  const t = useTranslations("MatchLogs");

  const formattedDate = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
  }).format(new Date(log.matchDate));

  return (
    <article className="rounded-md border border-[#1E293B] bg-[#0F1623] p-4 transition-colors hover:border-[#334155]">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        {/* Left: Rating + Fixture Metadata + Tactical Notes */}
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "inline-flex min-w-12 items-center justify-center rounded-[4px] border px-2 py-0.5 font-mono text-sm font-bold tabular-nums",
                getMatchRatingBadgeClass(log.matchRating)
              )}
              title={t("card.ratingLabel")}
            >
              {log.matchRating.toFixed(1)}
            </span>

            {showPlayerLink && (
              <Link
                href={`/players/${log.player.id}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground transition-colors hover:text-primary"
              >
                <span>{log.player.fullName}</span>
                <Badge
                  variant="outline"
                  className="rounded-[4px] border-[#1E293B] bg-[#151E2E] font-mono text-[10px] text-primary"
                >
                  {log.player.primaryPosition}
                </Badge>
              </Link>
            )}

            <span className="text-xs font-semibold text-foreground">
              {t("card.vsOpponent", { opponent: log.opponent })}
            </span>

            <span className="text-xs text-muted-foreground">
              · {log.competition}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
            <Badge
              variant="outline"
              className={cn(
                "gap-1 rounded-[4px] text-[10px] font-medium",
                log.scoutingMode === "LIVE_STADIUM"
                  ? "border-[#10B981]/35 bg-[#10B981]/10 text-[#10B981]"
                  : "border-[#0EA5E9]/35 bg-[#0EA5E9]/10 text-[#0EA5E9]"
              )}
            >
              {log.scoutingMode === "LIVE_STADIUM" ? (
                <Binoculars className="size-3" />
              ) : (
                <Video className="size-3" />
              )}
              {t(`modes.${log.scoutingMode}`)}
            </Badge>

            <Badge
              variant="outline"
              className="gap-1 rounded-[4px] border-[#1E293B] bg-[#151E2E] text-[10px] text-muted-foreground"
            >
              <MapPin className="size-3" />
              {t(`venues.${log.venue}`)}
            </Badge>

            <Badge
              variant="outline"
              className={cn(
                "rounded-[4px] text-[10px] font-medium",
                log.startedMatch
                  ? "border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981]"
                  : "border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#F59E0B]"
              )}
            >
              {log.startedMatch ? t("lineup.starter") : t("lineup.substitute")}
            </Badge>

            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
              <Clock className="size-3" />
              {t("card.minutesPlayed", { minutes: log.minutesPlayed })}
            </span>

            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
              <Calendar className="size-3" />
              {formattedDate}
            </span>

            <span className="inline-flex items-center gap-1">
              <UserCheck className="size-3" />
              {t("card.scoutLabel", { name: log.scout.fullName })}
            </span>
          </div>

          <p className="rounded-md border border-[#1E293B] bg-[#090D16] px-3 py-2 text-xs leading-relaxed text-foreground/90">
            {log.tacticalNotes}
          </p>
        </div>

        {/* Right: Actions */}
        <div className="flex shrink-0 items-center gap-2">
          {showPlayerLink && (
            <Link
              href={`/players/${log.player.id}`}
              className="inline-flex h-8 items-center gap-1 rounded-md border border-[#1E293B] bg-[#151E2E] px-2.5 text-[11px] font-medium text-foreground transition-colors hover:border-[#334155]"
            >
              <span>{t("card.viewPlayer")}</span>
              <ArrowUpRight className="size-3 rtl:-scale-x-100" />
            </Link>
          )}

          {canDelete && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={deleting}
              onClick={() => onDelete(log.id)}
              aria-label={t("card.deleteAria")}
              title={deleting ? t("card.deleting") : t("card.deleteAria")}
              className="size-8 rounded-md border border-[#1E293B] bg-[#151E2E] text-muted-foreground hover:border-[#EF4444]/40 hover:bg-[#EF4444]/10 hover:text-[#EF4444]"
            >
              <Trash2 className="size-3.5" />
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
