"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Minus,
  RefreshCw,
} from "lucide-react";
import { ScoutIqLogo } from "@/components/brand/ScoutIqLogo";
import { CurrencySwitcher } from "@/components/currency/CurrencySwitcher";
import { ThemeSwitcher } from "@/components/theme/ThemeSwitcher";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { isRtlLocale, routing, type AppLocale } from "@/i18n/routing";
import { apiClient } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type {
  PlanFeatures,
  PlanLimits,
  SubscriptionPlanDto,
} from "@/types/billing";

type ComparisonRowSpec =
  | {
      key: "annualPrice";
      kind: "price";
    }
  | {
      key:
        | "maxMembers"
        | "maxShortlists"
        | "maxShortlistPlayers"
        | "maxPipelineEntries"
        | "maxReportsPerYear"
        | "maxAiRequestsPerMonth"
        | "maxExportsPerYear"
        | "maxComparePlayers";
      kind: "limit";
      limitKey: keyof PlanLimits;
      fallbackKey?: keyof PlanLimits;
    }
  | {
      key:
        | "csvImport"
        | "aiAssistant"
        | "pipelineKanban"
        | "prioritySupport"
        | "customIntegrations";
      kind: "feature";
      featureKey: keyof PlanFeatures;
    };

const COMPARISON_ROWS: ComparisonRowSpec[] = [
  { key: "annualPrice", kind: "price" },
  {
    key: "maxMembers",
    kind: "limit",
    limitKey: "maxMembers",
    fallbackKey: "maxUsers",
  },
  { key: "maxShortlists", kind: "limit", limitKey: "maxShortlists" },
  {
    key: "maxShortlistPlayers",
    kind: "limit",
    limitKey: "maxShortlistPlayers",
  },
  {
    key: "maxPipelineEntries",
    kind: "limit",
    limitKey: "maxPipelineEntries",
  },
  {
    key: "maxReportsPerYear",
    kind: "limit",
    limitKey: "maxReportsPerYear",
    fallbackKey: "maxAnnualReports",
  },
  {
    key: "maxAiRequestsPerMonth",
    kind: "limit",
    limitKey: "maxAiRequestsPerMonth",
    fallbackKey: "maxMonthlyAiRequests",
  },
  {
    key: "maxExportsPerYear",
    kind: "limit",
    limitKey: "maxExportsPerYear",
    fallbackKey: "maxAnnualDataExports",
  },
  {
    key: "maxComparePlayers",
    kind: "limit",
    limitKey: "maxComparePlayers",
  },
  { key: "csvImport", kind: "feature", featureKey: "csvImport" },
  { key: "aiAssistant", kind: "feature", featureKey: "aiAssistant" },
  { key: "pipelineKanban", kind: "feature", featureKey: "pipelineKanban" },
  { key: "prioritySupport", kind: "feature", featureKey: "prioritySupport" },
  {
    key: "customIntegrations",
    kind: "feature",
    featureKey: "customIntegrations",
  },
];

function readLimitValue(
  limits: PlanLimits,
  primary: keyof PlanLimits,
  fallback?: keyof PlanLimits
): number | null {
  const val = limits[primary];
  if (val === null) return null;
  if (typeof val === "number") return val;
  if (fallback) {
    const fb = limits[fallback];
    if (fb === null) return null;
    if (typeof fb === "number") return fb;
  }
  return null;
}

