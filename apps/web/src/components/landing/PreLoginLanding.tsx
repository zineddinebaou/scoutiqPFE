"use client";

import * as React from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Lock,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { ScoutIqLogo } from "@/components/brand/ScoutIqLogo";
import { CurrencySwitcher } from "@/components/currency/CurrencySwitcher";
import { ThemeSwitcher } from "@/components/theme/ThemeSwitcher";
import { useCurrency } from "@/contexts/CurrencyContext";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { isRtlLocale, routing, type AppLocale } from "@/i18n/routing";
import { cn } from "@/lib/utils";

type WorkbenchTab = "table" | "radar" | "pipeline";
type PosFilter = "ALL" | "CB" | "CDM" | "RW";

interface PreviewPlayerRow {
  id: string;
  name: string;
  club: string;
  pos: "CB" | "CDM" | "RW";
  age: number;
  minutesRaw: number;
  minutesFormatted: string;
  progPer90: string;
  rating: string;
  percentile: number;
  radarProfile: readonly number[];
}

const PREVIEW_PLAYERS: PreviewPlayerRow[] = [
  {
    id: "p1",
    name: "Yacine Benkhelifa",
    club: "Paradou AC",
    pos: "CDM",
    age: 21,
    minutesRaw: 1890,
    minutesFormatted: "1,890",
    progPer90: "8.90",
    rating: "88.4",
    percentile: 94,
    radarProfile: [94, 88, 84, 87, 79, 71],
  },
  {
    id: "p2",
    name: "Anis Boudjema",
    club: "MC Alger",
    pos: "CB",
    age: 22,
    minutesRaw: 1710,
    minutesFormatted: "1,710",
    progPer90: "5.68",
    rating: "82.4",
    percentile: 86,
    radarProfile: [82, 87, 84, 73, 49, 91],
  },
  {
    id: "p3",
    name: "Riyad Mansouri",
    club: "CR Belouizdad",
    pos: "RW",
    age: 20,
    minutesRaw: 1440,
    minutesFormatted: "1,440",
    progPer90: "5.50",
    rating: "84.9",
    percentile: 91,
    radarProfile: [78, 42, 48, 83, 89, 54],
  },
];

const POS_FILTERS: PosFilter[] = ["ALL", "CB", "CDM", "RW"];

const RADAR_AXES = [
  "progPasses",
  "interceptions",
  "tackles",
  "pressures",
  "xa",
  "aerial",
] as const;

const PIPELINE_CARDS = [
  {
    stage: "SCOUTING" as const,
    player: "Anis Boudjema",
    pos: "CB · 22",
    club: "MC Alger",
    priority: "priorityHigh" as const,
    rating: "82.4",
  },
  {
    stage: "SHORTLISTED" as const,
    player: "Yacine Benkhelifa",
    pos: "CDM · 21",
    club: "Paradou AC",
    priority: "priorityHigh" as const,
    rating: "88.4",
  },
  {
    stage: "NEGOTIATION" as const,
    player: "Riyad Mansouri",
    pos: "RW · 20",
    club: "CR Belouizdad",
    priority: "priorityMed" as const,
    rating: "84.9",
  },
];

function polarPoint(
  cx: number,
  cy: number,
  maxR: number,
  index: number,
  total: number,
  valuePct: number
): string {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / total;
  const r = (valuePct / 100) * maxR;
  const x = cx + r * Math.cos(angle);
  const y = cy + r * Math.sin(angle);
  return `${x.toFixed(1)},${y.toFixed(1)}`;
}

