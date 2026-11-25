"use client";

import Link from "next/link";
import {
  CheckCircle2,
  Database,
  FileText,
  GitBranch,
  GitCompareArrows,
  Layers,
  ListChecks,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { NAV_SECTIONS } from "@/components/layout/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useI18n } from "@/lib/i18n/context";

export default function HomePage() {
  const { t } = useI18n();

  const kpiCards = [
    {
      key: "indexedPlayers",
      icon: Database,
      label: t.dashboard.kpis.indexedPlayers.label,
      hint: t.dashboard.kpis.indexedPlayers.hint,
      accentBar: "bg-signal-emerald",
      accentText: "text-signal-emerald",
    },
    {
      key: "activeShortlists",
      icon: ListChecks,
      label: t.dashboard.kpis.activeShortlists.label,
      hint: t.dashboard.kpis.activeShortlists.hint,
      accentBar: "bg-signal-cyan",
      accentText: "text-signal-cyan",
    },
    {
      key: "scoutingReports",
      icon: FileText,
      label: t.dashboard.kpis.scoutingReports.label,
      hint: t.dashboard.kpis.scoutingReports.hint,
      accentBar: "bg-signal-amber",
      accentText: "text-signal-amber",
    },
    {
      key: "pipelineTargets",
      icon: GitBranch,
      label: t.dashboard.kpis.pipelineTargets.label,
      hint: t.dashboard.kpis.pipelineTargets.hint,
      accentBar: "bg-signal-emerald",
      accentText: "text-signal-emerald",
    },
  ];

  const tokenChecks = [
    {
      label: t.dashboard.panels.designVerification.canvasToken,
      swatch: "bg-background border-border",
      badge: "Level 0",
    },
    {
      label: t.dashboard.panels.designVerification.surfaceToken,
      swatch: "bg-card border-border",
      badge: "Level 1",
    },
    {
      label: t.dashboard.panels.designVerification.primaryToken,
      swatch: "bg-primary border-primary",
      badge: "Accent",
    },
    {
      label: t.dashboard.panels.designVerification.typographyToken,
      swatch: "bg-signal-cyan border-signal-cyan",
      badge: "0123456789",
    },
  ];

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-6">
        {/* Command & Status Header Bar */}
        <section className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-secondary p-4 xl:flex-row xl:items-center">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
                {t.dashboard.title}
              </h1>
              <Badge
                variant="outline"
                className="rounded border-primary/30 bg-primary/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-primary"
              >
                {t.dashboard.statusLabel}
              </Badge>
              <Badge
                variant="outline"
                className="rounded border-signal-amber/30 bg-signal-amber/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-signal-amber"
              >
                {t.common.demoBadge}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {t.dashboard.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              className="h-8 gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-[#059669]"
              render={<Link href="/players" />}
            >
              <Database className="size-3.5" />
              <span>{t.dashboard.actions.discoverPlayers}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 rounded-md border-border bg-card px-3 text-xs text-foreground hover:border-border-elevated hover:bg-accent"
              render={<Link href="/shortlists" />}
            >
              <ListChecks className="size-3.5 text-muted-foreground" />
              <span>{t.dashboard.actions.createShortlist}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 rounded-md border-border bg-card px-3 text-xs text-foreground hover:border-border-elevated hover:bg-accent"
              render={<Link href="/compare" />}
            >
              <GitCompareArrows className="size-3.5 text-muted-foreground" />
              <span>{t.dashboard.actions.comparePlayers}</span>
            </Button>
          </div>
        </section>

        {/* KPI Placeholder Grid (Zero Fabricated Metrics) */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.key}
                className="flex flex-col justify-between rounded-lg border border-border bg-card p-4 transition-colors hover:border-border-elevated"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                      {card.label}
                    </p>
                    <p className="tabular-metric mt-1 text-3xl font-bold tracking-tight text-foreground">
                      —
                    </p>
                  </div>
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-secondary">
                    <Icon className={`size-4 ${card.accentText}`} />
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  <div className="h-[3px] w-full overflow-hidden rounded-full bg-secondary">
                    <div className={`h-full w-1/4 rounded-full opacity-40 ${card.accentBar}`} />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-muted-foreground">{card.hint}</span>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      null
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* Foundation Verification Panels */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Panel 1: Design Token Checklist */}
          <div className="rounded-lg border border-border bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-heading text-lg font-semibold tracking-tight text-foreground">
                  {t.dashboard.panels.designVerification.title}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t.dashboard.panels.designVerification.description}
                </p>
              </div>
              <Layers className="size-4 shrink-0 text-primary" />
            </div>

            <Separator className="my-4" />

            <div className="space-y-2.5">
              {tokenChecks.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-3 rounded-md border border-border bg-secondary px-3 py-2"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`size-3.5 shrink-0 rounded border ${item.swatch}`}
                    />
                    <span className="text-xs font-medium text-foreground">
                      {item.label}
                    </span>
                  </div>
                  <Badge
                    variant="outline"
                    className="tabular-metric rounded border-border bg-card px-2 py-0 font-mono text-[11px] text-muted-foreground"
                  >
                    {item.badge}
                  </Badge>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 text-primary">
                <CheckCircle2 className="size-3.5" />
                {t.common.verifiedTokens}
              </span>
              <span className="inline-flex items-center gap-1.5 text-signal-cyan">
                <CheckCircle2 className="size-3.5" />
                {t.common.rtlSupported}
              </span>
            </div>
          </div>

          {/* Panel 2: Wired Route Architecture */}
          <div className="rounded-lg border border-border bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-heading text-lg font-semibold tracking-tight text-foreground">
                  {t.dashboard.panels.routeMap.title}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t.dashboard.panels.routeMap.description}
                </p>
              </div>
              <Badge
                variant="outline"
                className="rounded border-signal-cyan/30 bg-signal-cyan/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-signal-cyan"
              >
                {t.common.noDataConnected}
              </Badge>
            </div>

            <Separator className="my-4" />

            <div className="space-y-2">
              {NAV_SECTIONS.flatMap((section) => section.items).map((item) => {
                const Icon = item.icon;
                const isHome = item.href === "/";
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-3 rounded-md border border-border bg-secondary px-3 py-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="size-4 text-muted-foreground" />
                      <span className="text-xs font-medium text-foreground">
                        {t.navigation.items[item.key]}
                      </span>
                      <code className="rounded bg-card px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                        {item.href}
                      </code>
                    </div>
                    <Badge
                      variant="outline"
                      className={
                        isHome
                          ? "rounded border-primary/30 bg-primary/10 px-2 py-0 font-mono text-[10px] text-primary"
                          : "rounded border-border bg-card px-2 py-0 font-mono text-[10px] text-muted-foreground"
                      }
                    >
                      {isHome
                        ? t.dashboard.panels.routeMap.readyLabel
                        : t.dashboard.panels.routeMap.plannedLabel}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