export function PricingView() {
  const locale = useLocale() as AppLocale;
  const dir = isRtlLocale(locale) ? "rtl" : "ltr";
  const router = useRouter();
  const pathname = usePathname();
  const { isHydrated, isAuthenticated } = useAuth();

  const t = useTranslations("Pricing");
  const tCommon = useTranslations("Common");
  const { currency, formatMoney } = useCurrency();

  const [plans, setPlans] = React.useState<SubscriptionPlanDto[]>([]);
  const [reloadNonce, setReloadNonce] = React.useState(0);
  const [resolvedNonce, setResolvedNonce] = React.useState<number | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    apiClient
      .get<SubscriptionPlanDto[]>("/billing/plans", { skipAuthRedirect: true })
      .then((data) => {
        if (cancelled) return;
        setPlans(data);
        setError(null);
        setResolvedNonce(reloadNonce);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : t("errorTitle"));
        setResolvedNonce(reloadNonce);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadNonce, t]);

  const loading = resolvedNonce !== reloadNonce;

  const handleLocaleSwitch = (nextLocale: AppLocale) => {
    if (nextLocale !== locale) {
      router.replace(pathname, { locale: nextLocale });
    }
  };

  return (
    <div
      dir={dir}
      className="min-h-screen bg-[#0B111E] text-[#F1F5F9] selection:bg-[#10B981]/25"
    >
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#1E293B] bg-[#0B111E]/95 backdrop-blur-xs">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center">
            <ScoutIqLogo variant="compact" />
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="hidden text-xs font-medium text-[#94A3B8] transition-colors hover:text-[#F1F5F9] sm:inline-block"
            >
              {t("nav.home")}
            </Link>

            <ThemeSwitcher className="bg-[#111927]" />

            <CurrencySwitcher compact className="h-8 bg-[#111927]" />

            <nav
              aria-label={tCommon("language")}
              className="flex items-center rounded border border-[#1E293B] bg-[#111927] p-0.5"
            >
              {routing.locales.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleLocaleSwitch(code)}
                  className={cn(
                    "rounded-xs px-2 py-1 font-mono text-[11px] font-semibold uppercase transition-colors",
                    locale === code
                      ? "bg-emerald-50 text-emerald-700 dark:bg-[#1E293B] dark:text-[#F1F5F9]"
                      : "text-slate-600 hover:text-slate-900 dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]"
                  )}
                >
                  {code}
                </button>
              ))}
            </nav>

            {isHydrated && isAuthenticated ? (
              <Link
                href="/billing"
                className="inline-flex h-8 items-center gap-1.5 rounded bg-[#10B981] px-3 text-xs font-semibold text-[#06281E] transition-colors hover:bg-[#059669]"
              >
                <span>{t("nav.dashboard")}</span>
                <ArrowRight className="size-3.5 rtl:rotate-180" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex h-8 items-center rounded border border-[#1E293B] bg-[#111927] px-3 text-xs font-medium text-[#F1F5F9] transition-colors hover:border-[#334155] hover:bg-[#1E293B]"
                >
                  {t("nav.signIn")}
                </Link>
                <Link
                  href="/login?mode=register"
                  className="hidden h-8 items-center gap-1.5 rounded bg-[#10B981] px-3 text-xs font-semibold text-[#06281E] transition-colors hover:bg-[#059669] sm:inline-flex"
                >
                  <span>{t("nav.createWorkspace")}</span>
                  <ArrowRight className="size-3.5 rtl:rotate-180" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Header */}
      <section className="border-b border-[#1E293B] px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl space-y-4 text-center">
          <div className="inline-flex items-center gap-2 rounded border border-[#1E293B] bg-[#111927] px-3 py-1 font-mono text-[10px] font-semibold tracking-wider text-[#10B981]">
            <span className="size-1.5 rounded-full bg-[#10B981]" />
            <span>{t("hero.badge")}</span>
          </div>
          <h1 className="font-heading text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
            {t("hero.title")}
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-[#94A3B8] sm:text-base">
            {t("hero.subtitle")}
          </p>
          <p className="font-mono text-xs text-[#94A3B8]">
            {currency === "DZD"
              ? `${t("hero.annualOnlyNotice")} · ${tCommon("currency.rateNotice")}`
              : t("hero.annualOnlyNotice")}
          </p>
        </div>
      </section>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 lg:px-8">
        {loading && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-80 animate-pulse rounded-lg border border-[#1E293B] bg-[#111927]"
              />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="flex flex-col items-center justify-center rounded-lg border border-signal-crimson/40 bg-[#111927] px-6 py-12 text-center">
            <AlertCircle className="mb-3 size-8 text-signal-crimson" />
            <p className="text-sm font-semibold text-[#F1F5F9]">
              {t("errorTitle")}
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">{error}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="mt-4 h-8 gap-1.5 border-[#1E293B] bg-[#0B111E] text-xs"
            >
              <RefreshCw className="size-3.5" />
              {t("retry")}
            </Button>
          </div>
        )}

        {!loading && !error && plans.length > 0 && (
          <>
            {/* Plan Cards */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
              {plans.map((plan) => {
                const isFeatured = plan.code === "CLUB_PRO";
                const aiLimit = readLimitValue(
                  plan.limits,
                  "maxAiRequestsPerMonth",
                  "maxMonthlyAiRequests"
                );
                const reportLimit = readLimitValue(
                  plan.limits,
                  "maxReportsPerYear",
                  "maxAnnualReports"
                );
                const memberLimit = readLimitValue(
                  plan.limits,
                  "maxMembers",
                  "maxUsers"
                );
                const shortlistLimit = readLimitValue(
                  plan.limits,
                  "maxShortlists"
                );

                const ctaHref =
                  isHydrated && isAuthenticated
                    ? `/billing?plan=${encodeURIComponent(plan.code)}`
                    : `/login?mode=register&plan=${encodeURIComponent(plan.code)}`;

                return (
                  <div
                    key={plan.id}
                    className={cn(
                      "flex flex-col justify-between rounded-lg border bg-[#111927] p-5",
                      isFeatured
                        ? "border-[#10B981]"
                        : "border-[#1E293B]"
                    )}
                  >
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                            {plan.code}
                          </span>
                          <h2 className="mt-1 font-heading text-lg font-bold text-[#F1F5F9]">
                            {plan.name}
                          </h2>
                        </div>
                        {isFeatured && (
                          <Badge
                            variant="outline"
                            className="border-[#10B981]/40 bg-[#10B981]/10 font-mono text-[9px] font-semibold text-[#10B981]"
                          >
                            {t("cards.recommendedTag")}
                          </Badge>
                        )}
                      </div>

                      <p className="min-h-8 text-xs leading-relaxed text-[#94A3B8]">
                        {plan.targetSegment}
                      </p>

                      <div className="border-y border-[#1E293B] py-4">
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-mono text-2xl font-bold tabular-nums text-[#F1F5F9]">
                            {plan.annualPriceEur !== null
                              ? formatMoney(plan.annualPriceEur)
                              : t("cards.customPrice")}
                          </span>
                          {plan.annualPriceEur !== null && (
                            <span className="text-xs text-[#94A3B8]">
                              {t("cards.perYear")}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 font-mono text-[10px] text-[#94A3B8]">
                          {plan.annualPriceEur !== null
                            ? t("cards.annualBillingTag")
                            : t("cards.enterpriseBillingTag")}
                        </p>
                      </div>

                      <ul className="space-y-2 text-xs text-[#F1F5F9]">
                        <li className="flex items-center gap-2">
                          <Check className="size-3.5 shrink-0 text-[#10B981]" />
                          <span>
                            {aiLimit !== null
                              ? t("cards.highlights.aiRequests", {
                                  limit: aiLimit.toLocaleString(locale),
                                })
                              : t("cards.highlights.aiUnlimited")}
                          </span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="size-3.5 shrink-0 text-[#10B981]" />
                          <span>
                            {reportLimit !== null
                              ? t("cards.highlights.reports", {
                                  limit: reportLimit.toLocaleString(locale),
                                })
                              : t("cards.highlights.reportsUnlimited")}
                          </span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="size-3.5 shrink-0 text-[#10B981]" />
                          <span>
                            {memberLimit === null
                              ? t("cards.highlights.membersUnlimited")
                              : memberLimit === 1
                                ? t("cards.highlights.membersSingle")
                                : t("cards.highlights.members", {
                                    limit: memberLimit.toLocaleString(locale),
                                  })}
                          </span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="size-3.5 shrink-0 text-[#10B981]" />
                          <span>
                            {shortlistLimit !== null
                              ? t("cards.highlights.shortlists", {
                                  limit: shortlistLimit.toLocaleString(locale),
                                })
                              : t("cards.highlights.shortlistsUnlimited")}
                          </span>
                        </li>
                      </ul>
                    </div>

                    <Link
                      href={ctaHref}
                      className={cn(
                        "mt-6 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded text-xs font-semibold transition-colors",
                        isFeatured
                          ? "bg-[#10B981] text-[#06281E] hover:bg-[#059669]"
                          : "border border-[#1E293B] bg-[#0B111E] text-[#F1F5F9] hover:border-[#334155] hover:bg-[#1E293B]"
                      )}
                    >
                      <span>
                        {isHydrated && isAuthenticated
                          ? t("cards.managePlan")
                          : t("cards.selectPlan", { plan: plan.name })}
                      </span>
                      <ArrowRight className="size-3.5 rtl:rotate-180" />
                    </Link>
                  </div>
                );
              })}
            </div>

            {/* Dynamic Feature & Limit Comparison Matrix */}
            <section className="overflow-hidden rounded-lg border border-[#1E293B] bg-[#111927]">
              <div className="border-b border-[#1E293B] bg-[#0B111E] px-5 py-4">
                <h2 className="font-heading text-base font-bold text-[#F1F5F9]">
                  {t("matrix.title")}
                </h2>
                <p className="mt-0.5 text-xs text-[#94A3B8]">
                  {t("matrix.subtitle")}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#1E293B] bg-[#0B111E]/70">
                      <th className="min-w-52 px-4 py-3 text-start text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                        {t("matrix.capabilityCol")}
                      </th>
                      {plans.map((plan) => (
                        <th
                          key={plan.id}
                          className="min-w-32 px-4 py-3 text-end text-xs font-semibold text-[#F1F5F9]"
                        >
                          {plan.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E293B]">
                    {COMPARISON_ROWS.map((row) => (
                      <tr
                        key={row.key}
                        className="transition-colors hover:bg-[#172235]/50"
                      >
                        <td className="px-4 py-3 font-medium text-[#F1F5F9]">
                          {row.kind === "price"
                            ? t("matrix.rows.annualPriceDynamic", { currency })
                            : t(`matrix.rows.${row.key}`)}
                        </td>
                        {plans.map((plan) => {
                          if (row.kind === "price") {
                            return (
                              <td
                                key={plan.id}
                                className="px-4 py-3 text-end font-mono font-semibold tabular-nums text-[#10B981]"
                              >
                                {plan.annualPriceEur !== null
                                  ? formatMoney(plan.annualPriceEur)
                                  : t("cards.customPrice")}
                              </td>
                            );
                          }

                          if (row.kind === "limit") {
                            const val = readLimitValue(
                              plan.limits,
                              row.limitKey,
                              row.fallbackKey
                            );
                            return (
                              <td
                                key={plan.id}
                                className="px-4 py-3 text-end font-mono tabular-nums text-[#F1F5F9]"
                              >
                                {val === null
                                  ? t("matrix.unlimited")
                                  : val.toLocaleString(locale)}
                              </td>
                            );
                          }

                          const enabled = Boolean(
                            plan.features[row.featureKey]
                          );
                          return (
                            <td key={plan.id} className="px-4 py-3 text-end">
                              {enabled ? (
                                <span
                                  aria-label={t("matrix.included")}
                                  className="inline-flex items-center justify-end gap-1 text-[#10B981]"
                                >
                                  <Check className="size-4" />
                                </span>
                              ) : (
                                <span
                                  aria-label={t("matrix.notIncluded")}
                                  className="inline-flex items-center justify-end text-[#475569]"
                                >
                                  <Minus className="size-4" />
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
