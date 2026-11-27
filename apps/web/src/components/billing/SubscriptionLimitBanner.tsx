"use client";

import { useLocale, useTranslations } from "next-intl";
import { AlertTriangle, ArrowUpRight, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { SubscriptionLimitErrorPayload } from "@/types/billing";

interface SubscriptionLimitBannerProps {
  limitError: SubscriptionLimitErrorPayload;
  onDismiss?: () => void;
}

const KNOWN_METRICS = new Set([
  "AI_REQUEST",
  "SCOUTING_REPORT",
  "DATA_EXPORT",
  "PDF_EXPORT",
  "SHORTLISTS",
  "SHORTLIST_PLAYERS",
  "WORKSPACE_MEMBERS",
  "PRIVATE_PLAYERS",
  "COMPARE_PLAYERS",
]);

export function SubscriptionLimitBanner({
  limitError,
  onDismiss,
}: SubscriptionLimitBannerProps) {
  const locale = useLocale();
  const t = useTranslations("Billing.limitBanner");

  const metricLabel = KNOWN_METRICS.has(limitError.metric)
    ? t(`metricLabels.${limitError.metric}`)
    : limitError.metric;

  const formattedReset = limitError.resetsAt
    ? new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
        new Date(limitError.resetsAt)
      )
    : null;

  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-lg border border-signal-amber/40 bg-signal-amber/10 p-4 text-xs sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-signal-amber" />
        <div className="space-y-0.5">
          <p className="font-semibold text-signal-amber">{t("title")}</p>
          <p className="text-foreground/90">
            {limitError.metric === "PDF_EXPORT"
              ? t("pdfExportLocked")
              : t("description", {
                  metric: metricLabel,
                  currentUsage: limitError.currentUsage,
                  limit: limitError.limit,
                })}
            {formattedReset ? ` ${t("resetsAt", { date: formattedReset })}` : ""}
          </p>
          {limitError.upgradeHint && (
            <p className="text-[11px] text-muted-foreground">
              {limitError.upgradeHint}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 self-start sm:self-auto">
        <Link
          href="/billing"
          className="inline-flex h-8 items-center gap-1 rounded bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <span>{t("upgradeButton")}</span>
          <ArrowUpRight className="size-3.5 rtl:-scale-x-100" />
        </Link>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label={t("title")}
            className="rounded p-1 text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
