"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus2,
  UserCheck,
} from "lucide-react";
import { SubscriptionLimitBanner } from "@/components/billing/SubscriptionLimitBanner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { apiClient } from "@/lib/api-client";
import { extractSubscriptionLimitError } from "@/lib/billing-errors";
import {
  getRatingBadgeClass,
  getRecommendationBadgeClass,
} from "@/lib/player-metrics";
import { cn } from "@/lib/utils";
import type { SubscriptionLimitErrorPayload } from "@/types/billing";
import type {
  CreateScoutingReportPayload,
  PlayerScoutingReport,
  ScoutingRecommendation,
} from "@/types/players";

interface PlayerReportsSectionProps {
  playerId: string;
  playerName: string;
  reports: PlayerScoutingReport[];
  onReportCreated: (report: PlayerScoutingReport) => void;
}

const RECOMMENDATIONS: ScoutingRecommendation[] = [
  "RECOMMEND",
  "SHORTLIST",
  "WATCH",
  "REJECT",
];

function clampRating(value: number): number {
  if (Number.isNaN(value)) return 6;
  return Math.max(1, Math.min(10, Math.round(value)));
}

export function PlayerReportsSection({
  playerId,
  playerName,
  reports,
  onReportCreated,
}: PlayerReportsSectionProps) {
  const locale = useLocale();
  const t = useTranslations("PlayerProfile");

  const [matchContext, setMatchContext] = React.useState("");
  const [minutesObserved, setMinutesObserved] = React.useState("90");
  const [technicalRating, setTechnicalRating] = React.useState(7);
  const [tacticalRating, setTacticalRating] = React.useState(7);
  const [physicalRating, setPhysicalRating] = React.useState(7);
  const [mentalRating, setMentalRating] = React.useState(7);
  const [recommendation, setRecommendation] =
    React.useState<ScoutingRecommendation>("SHORTLIST");
  const [strengths, setStrengths] = React.useState("");
  const [weaknesses, setWeaknesses] = React.useState("");
  const [overallAssessment, setOverallAssessment] = React.useState("");

  const [submitting, setSubmitting] = React.useState(false);
  const [limitError, setLimitError] =
    React.useState<SubscriptionLimitErrorPayload | null>(null);
  const [formFeedback, setFormFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const computedOverall = Number(
    (
      (technicalRating + tacticalRating + physicalRating + mentalRating) /
      4
    ).toFixed(1)
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormFeedback(null);

    const ratings = [
      technicalRating,
      tacticalRating,
      physicalRating,
      mentalRating,
    ];
    if (ratings.some((r) => r < 1 || r > 10 || Number.isNaN(r))) {
      setFormFeedback({
        type: "error",
        text: t("validationRatingRange"),
      });
      return;
    }

    const parsedMinutes = minutesObserved.trim()
      ? Number.parseInt(minutesObserved.trim(), 10)
      : undefined;

    const payload: CreateScoutingReportPayload = {
      playerId,
      matchContext: matchContext.trim() || undefined,
      minutesObserved:
        parsedMinutes && !Number.isNaN(parsedMinutes)
          ? Math.max(1, Math.min(130, parsedMinutes))
          : undefined,
      technicalRating,
      tacticalRating,
      physicalRating,
      mentalRating,
      overallRating: computedOverall,
      strengths: strengths.trim() || undefined,
      weaknesses: weaknesses.trim() || undefined,
      overallAssessment: overallAssessment.trim() || undefined,
      recommendation,
    };

    setSubmitting(true);
    setLimitError(null);
    try {
      const created = await apiClient.post<PlayerScoutingReport>(
        "/scouting/reports",
        payload
      );
      onReportCreated(created);
      setMatchContext("");
      setStrengths("");
      setWeaknesses("");
      setOverallAssessment("");
      setFormFeedback({
        type: "success",
        text: t("reportCreated"),
      });
    } catch (err: unknown) {
      const limitPayload = extractSubscriptionLimitError(err);
      if (limitPayload) {
        setLimitError(limitPayload);
        return;
      }
      setFormFeedback({
        type: "error",
        text: err instanceof Error ? err.message : t("reportError"),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Existing Workspace Scouting Reports */}
      <div className="space-y-4 lg:col-span-7">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              {t("reportsTitle")}
            </h2>
            <p className="text-xs text-muted-foreground">
              {t("reportsSubtitle")}
            </p>
          </div>
          <Badge
            variant="outline"
            className="border-border bg-secondary font-mono text-xs text-foreground"
          >
            {t("reportsCount", { count: reports.length })}
          </Badge>
        </div>

        {reports.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 py-12 text-center">
            <ClipboardList className="mb-3 size-8 text-muted-foreground/60" />
            <p className="text-sm font-medium text-foreground">
              {t("noReportsTitle")}
            </p>
            <p className="mt-1 max-w-md text-xs text-muted-foreground">
              {t("noReportsDescription", { name: playerName })}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {reports.map((report) => {
              const formattedDate = new Intl.DateTimeFormat(locale, {
                dateStyle: "medium",
              }).format(new Date(report.createdAt));

              return (
                <article
                  key={report.id}
                  className="space-y-3 rounded-xl border border-border bg-card p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[11px] font-semibold",
                            getRecommendationBadgeClass(report.recommendation)
                          )}
                        >
                          {t(`recommendations.${report.recommendation}`)}
                        </Badge>
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px]",
                            report.isApproved
                              ? "border-signal-emerald/35 bg-signal-emerald/10 text-signal-emerald"
                              : "border-border bg-secondary text-muted-foreground"
                          )}
                        >
                          {report.isApproved
                            ? t("approvedBadge")
                            : t("pendingApprovalBadge")}
                        </Badge>
                      </div>
                      <h3 className="text-sm font-semibold text-foreground">
                        {report.matchContext || playerName}
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <UserCheck className="size-3" />
                          {t("authorLabel", { author: report.author.fullName })}
                        </span>
                        <span>· {formattedDate}</span>
                        {report.minutesObserved !== null && (
                          <span className="inline-flex items-center gap-1 font-mono">
                            <Clock className="size-3" />
                            {t("observedMinutes", {
                              minutes: report.minutesObserved,
                            })}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-end">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                        {t("ratings.overall")}
                      </span>
                      <span
                        className={cn(
                          "mt-0.5 inline-flex items-center justify-center rounded-md border px-2.5 py-0.5 font-mono text-base font-bold tabular-nums",
                          getRatingBadgeClass(report.overallRating * 10)
                        )}
                      >
                        {report.overallRating.toFixed(1)}/10
                      </span>
                    </div>
                  </div>

                  {/* 4 Pillar Sub-ratings */}
                  <div className="grid grid-cols-4 gap-2 rounded-lg border border-border bg-secondary/50 p-2.5 text-center">
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground">
                        {t("ratings.technical")}
                      </p>
                      <p className="font-mono text-xs font-bold tabular-nums text-foreground">
                        {report.technicalRating ?? "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground">
                        {t("ratings.tactical")}
                      </p>
                      <p className="font-mono text-xs font-bold tabular-nums text-foreground">
                        {report.tacticalRating ?? "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground">
                        {t("ratings.physical")}
                      </p>
                      <p className="font-mono text-xs font-bold tabular-nums text-foreground">
                        {report.physicalRating ?? "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground">
                        {t("ratings.mental")}
                      </p>
                      <p className="font-mono text-xs font-bold tabular-nums text-foreground">
                        {report.mentalRating ?? "—"}
                      </p>
                    </div>
                  </div>

                  {(report.strengths || report.weaknesses) && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {report.strengths && (
                        <div className="rounded-lg border border-signal-emerald/25 bg-signal-emerald/5 p-2.5">
                          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-signal-emerald">
                            {t("strengthsLabel")}
                          </p>
                          <p className="text-xs leading-relaxed text-foreground/90">
                            {report.strengths}
                          </p>
                        </div>
                      )}
                      {report.weaknesses && (
                        <div className="rounded-lg border border-signal-amber/25 bg-signal-amber/5 p-2.5">
                          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-signal-amber">
                            {t("weaknessesLabel")}
                          </p>
                          <p className="text-xs leading-relaxed text-foreground/90">
                            {report.weaknesses}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {report.overallAssessment && (
                    <div className="border-t border-border pt-2.5">
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {t("assessmentLabel")}
                      </p>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {report.overallAssessment}
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Structured New Scouting Report Form */}
      <div className="lg:col-span-5">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-border bg-card p-5"
        >
          <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <FilePlus2 className="size-4 text-primary" />
                {t("newReportTitle")}
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t("newReportSubtitle")}
              </p>
            </div>
            <div className="rounded-md border border-primary/30 bg-primary/10 px-2 py-1 text-center">
              <span className="block text-[9px] uppercase tracking-wider text-primary">
                {t("ratings.overall")}
              </span>
              <span className="font-mono text-sm font-bold tabular-nums text-primary">
                {computedOverall.toFixed(1)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="report-match-context" className="text-xs">
                {t("matchContextLabel")}
              </Label>
              <Input
                id="report-match-context"
                value={matchContext}
                onChange={(e) => setMatchContext(e.target.value)}
                placeholder={t("matchContextPlaceholder")}
                className="h-9 border-border bg-secondary text-xs text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="report-minutes" className="text-xs">
                {t("minutesObservedLabel")}
              </Label>
              <Input
                id="report-minutes"
                type="number"
                min={1}
                max={130}
                value={minutesObserved}
                onChange={(e) => setMinutesObserved(e.target.value)}
                className="h-9 border-border bg-secondary font-mono text-xs tabular-nums text-foreground"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              {
                id: "rating-tech",
                label: t("ratings.technical"),
                value: technicalRating,
                setter: setTechnicalRating,
              },
              {
                id: "rating-tact",
                label: t("ratings.tactical"),
                value: tacticalRating,
                setter: setTacticalRating,
              },
              {
                id: "rating-phys",
                label: t("ratings.physical"),
                value: physicalRating,
                setter: setPhysicalRating,
              },
              {
                id: "rating-ment",
                label: t("ratings.mental"),
                value: mentalRating,
                setter: setMentalRating,
              },
            ].map((field) => (
              <div key={field.id} className="space-y-1.5">
                <Label htmlFor={field.id} className="text-[11px]">
                  {field.label}
                </Label>
                <Input
                  id={field.id}
                  type="number"
                  min={1}
                  max={10}
                  step={1}
                  value={field.value}
                  onChange={(e) =>
                    field.setter(clampRating(Number(e.target.value)))
                  }
                  className="h-9 border-border bg-secondary text-center font-mono text-xs font-semibold tabular-nums text-foreground"
                />
              </div>
            ))}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="report-recommendation" className="text-xs">
              {t("recommendationLabel")}
            </Label>
            <Select
              value={recommendation}
              onValueChange={(value) =>
                setRecommendation(value as ScoutingRecommendation)
              }
            >
              <SelectTrigger
                id="report-recommendation"
                className="h-9 w-full border-border bg-secondary text-xs text-foreground"
              >
                <SelectValue>
                  {t(`recommendations.${recommendation}`)}
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="border border-border-elevated bg-popover text-popover-foreground">
                {RECOMMENDATIONS.map((rec) => (
                  <SelectItem key={rec} value={rec} className="text-xs">
                    {t(`recommendations.${rec}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="report-strengths" className="text-xs">
              {t("strengthsLabel")}
            </Label>
            <Textarea
              id="report-strengths"
              rows={2}
              value={strengths}
              onChange={(e) => setStrengths(e.target.value)}
              placeholder={t("strengthsPlaceholder")}
              className="border-border bg-secondary text-xs text-foreground"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="report-weaknesses" className="text-xs">
              {t("weaknessesLabel")}
            </Label>
            <Textarea
              id="report-weaknesses"
              rows={2}
              value={weaknesses}
              onChange={(e) => setWeaknesses(e.target.value)}
              placeholder={t("weaknessesPlaceholder")}
              className="border-border bg-secondary text-xs text-foreground"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="report-assessment" className="text-xs">
              {t("assessmentLabel")}
            </Label>
            <Textarea
              id="report-assessment"
              rows={3}
              value={overallAssessment}
              onChange={(e) => setOverallAssessment(e.target.value)}
              placeholder={t("assessmentPlaceholder")}
              className="border-border bg-secondary text-xs text-foreground"
            />
          </div>

          {limitError && (
            <SubscriptionLimitBanner
              limitError={limitError}
              onDismiss={() => setLimitError(null)}
            />
          )}

          {formFeedback && (
            <div
              role="status"
              className={cn(
                "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs",
                formFeedback.type === "success"
                  ? "border-signal-emerald/35 bg-signal-emerald/10 text-signal-emerald"
                  : "border-signal-crimson/35 bg-signal-crimson/10 text-signal-crimson"
              )}
            >
              {formFeedback.type === "success" && (
                <CheckCircle2 className="size-3.5 shrink-0" />
              )}
              <span>{formFeedback.text}</span>
            </div>
          )}

          <Button
            type="submit"
            disabled={submitting}
            className="h-9 w-full bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
          >
            {submitting ? t("submittingReport") : t("submitReport")}
          </Button>
        </form>
      </div>
    </div>
  );
}