export function PreLoginLanding() {
  const locale = useLocale() as AppLocale;
  const dir = isRtlLocale(locale) ? "rtl" : "ltr";
  const router = useRouter();
  const pathname = usePathname();

  const t = useTranslations("Landing");
  const tCommon = useTranslations("Common");
  const { currency, formatMoney } = useCurrency();

  const [activeTab, setActiveTab] = React.useState<WorkbenchTab>("table");
  const [posFilter, setPosFilter] = React.useState<PosFilter>("ALL");
  const [selectedRowId, setSelectedRowId] = React.useState<string>("p1");
  const [selectedPipelineStage, setSelectedPipelineStage] =
    React.useState<(typeof PIPELINE_CARDS)[number]["stage"]>("SHORTLISTED");

  const filteredRows = React.useMemo(() => {
    if (posFilter === "ALL") return PREVIEW_PLAYERS;
    return PREVIEW_PLAYERS.filter((row) => row.pos === posFilter);
  }, [posFilter]);

  const activePlayer =
    filteredRows.find((p) => p.id === selectedRowId) ??
    filteredRows[0] ??
    PREVIEW_PLAYERS[0];

  const handleLocaleSwitch = (nextLocale: AppLocale) => {
    if (nextLocale !== locale) {
      router.replace(pathname, { locale: nextLocale });
    }
  };

  const candidatePolygon = activePlayer.radarProfile
    .map((val, idx) => polarPoint(100, 100, 74, idx, RADAR_AXES.length, val))
    .join(" ");

  const medianPolygon = RADAR_AXES.map((_, idx) =>
    polarPoint(100, 100, 74, idx, RADAR_AXES.length, 50)
  ).join(" ");

  return (
    <div
      dir={dir}
      className="min-h-screen bg-[#F8FAFC] text-[#0F172A] selection:bg-[#15803D]/20 dark:bg-[#090D16] dark:text-[#F1F5F9] dark:selection:bg-[#10B981]/25"
    >
      {/* Sticky Top Navigation (Frosted White Editorial in Light Mode, Architectural Dark in Dark Mode) */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-[#1E293B] dark:bg-[#090D16] dark:backdrop-blur-none">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="flex cursor-pointer items-center rounded-[6px] focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:outline-none dark:focus-visible:ring-[#0EA5E9]"
            >
              <ScoutIqLogo variant="compact" />
            </Link>

            <nav aria-label={t("nav.pricing")} className="hidden sm:block">
              <Link
                href="/pricing"
                className="cursor-pointer rounded-[6px] px-2 py-1 text-xs font-medium text-slate-600 transition-colors duration-200 hover:text-slate-950 focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:outline-none motion-reduce:transition-none dark:text-[#94A3B8] dark:hover:text-[#F1F5F9] dark:focus-visible:ring-[#0EA5E9]"
              >
                {t("nav.pricing")}
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeSwitcher className="border-slate-200 bg-slate-100/80 dark:border-[#1E293B] dark:bg-[#0F1623]" />

            <CurrencySwitcher
              compact
              className="h-8 border-slate-200 bg-slate-100/80 dark:border-[#1E293B] dark:bg-[#0F1623]"
            />

            <nav
              aria-label={t("nav.languageAria")}
              className="flex items-center rounded-[6px] border border-slate-200 bg-slate-100/80 p-0.5 dark:border-[#1E293B] dark:bg-[#0F1623]"
            >
              {routing.locales.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleLocaleSwitch(code)}
                  className={cn(
                    "cursor-pointer rounded-[4px] px-2 py-1 font-mono text-[11px] font-semibold uppercase transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:outline-none motion-reduce:transition-none dark:focus-visible:ring-[#0EA5E9]",
                    locale === code
                      ? "bg-white text-slate-900 shadow-xs dark:bg-[#151E2E] dark:text-[#F1F5F9] dark:shadow-none"
                      : "text-slate-600 hover:text-slate-950 dark:text-[#94A3B8] dark:hover:text-[#F1F5F9]"
                  )}
                >
                  {code}
                </button>
              ))}
            </nav>

            <Link
              href="/login"
              className="inline-flex h-8 cursor-pointer items-center rounded-full border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-900 transition-colors duration-200 hover:border-slate-300 hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:outline-none motion-reduce:transition-none dark:rounded-[6px] dark:border-[#1E293B] dark:bg-[#0F1623] dark:px-3 dark:text-[#F1F5F9] dark:hover:border-[#334155] dark:hover:bg-[#151E2E] dark:focus-visible:ring-[#0EA5E9]"
            >
              {t("nav.signIn")}
            </Link>

            <Link
              href="/login?mode=register"
              className="hidden h-8 cursor-pointer items-center gap-1.5 rounded-full bg-[#111111] px-4 text-xs font-semibold text-white transition-colors duration-200 hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:outline-none motion-reduce:transition-none dark:rounded-[6px] dark:bg-[#10B981] dark:px-3 dark:text-[#06281E] dark:hover:bg-[#059669] dark:focus-visible:ring-[#0EA5E9] sm:inline-flex"
            >
              <span>{t("nav.createWorkspace")}</span>
              <ArrowRight className="size-3.5 rtl:rotate-180" />
            </Link>
          </div>
        </div>
      </header>

      {/* Editorial Hero + Blended Stadium Action + Live Scouting Terminal */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white dark:border-[#1E293B] dark:bg-[#090D16] dark:tactical-grid-bg">
        {/* Light Mode Editorial Blended Stadium Backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden dark:hidden"
        >
          <div className="relative h-full w-full lg:ms-auto lg:w-[68%] rtl:lg:ms-0 rtl:lg:me-auto">
            <Image
              src="/images/hero-stadium.jpg"
              alt={t("hero.heroImageAlt")}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 68vw"
              className="object-cover object-right opacity-90"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-r from-white via-white/92 via-42% to-transparent rtl:bg-gradient-to-l" />
          <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-white/50" />
        </div>

        <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:px-8 lg:py-20">
          {/* Left 5 Cols: Editorial Copy + Solid Ink CTA + Social Proof */}
          <div className="space-y-6 lg:col-span-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/90 px-3 py-1 font-mono text-[10px] font-semibold tracking-wider text-emerald-800 dark:rounded-[6px] dark:border-[#1E293B] dark:bg-[#0F1623] dark:px-2.5 dark:text-[#94A3B8]">
              <span className="size-1.5 rounded-full bg-[#15803D] dark:bg-[#10B981]" />
              <span>{t("hero.badge")}</span>
            </div>

            <h1 className="font-heading text-3xl font-bold tracking-tight text-slate-950 dark:text-[#F1F5F9] sm:text-4xl lg:leading-[1.1]">
              {t("hero.headline")}
            </h1>

            <p className="max-w-lg text-sm leading-relaxed text-slate-600 dark:text-[#94A3B8] sm:text-base">
              {t("hero.subheadline")}
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/login?mode=register"
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-[#111111] px-5 text-xs font-semibold text-white shadow-sm transition-colors duration-200 hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:outline-none motion-reduce:transition-none dark:rounded-[6px] dark:bg-[#10B981] dark:px-4 dark:text-[#06281E] dark:shadow-none dark:hover:bg-[#059669] dark:focus-visible:ring-[#0EA5E9]"
              >
                <span>{t("hero.primaryCta")}</span>
                <ArrowRight className="size-3.5 rtl:rotate-180" />
              </Link>

              <Link
                href="/login"
                className="inline-flex h-10 cursor-pointer items-center rounded-full border border-slate-300 bg-white/95 px-5 text-xs font-medium text-slate-900 transition-colors duration-200 hover:border-slate-400 hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:outline-none motion-reduce:transition-none dark:rounded-[6px] dark:border-[#1E293B] dark:bg-[#0F1623] dark:px-4 dark:text-[#F1F5F9] dark:hover:border-[#334155] dark:hover:bg-[#151E2E] dark:focus-visible:ring-[#0EA5E9]"
              >
                {t("hero.secondaryCta")}
              </Link>

              <Link
                href="/pricing"
                className="inline-flex h-10 cursor-pointer items-center gap-1 px-1.5 font-mono text-[11px] font-semibold text-[#15803D] transition-colors duration-200 hover:underline focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:outline-none motion-reduce:transition-none dark:font-medium dark:text-[#10B981] dark:focus-visible:ring-[#0EA5E9]"
              >
                <span>{t("hero.pricingCtaDynamic", { price: formatMoney(99) })}</span>
                <ArrowUpRight className="size-3.5 rtl:-scale-x-100" />
              </Link>
            </div>

            {/* Compact Social-Proof Club Cluster */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="flex -space-x-2 rtl:space-x-reverse">
                {(["FC", "OM", "AC", "SL"] as const).map((code) => (
                  <span
                    key={code}
                    className="inline-flex size-7 items-center justify-center rounded-full border-2 border-white bg-slate-900 font-mono text-[9px] font-bold text-white shadow-xs dark:border-[#090D16] dark:bg-[#151E2E] dark:text-[#10B981]"
                  >
                    {code}
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-800 dark:border-[#10B981]/35 dark:bg-[#10B981]/10 dark:text-[#10B981]">
                  {t("hero.socialProofCount")}
                </span>
                <span className="text-slate-600 dark:text-[#94A3B8]">
                  {t("hero.socialProofLabel")}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-200 pt-4 font-mono text-[11px] font-medium text-slate-500 tabular-nums dark:border-[#1E293B] dark:text-[#94A3B8]">
              <span>{t("hero.trust.isolated")}</span>
              <span className="text-slate-300 dark:text-[#334155]">·</span>
              <span>{t("hero.trust.metrics")}</span>
              <span className="text-slate-300 dark:text-[#334155]">·</span>
              <span className="text-slate-900 dark:text-[#F1F5F9]">{t("hero.trust.locales")}</span>
            </div>
          </div>

          {/* Right 7 Cols: Live Scouting Terminal Preview */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white/95 shadow-lg backdrop-blur-xs dark:rounded-[6px] dark:border-[#1E293B] dark:bg-[#0F1623] dark:shadow-none">
              {/* Terminal Chrome & Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E293B] bg-[#090D16] px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-[#94A3B8]">
                    {t("workbench.title")}
                  </span>
                  <span className="rounded-[4px] border border-[#1E293B] bg-[#0F1623] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#F59E0B]">
                    {t("workbench.syntheticBadge")}
                  </span>
                </div>

                <div
                  role="tablist"
                  className="flex flex-wrap items-center gap-1"
                >
                  {(["table", "radar", "pipeline"] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={activeTab === tab}
                      onClick={() => setActiveTab(tab)}
                      className={cn(
                        "cursor-pointer rounded-[4px] border px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-[#0EA5E9] focus-visible:outline-none motion-reduce:transition-none",
                        activeTab === tab
                          ? "border-[#334155] bg-[#151E2E] text-[#F1F5F9]"
                          : "border-transparent text-[#94A3B8] hover:text-[#F1F5F9]"
                      )}
                    >
                      {t(`workbench.tabs.${tab}`)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tab 01: Scouting Matrix */}
              {activeTab === "table" && (
                <div>
                  {/* Position Filter Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E293B] bg-[#090D16]/50 px-4 py-2">
                    <div className="flex items-center gap-1">
                      {POS_FILTERS.map((pos) => (
                        <button
                          key={pos}
                          type="button"
                          onClick={() => setPosFilter(pos)}
                          className={cn(
                            "cursor-pointer rounded-[4px] border px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors",
                            posFilter === pos
                              ? "border-[#10B981]/50 bg-[#10B981]/15 text-[#10B981]"
                              : "border-[#1E293B] bg-[#0F1623] text-[#94A3B8] hover:text-[#F1F5F9]"
                          )}
                        >
                          {pos === "ALL"
                            ? t("workbench.table.allPositions")
                            : pos}
                        </button>
                      ))}
                    </div>

                    <span className="font-mono text-[10px] text-[#10B981] tabular-nums">
                      {t("workbench.table.confidenceHigh", {
                        minutes: activePlayer.minutesFormatted,
                      })}
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#1E293B] bg-[#090D16]/70 text-[10px] font-semibold tracking-wider text-[#94A3B8] uppercase">
                          <th className="px-4 py-2.5 text-start">
                            {t("workbench.table.player")}
                          </th>
                          <th className="px-2.5 py-2.5 text-center">
                            {t("workbench.table.pos")}
                          </th>
                          <th className="px-2.5 py-2.5 text-end">
                            {t("workbench.table.age")}
                          </th>
                          <th className="px-2.5 py-2.5 text-end">
                            {t("workbench.table.minutes")}
                          </th>
                          <th className="px-2.5 py-2.5 text-end">
                            {t("workbench.table.progPer90")}
                          </th>
                          <th className="px-2.5 py-2.5 text-end">
                            {t("workbench.table.rating")}
                          </th>
                          <th className="px-4 py-2.5 text-end">
                            {t("workbench.table.percentile")}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1E293B]">
                        {filteredRows.map((row) => {
                          const isSelected = activePlayer.id === row.id;
                          return (
                            <tr
                              key={row.id}
                              onClick={() => setSelectedRowId(row.id)}
                              className={cn(
                                "cursor-pointer transition-colors duration-150 motion-reduce:transition-none",
                                isSelected
                                  ? "bg-[#151E2E]"
                                  : "hover:bg-[#151E2E]/60"
                              )}
                            >
                              <td className="px-4 py-2.5">
                                <p className="font-semibold text-[#F1F5F9]">
                                  {row.name}
                                </p>
                                <p className="text-[11px] text-[#94A3B8]">
                                  {row.club}
                                </p>
                              </td>
                              <td className="px-2.5 py-2.5 text-center">
                                <span className="inline-block rounded-[4px] border border-[#1E293B] bg-[#090D16] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#F1F5F9]">
                                  {row.pos}
                                </span>
                              </td>
                              <td className="px-2.5 py-2.5 text-end font-mono text-[#94A3B8] tabular-nums">
                                {row.age}
                              </td>
                              <td className="px-2.5 py-2.5 text-end font-mono text-[#94A3B8] tabular-nums">
                                {row.minutesFormatted}
                              </td>
                              <td className="px-2.5 py-2.5 text-end font-mono font-semibold text-[#F1F5F9] tabular-nums">
                                {row.progPer90}
                              </td>
                              <td className="px-2.5 py-2.5 text-end font-mono font-bold text-[#10B981] tabular-nums">
                                {row.rating}
                              </td>
                              <td className="px-4 py-2.5 text-end">
                                <div className="flex items-center justify-end gap-2">
                                  <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#090D16]">
                                    <div
                                      className="h-full bg-[#10B981]"
                                      style={{ width: `${row.percentile}%` }}
                                    />
                                  </div>
                                  <span className="w-6 text-end font-mono text-[11px] font-semibold text-[#F1F5F9] tabular-nums">
                                    {row.percentile}
                                  </span>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E293B] bg-[#090D16]/70 px-4 py-2 font-mono text-[10px] text-[#94A3B8]">
                    <span>{t("workbench.table.footer")}</span>
                    <span className="text-[#F1F5F9] tabular-nums">
                      {t("workbench.table.selectedLabel")}:{" "}
                      <strong className="text-[#10B981]">
                        {activePlayer.name} · {activePlayer.pos} ·{" "}
                        {activePlayer.age}
                      </strong>
                    </span>
                  </div>
                </div>
              )}

              {/* Tab 02: Radar Percentiles */}
              {activeTab === "radar" && (
                <div className="grid grid-cols-1 items-center gap-4 p-4 sm:grid-cols-12">
                  <div
                    dir="ltr"
                    className="flex flex-col items-center justify-center sm:col-span-5"
                  >
                    <svg
                      viewBox="0 0 200 200"
                      className="size-48"
                      aria-label={t("workbench.radar.title")}
                    >
                      {[25, 50, 75, 100].map((ring) => (
                        <polygon
                          key={ring}
                          points={RADAR_AXES.map((_, idx) =>
                            polarPoint(
                              100,
                              100,
                              74,
                              idx,
                              RADAR_AXES.length,
                              ring
                            )
                          ).join(" ")}
                          fill="none"
                          stroke="var(--border-elevated)"
                          strokeWidth="1"
                        />
                      ))}
                      {RADAR_AXES.map((_, idx) => {
                        const end = polarPoint(
                          100,
                          100,
                          74,
                          idx,
                          RADAR_AXES.length,
                          100
                        ).split(",");
                        return (
                          <line
                            key={idx}
                            x1="100"
                            y1="100"
                            x2={end[0]}
                            y2={end[1]}
                            stroke="var(--border-elevated)"
                            strokeWidth="1"
                          />
                        );
                      })}
                      <polygon
                        points={medianPolygon}
                        fill="#0EA5E9"
                        fillOpacity="0.1"
                        stroke="#0EA5E9"
                        strokeWidth="1.5"
                        strokeDasharray="3 3"
                      />
                      <polygon
                        points={candidatePolygon}
                        fill="#10B981"
                        fillOpacity="0.22"
                        stroke="#10B981"
                        strokeWidth="2"
                      />
                    </svg>
                    <div className="mt-1 flex items-center gap-4 text-[10px] text-[#94A3B8]">
                      <span className="flex items-center gap-1.5">
                        <span className="inline-block size-2 rounded-full bg-[#10B981]" />
                        {activePlayer.name} ({activePlayer.pos})
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="inline-block size-2 rounded-full bg-[#0EA5E9]" />
                        {t("workbench.radar.medianLabel")}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2.5 sm:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#F1F5F9]">
                        {t("workbench.radar.title")}
                      </p>
                      <div className="flex items-center gap-1">
                        {PREVIEW_PLAYERS.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setSelectedRowId(p.id)}
                            className={cn(
                              "cursor-pointer rounded-[4px] border px-1.5 py-0.5 font-mono text-[10px] transition-colors",
                              activePlayer.id === p.id
                                ? "border-[#10B981]/50 bg-[#10B981]/15 text-[#10B981]"
                                : "border-[#1E293B] bg-[#090D16] text-[#94A3B8] hover:text-[#F1F5F9]"
                            )}
                          >
                            {p.pos}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="divide-y divide-[#1E293B] rounded-[6px] border border-[#1E293B] bg-[#090D16]/75">
                      {RADAR_AXES.map((axisKey, idx) => {
                        const pctVal = activePlayer.radarProfile[idx] ?? 50;
                        return (
                          <div
                            key={axisKey}
                            className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                          >
                            <span className="text-[#94A3B8]">
                              {t(`workbench.radar.axes.${axisKey}`)}
                            </span>
                            <div className="flex items-center gap-2.5">
                              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#151E2E]">
                                <div
                                  className="h-full bg-[#10B981]"
                                  style={{ width: `${pctVal}%` }}
                                />
                              </div>
                              <span className="w-7 text-end font-mono font-semibold text-[#10B981] tabular-nums">
                                {pctVal}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 03: Recruitment Pipeline */}
              {activeTab === "pipeline" && (
                <div className="space-y-3 p-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {PIPELINE_CARDS.map((card) => {
                      const active = selectedPipelineStage === card.stage;
                      return (
                        <button
                          key={card.stage}
                          type="button"
                          onClick={() => setSelectedPipelineStage(card.stage)}
                          className={cn(
                            "cursor-pointer space-y-2.5 rounded-[6px] border p-3 text-start transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[#0EA5E9] focus-visible:outline-none motion-reduce:transition-none",
                            active
                              ? "border-[#10B981]/50 bg-[#151E2E]"
                              : "border-[#1E293B] bg-[#090D16]/75 hover:border-[#334155]"
                          )}
                        >
                          <div className="flex items-center justify-between border-b border-[#1E293B] pb-2">
                            <span className="font-mono text-[10px] font-semibold tracking-wider text-[#94A3B8] uppercase">
                              {t(`workbench.pipeline.stages.${card.stage}`)}
                            </span>
                            <span className="font-mono text-[10px] text-[#F1F5F9] tabular-nums">
                              1
                            </span>
                          </div>
                          <div className="space-y-1.5 rounded-[4px] border border-[#1E293B] bg-[#0F1623] p-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate text-xs font-semibold text-[#F1F5F9]">
                                {card.player}
                              </span>
                              <span className="font-mono text-[11px] font-bold text-[#10B981] tabular-nums">
                                {card.rating}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#94A3B8] tabular-nums">
                              {card.pos} · {card.club}
                            </p>
                            <div className="flex items-center justify-between pt-1">
                              <span className="rounded-[4px] border border-[#1E293B] bg-[#090D16] px-1.5 py-0.5 text-[10px] text-[#94A3B8]">
                                {t(`workbench.pipeline.${card.priority}`)}
                              </span>
                              <span className="text-[10px] text-[#94A3B8]">
                                {t("workbench.pipeline.scoutNote")}
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <p className="font-mono text-[10px] text-[#94A3B8]">
                    {t("workbench.pipeline.interactiveHint")}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Asymmetric Sports Editorial Section */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:rounded-[6px] dark:border-[#1E293B] dark:bg-[#0F1623] dark:shadow-none sm:p-8 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-5 lg:col-span-7">
            <p className="font-mono text-[11px] font-semibold tracking-wider text-[#15803D] uppercase dark:text-[#10B981]">
              {t("editorial.eyebrow")}
            </p>
            <h2 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl lg:leading-[1.15]">
              <span className="text-slate-950 dark:text-[#F1F5F9]">
                {t("editorial.headlineStrong")}{" "}
              </span>
              <span className="text-slate-400 dark:text-[#64748B]">
                {t("editorial.headlineMuted")}
              </span>
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-[#94A3B8]">
              {t("editorial.body")}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-800 dark:border-[#10B981]/35 dark:bg-[#10B981]/10 dark:text-[#10B981]">
                {t("editorial.metricClubs")}
              </span>
              <span className="rounded-full border border-slate-200 bg-slate-100/80 px-3 py-1 font-mono text-[11px] font-medium text-slate-700 dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#F1F5F9]">
                {t("editorial.metricFormations")}
              </span>
              <span className="rounded-full border border-slate-200 bg-slate-100/80 px-3 py-1 font-mono text-[11px] font-medium text-slate-700 dark:border-[#1E293B] dark:bg-[#090D16] dark:text-[#94A3B8]">
                {t("editorial.metricLocales")}
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-slate-200 shadow-sm dark:border-[#1E293B]">
              <Image
                src="/images/editorial-scouting.jpg"
                alt={t("editorial.imageAlt")}
                fill
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/20 via-transparent to-transparent dark:from-[#090D16]/45" />
            </div>
          </div>
        </div>
      </section>

      {/* Architectural 2x2 Hairline Capability Matrix (No icon boxes) */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 space-y-1.5">
          <p className="font-mono text-[11px] font-semibold tracking-wider text-[#10B981] uppercase">
            {t("showcase.eyebrow")}
          </p>
          <h2 className="font-heading text-2xl font-bold tracking-tight text-[#F1F5F9]">
            {t("showcase.title")}
          </h2>
        </div>

        <div className="grid grid-cols-1 border-t border-s border-[#1E293B] md:grid-cols-2">
          {/* Cell 01: Telemetry & Sample Confidence */}
          <div className="flex flex-col justify-between gap-6 border-e border-b border-[#1E293B] bg-[#090D16] p-6">
            <div className="space-y-2">
              <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
                {t("showcase.cells.telemetry.index")}
              </span>
              <h3 className="font-heading text-base font-semibold text-[#F1F5F9]">
                {t("showcase.cells.telemetry.title")}
              </h3>
              <p className="text-xs leading-relaxed text-[#94A3B8]">
                {t("showcase.cells.telemetry.description")}
              </p>
            </div>

            <div className="space-y-2 rounded-[6px] border border-[#1E293B] bg-[#0F1623] p-3.5">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-[#94A3B8]">
                  {t("showcase.cells.telemetry.artifactLabel")}
                </span>
                <span className="font-mono font-semibold text-[#10B981]">
                  {t("showcase.cells.telemetry.artifactBadge")}
                </span>
              </div>
              <p className="font-mono text-xs font-semibold text-[#F1F5F9] tabular-nums">
                {t("showcase.cells.telemetry.artifactValue")}
              </p>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#090D16]">
                <div className="h-full w-[98%] bg-[#10B981]" />
              </div>
            </div>
          </div>

          {/* Cell 02: Structured 4-Pillar Scouting Reports */}
          <div className="flex flex-col justify-between gap-6 border-e border-b border-[#1E293B] bg-[#090D16] p-6">
            <div className="space-y-2">
              <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
                {t("showcase.cells.reports.index")}
              </span>
              <h3 className="font-heading text-base font-semibold text-[#F1F5F9]">
                {t("showcase.cells.reports.title")}
              </h3>
              <p className="text-xs leading-relaxed text-[#94A3B8]">
                {t("showcase.cells.reports.description")}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-[#1E293B] bg-[#0F1623] p-3.5">
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#F1F5F9] tabular-nums">
                <span>{t("showcase.cells.reports.tech")}</span>
                <span className="text-[#334155]">·</span>
                <span>{t("showcase.cells.reports.tact")}</span>
                <span className="text-[#334155]">·</span>
                <span>{t("showcase.cells.reports.phys")}</span>
                <span className="text-[#334155]">·</span>
                <span>{t("showcase.cells.reports.ment")}</span>
              </div>
              <span className="rounded-[4px] border border-[#10B981]/35 bg-[#10B981]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#10B981]">
                {t("showcase.cells.reports.verdict")}
              </span>
            </div>
          </div>

          {/* Cell 03: Isolated Club Pipeline & Shortlists */}
          <div className="flex flex-col justify-between gap-6 border-e border-b border-[#1E293B] bg-[#090D16] p-6">
            <div className="space-y-2">
              <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
                {t("showcase.cells.pipeline.index")}
              </span>
              <h3 className="font-heading text-base font-semibold text-[#F1F5F9]">
                {t("showcase.cells.pipeline.title")}
              </h3>
              <p className="text-xs leading-relaxed text-[#94A3B8]">
                {t("showcase.cells.pipeline.description")}
              </p>
            </div>

            <div className="space-y-2.5 rounded-[6px] border border-[#1E293B] bg-[#0F1623] p-3.5">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                {(["stage1", "stage2", "stage3", "stage4"] as const).map(
                  (stageKey, idx) => (
                    <React.Fragment key={stageKey}>
                      <span
                        className={cn(
                          "rounded-[4px] border px-2 py-0.5 font-medium",
                          idx === 3
                            ? "border-[#10B981]/40 bg-[#10B981]/10 text-[#10B981]"
                            : "border-[#1E293B] bg-[#090D16] text-[#F1F5F9]"
                        )}
                      >
                        {t(`showcase.cells.pipeline.${stageKey}`)}
                      </span>
                      {idx < 3 && (
                        <ArrowRight className="size-3 text-[#475569] rtl:rotate-180" />
                      )}
                    </React.Fragment>
                  )
                )}
              </div>
              <div className="flex items-center gap-1.5 font-mono text-[10px] text-[#94A3B8]">
                <Lock className="size-3 text-[#10B981]" />
                <span>{t("showcase.cells.pipeline.scopeTag")}</span>
              </div>
            </div>
          </div>

          {/* Cell 04: Grounded AI Tool Citations */}
          <div className="flex flex-col justify-between gap-6 border-e border-b border-[#1E293B] bg-[#090D16] p-6">
            <div className="space-y-2">
              <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
                {t("showcase.cells.assistant.index")}
              </span>
              <h3 className="font-heading text-base font-semibold text-[#F1F5F9]">
                {t("showcase.cells.assistant.title")}
              </h3>
              <p className="text-xs leading-relaxed text-[#94A3B8]">
                {t("showcase.cells.assistant.description")}
              </p>
            </div>

            <div className="space-y-1.5 rounded-[6px] border border-[#1E293B] bg-[#0F1623] p-3.5 font-mono text-[11px]">
              <div className="flex items-center justify-between gap-2 text-[#94A3B8]">
                <span className="flex items-center gap-1.5">
                  <Terminal className="size-3 text-[#10B981]" />
                  {t("showcase.cells.assistant.toolLabel")}
                </span>
                <span className="text-[10px] text-[#10B981]">
                  {t("showcase.cells.assistant.zeroHallucination")}
                </span>
              </div>
              <p className="text-[#F1F5F9] tabular-nums">
                {t("showcase.cells.assistant.citationText")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Annual Subscription Plan Tier Strip */}
      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-[6px] border border-[#1E293B] bg-[#0F1623]">
          <div className="grid grid-cols-1 items-center gap-6 p-6 sm:p-8 lg:grid-cols-12">
            <div className="space-y-2.5 lg:col-span-6">
              <p className="font-mono text-[10px] font-semibold tracking-wider text-[#10B981] uppercase">
                {t("pricingBanner.eyebrow")}
              </p>
              <h2 className="font-heading text-xl font-bold tracking-tight text-[#F1F5F9] sm:text-2xl">
                {t("pricingBanner.titleDynamic", { price: formatMoney(99) })}
              </h2>
              <p className="text-xs leading-relaxed text-[#94A3B8] sm:text-sm">
                {t("pricingBanner.description")}
              </p>
            </div>

            <div className="grid grid-cols-2 border-t border-s border-[#1E293B] sm:grid-cols-4 lg:col-span-6">
              {(
                [
                  {
                    labelKey: "scoutLabel",
                    priceEur: 99,
                    featured: false,
                  },
                  {
                    labelKey: "agentLabel",
                    priceEur: 249,
                    featured: false,
                  },
                  {
                    labelKey: "starterLabel",
                    priceEur: 499,
                    featured: true,
                  },
                  {
                    labelKey: "proLabel",
                    priceEur: 999,
                    featured: false,
                  },
                ] as const
              ).map((tier) => (
                <div
                  key={tier.labelKey}
                  className={cn(
                    "flex flex-col justify-between gap-1 border-e border-b border-[#1E293B] bg-[#090D16] p-3.5",
                    tier.featured && "bg-[#151E2E]"
                  )}
                >
                  <span className="text-[11px] font-medium text-[#94A3B8]">
                    {t(`pricingBanner.tiers.${tier.labelKey}`)}
                  </span>
                  <span
                    className={cn(
                      "font-heading text-base font-bold tabular-nums",
                      tier.featured ? "text-[#10B981]" : "text-[#F1F5F9]"
                    )}
                  >
                    {formatMoney(tier.priceEur)}
                    <span className="text-[11px] font-normal text-[#94A3B8]">
                      {t("pricingBanner.perYearShort")}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col items-start justify-between gap-4 border-t border-[#1E293B] bg-[#090D16] px-6 py-4 sm:flex-row sm:items-center sm:px-8">
            <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
              <ShieldCheck className="size-4 shrink-0 text-[#10B981]" />
              <span>
                {currency === "DZD"
                  ? `${t("pricingBanner.footnote")} · ${tCommon("currency.rateNotice")}`
                  : t("pricingBanner.footnote")}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/pricing"
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#10B981] px-4 text-xs font-semibold text-[#06281E] transition-colors duration-200 hover:bg-[#059669] focus-visible:ring-2 focus-visible:ring-[#0EA5E9] focus-visible:outline-none motion-reduce:transition-none"
              >
                <span>{t("pricingBanner.ctaPrimary")}</span>
                <ArrowUpRight className="size-3.5 rtl:-scale-x-100" />
              </Link>

              <Link
                href="/login?mode=register"
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#1E293B] bg-[#0F1623] px-3.5 text-xs font-medium text-[#F1F5F9] transition-colors duration-200 hover:border-[#334155] hover:bg-[#151E2E] focus-visible:ring-2 focus-visible:ring-[#0EA5E9] focus-visible:outline-none motion-reduce:transition-none"
              >
                <Check className="size-3.5 text-[#10B981]" />
                <span>{t("pricingBanner.ctaSecondary")}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Architectural Footer */}
      <footer className="border-t border-[#1E293B] bg-[#090D16]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-6 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <ScoutIqLogo
              variant="full"
              className="p-1.5"
              imageClassName="w-24"
            />
            <span className="text-xs text-[#94A3B8]">
              {t("footer.tagline")}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <Link
              href="/pricing"
              className="cursor-pointer text-[#94A3B8] transition-colors hover:text-[#F1F5F9] focus-visible:ring-2 focus-visible:ring-[#0EA5E9] focus-visible:outline-none"
            >
              {t("footer.pricing")}
            </Link>
            <Link
              href="/login"
              className="cursor-pointer text-[#94A3B8] transition-colors hover:text-[#F1F5F9] focus-visible:ring-2 focus-visible:ring-[#0EA5E9] focus-visible:outline-none"
            >
              {t("footer.signIn")}
            </Link>
            <Link
              href="/login?mode=register"
              className="cursor-pointer font-medium text-[#10B981] hover:underline focus-visible:ring-2 focus-visible:ring-[#0EA5E9] focus-visible:outline-none"
            >
              {t("footer.createWorkspace")}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
