"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Radar } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "@/i18n/navigation";
import { isRtlLocale } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const locale = useLocale();
  const dir = isRtlLocale(locale) ? "rtl" : "ltr";
  const router = useRouter();
  const tCommon = useTranslations("Common");
  const { isHydrated, isAuthenticated, isLoggingOut } = useAuth();

  React.useEffect(() => {
    if (isHydrated && !isAuthenticated && !isLoggingOut) {
      router.replace("/login");
    }
  }, [isHydrated, isAuthenticated, isLoggingOut, router]);

  if (!isHydrated || !isAuthenticated) {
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

  return (
    <div dir={dir} className="min-h-screen bg-background text-foreground">
      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-xs lg:hidden"
        />
      )}

      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div
        className={cn(
          "flex min-h-screen flex-col transition-[padding] duration-200",
          collapsed ? "lg:ps-16" : "lg:ps-60"
        )}
      >
        <Topbar onOpenMobileMenu={() => setMobileOpen(true)} />
        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
