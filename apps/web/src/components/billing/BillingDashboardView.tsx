"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  CreditCard,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/context/AuthContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { Link } from "@/i18n/navigation";
import { apiClient, ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type {
  SelfServePlanTier,
  SubscriptionPlanDto,
  SubscriptionStatus,
  UsageMetricBucket,
  WorkspaceBillingResponse,
} from "@/types/billing";

function getStatusBadgeClass(status: SubscriptionStatus): string {
  switch (status) {
    case "ACTIVE":
      return "border-signal-emerald/40 bg-signal-emerald/15 text-signal-emerald";
    case "PENDING":
      return "border-signal-cyan/40 bg-signal-cyan/15 text-signal-cyan";
    case "PAST_DUE":
      return "border-signal-amber/40 bg-signal-amber/15 text-signal-amber";
    case "SUSPENDED":
    case "CANCELLED":
    case "EXPIRED":
      return "border-signal-crimson/40 bg-signal-crimson/15 text-signal-crimson";
  }
}

export function BillingDashboardView() {
  const locale = useLocale();
  const tCommon = useTranslations("Common");
  const t = useTranslations("Billing");
  const tSettings = useTranslations("Settings");
  const { currency, formatMoney } = useCurrency();
  const { isHydrated, isAuthenticated, activeWorkspace, activeWorkspaceId } =
    useAuth();

  const [billing, setBilling] = React.useState<WorkspaceBillingResponse | null>(
    null
  );
  const [plans, setPlans] = React.useState<SubscriptionPlanDto[]>([]);
  const [reloadNonce, setReloadNonce] = React.useState(0);
  const [resolvedKey, setResolvedKey] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const [subscribingCode, setSubscribingCode] =
    React.useState<SelfServePlanTier | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const requestKey =
    isHydrated && isAuthenticated
      ? `${activeWorkspaceId ?? "none"}:${reloadNonce}`
      : null;

  React.useEffect(() => {
    if (!requestKey) return;
    let cancelled = false;

    Promise.all([
      apiClient.get<WorkspaceBillingResponse>("/billing/workspace"),
      apiClient.get<SubscriptionPlanDto[]>("/billing/plans", {
        skipAuthRedirect: true,
      }),
    ])
      .then(([billingRes, plansRes]) => {
        if (cancelled) return;
        setBilling(billingRes);
        setPlans(plansRes);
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
  const role = activeWorkspace?.role ?? "VIEWER";
  const isAdmin = role === "CLUB_ADMIN";

  const handleSubscribe = async (plan: SubscriptionPlanDto) => {
    if (
      !isAdmin ||
      subscribingCode ||
      plan.code === "CLUB_ENTERPRISE" ||
      billing?.plan.code === plan.code
    ) {
      return;
    }

    const code = plan.code as SelfServePlanTier;
    setSubscribingCode(code);
    setFeedback(null);

    try {
      const updated = await apiClient.post<WorkspaceBillingResponse>(
        "/billing/subscribe",
        { planCode: code }
      );
      setBilling(updated);
      setFeedback({
        type: "success",
        text: t("subscribeSuccess", { plan: updated.plan.name }),
      });
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) return;
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : t("subscribeError"),
      });
    } finally {
      setSubscribingCode(null);
    }
  };

  const formatDate = (iso: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
      new Date(iso)
    );

  const usageItems: Array<{
    key: keyof WorkspaceBillingResponse["usage"];
    bucket: UsageMetricBucket;
  }> = billing
    ? [
        { key: "aiRequests", bucket: billing.usage.aiRequests },
        { key: "scoutingReports", bucket: billing.usage.scoutingReports },
        { key: "dataExports", bucket: billing.usage.dataExports },
        { key: "shortlists", bucket: billing.usage.shortlists },
        { key: "shortlistPlayers", bucket: billing.usage.shortlistPlayers },
        { key: "members", bucket: billing.usage.members },
      ]
    : [];

  const selfServePlans = plans.filter((p) => p.code !== "CLUB_ENTERPRISE");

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

          <Link
            href="/pricing"
            className="inline-flex h-9 items-center gap-1.5 self-start rounded-lg border border-border bg-secondary px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent sm:self-auto"
          >
            <span>{t("comparePlansLink")}</span>
            <ArrowUpRight className="size-3.5 rtl:-scale-x-100" />
          </Link>
        </div>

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
              {feedback.type === "success" && (
                <CheckCircle2 className="size-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label={t("retry")}
              className="opacity-75 hover:opacity-100"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="space-y-4">
            <div className="h-40 animate-pulse rounded-xl border border-border bg-card" />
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

        {!loading && !error && billing && (
          <>
            {/* Active Subscription Card */}
            <section className="rounded-xl border border-border bg-card p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <CreditCard className="size-4 text-primary" />
                  <h2 className="text-sm font-semibold text-foreground">
                    {t("currentPlanTitle")}
                  </h2>
                </div>
                <Badge
                  variant="outline"
                  className={cn(
                    "font-mono text-[11px] font-semibold",
                    getStatusBadgeClass(billing.subscription.status)
                  )}
                >
                  <ShieldCheck className="me-1 size-3" />
                  {t(`statuses.${billing.subscription.status}`)}
                </Badge>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <div className="rounded-lg border border-border bg-secondary/60 p-3.5">
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    {t("planCodeLabel")}
                  </p>
                  <p className="mt-1 text-base font-bold text-foreground">
                    {billing.plan.name}
                  </p>
                  <p className="font-mono text-[10px] text-primary">
                    {billing.plan.code}
                  </p>
                </div>

                <div className="rounded-lg border border-border bg-secondary/60 p-3.5">
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    {t("priceLabel")}
                  </p>
                  <p className="mt-1 font-mono text-base font-bold tabular-nums text-foreground">
                    {billing.plan.annualPriceEur !== null
                      ? formatMoney(billing.plan.annualPriceEur)
                      : t("customPrice")}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {billing.plan.annualPriceEur !== null
                      ? `${currency} ${t("perYearUnit")}`
                      : billing.plan.billingPeriod}
                  </p>
                </div>

                <div className="rounded-lg border border-border bg-secondary/60 p-3.5">
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    {t("startDateLabel")}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 font-mono text-xs font-semibold text-foreground">
                    <Calendar className="size-3.5 text-muted-foreground" />
                    {formatDate(billing.subscription.startDate)}
                  </p>
                </div>

                <div className="rounded-lg border border-border bg-secondary/60 p-3.5">
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    {t("renewalDateLabel")}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 font-mono text-xs font-semibold text-foreground">
                    <Calendar className="size-3.5 text-primary" />
                    {formatDate(billing.subscription.renewalDate)}
                  </p>
                </div>

                <div className="rounded-lg border border-border bg-secondary/60 p-3.5">
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    {t("paymentStatusLabel")}
                  </p>
                  <p className="mt-1 font-mono text-xs font-semibold text-foreground">
                    {billing.subscription.paymentStatus}
                  </p>
                </div>
              </div>
            </section>

            {/* Live Quota & Usage Metering */}
            <section className="space-y-4 rounded-xl border border-border bg-card p-5">
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  {t("usageSectionTitle")}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {t("usageSectionSubtitle")}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {usageItems.map(({ key, bucket }) => {
                  const pct =
                    bucket.limit && bucket.limit > 0
                      ? Math.min(100, Math.round((bucket.used / bucket.limit) * 100))
                      : 0;
                  const nearCap =
                    bucket.limit !== null &&
                    bucket.limit > 0 &&
                    bucket.used >= bucket.limit;

                  return (
                    <div
                      key={key}
                      className="space-y-2.5 rounded-lg border border-border bg-secondary/50 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-foreground">
                          {key === "dataExports"
                            ? t("annualExports")
                            : t(`metrics.${key}`)}
                        </span>
                        <span
                          className={cn(
                            "font-mono text-xs font-bold tabular-nums",
                            nearCap ? "text-signal-amber" : "text-primary"
                          )}
                        >
                          {bucket.limit !== null
                            ? t("usedOfLimit", {
                                used: bucket.used.toLocaleString(locale),
                                limit: bucket.limit.toLocaleString(locale),
                              })
                            : t("usedUnlimited", {
                                used: bucket.used.toLocaleString(locale),
                              })}
                        </span>
                      </div>

                      {bucket.limit !== null ? (
                        <Progress
                          value={pct}
                          className="h-1.5 bg-background"
                        />
                      ) : (
                        <div className="h-1.5 w-full rounded-full bg-primary/25" />
                      )}

                      <p className="font-mono text-[10px] text-muted-foreground">
                        {bucket.resetsAt
                          ? t("resetsOn", { date: formatDate(bucket.resetsAt) })
                          : t("staticCapacity")}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Upgrade / Switch Annual Plan */}
            <section className="space-y-4 rounded-xl border border-border bg-card p-5">
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  {t("upgradeSectionTitle")}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {t("upgradeSectionSubtitle")}
                  {currency === "DZD"
                    ? ` · ${tCommon("currency.rateNotice")}`
                    : ""}
                </p>
              </div>

              {!isAdmin && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-signal-amber/35 bg-signal-amber/10 px-4 py-3 text-xs text-signal-amber"
                >
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                  <span>
                    {t("adminOnlyNotice", {
                      role: tSettings(`roles.${role}`),
                    })}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {selfServePlans.map((plan) => {
                  const isCurrent = billing.plan.code === plan.code;
                  const isBusy = subscribingCode === plan.code;

                  return (
                    <div
                      key={plan.id}
                      className={cn(
                        "flex flex-col justify-between rounded-lg border p-4",
                        isCurrent
                          ? "border-primary bg-primary/5"
                          : "border-border bg-secondary/50"
                      )}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-semibold uppercase text-muted-foreground">
                            {plan.code}
                          </span>
                          {isCurrent && (
                            <Badge
                              variant="outline"
                              className="border-primary/40 bg-primary/15 text-[10px] text-primary"
                            >
                              {t("currentPlanButton")}
                            </Badge>
                          )}
                        </div>
                        <h3 className="text-base font-bold text-foreground">
                          {plan.name}
                        </h3>
                        <p className="font-mono text-lg font-bold tabular-nums text-foreground">
                          {plan.annualPriceEur !== null
                            ? `${formatMoney(plan.annualPriceEur)} `
                            : t("customPrice")}
                          {plan.annualPriceEur !== null && (
                            <span className="text-xs font-normal text-muted-foreground">
                              {t("perYearUnit")}
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {plan.targetSegment}
                        </p>
                      </div>

                      <Button
                        type="button"
                        size="sm"
                        disabled={!isAdmin || isCurrent || subscribingCode !== null}
                        onClick={() => void handleSubscribe(plan)}
                        className={cn(
                          "mt-4 h-8 w-full text-xs font-semibold",
                          isCurrent
                            ? "border border-border bg-secondary text-muted-foreground"
                            : "bg-primary text-primary-foreground hover:bg-primary/90"
                        )}
                      >
                        {isCurrent
                          ? t("currentPlanButton")
                          : isBusy
                            ? t("switching")
                            : t("switchToPlan", { plan: plan.name })}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
