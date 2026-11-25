"use client";

import { useLocale, useTranslations } from "next-intl";
import { Radar } from "lucide-react";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { PreLoginLanding } from "@/components/landing/PreLoginLanding";
import { useAuth } from "@/context/AuthContext";
import { isRtlLocale } from "@/i18n/routing";

export function RootEntryGate() {
  const { isHydrated, isAuthenticated } = useAuth();
  const locale = useLocale();
  const dir = isRtlLocale(locale) ? "rtl" : "ltr";
  const tCommon = useTranslations("Common");

  if (!isHydrated) {
    return (
      <div
        dir={dir}
        className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background text-foreground"
      >
        <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-card text-primary">
          <Radar className="size-5 animate-pulse" />
        </div>
        <p className="font-mono text-xs text-muted-foreground">
          {tCommon("loadingWorkspace")}
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <PreLoginLanding />;
  }

  return <DashboardView />;
}
