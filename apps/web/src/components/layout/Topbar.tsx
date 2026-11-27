"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Bell,
  CalendarRange,
  CheckCheck,
  ChevronRight,
  Globe,
  LogOut,
  Menu,
  Plus,
  Search,
  Shield,
} from "lucide-react";
import { ScoutIqLogo } from "@/components/brand/ScoutIqLogo";
import { CurrencySwitcher } from "@/components/currency/CurrencySwitcher";
import { ThemeSwitcher } from "@/components/theme/ThemeSwitcher";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import {
  formatRelativeActivityTime,
  getActivityBadgeStyle,
  resolveActivityActionKey,
} from "@/lib/activity-format";
import {
  markAllWorkspaceActivityRead,
  refreshWorkspaceActivity,
  resetWorkspaceActivityStore,
  useWorkspaceActivityStore,
} from "@/lib/activity-store";
import { cn } from "@/lib/utils";

interface TopbarProps {
  onOpenMobileMenu: () => void;
}

function getInitials(fullName?: string | null): string {
  if (!fullName) return "SQ";
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function Topbar({ onOpenMobileMenu }: TopbarProps) {
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const pathname = usePathname();
  const tCommon = useTranslations("Common");
  const tNav = useTranslations("Navigation");
  const tActivity = useTranslations("Activity");
  const { user, activeWorkspace, activeWorkspaceId, isHydrated, isAuthenticated, logout } =
    useAuth();

  const activityStore = useWorkspaceActivityStore();
  const activityData = activityStore.data;
  const [markingRead, setMarkingRead] = React.useState(false);
  const [bellOpen, setBellOpen] = React.useState(false);

  const loadActivity = React.useCallback(async () => {
    if (!isHydrated) {
      return;
    }
    if (!isAuthenticated || !activeWorkspaceId) {
      resetWorkspaceActivityStore();
      return;
    }
    await refreshWorkspaceActivity(activeWorkspaceId);
  }, [isHydrated, isAuthenticated, activeWorkspaceId]);

  React.useEffect(() => {
    void loadActivity();
  }, [loadActivity]);

  const handleMarkAllRead = async () => {
    if (markingRead || !activityData || activityData.unreadCount === 0) {
      return;
    }
    setMarkingRead(true);
    try {
      await markAllWorkspaceActivityRead();
    } finally {
      setMarkingRead(false);
    }
  };

  const unreadCount = activityData?.unreadCount ?? 0;

  const handleLocaleChange = (nextLocale: string) => {
    if (nextLocale !== locale) {
      router.replace(pathname, { locale: nextLocale as AppLocale });
    }
  };

  return (
    <header className="sticky top-0 z-40 flex h-14 w-full shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 dark:border-[#1E293B] dark:bg-[#090D16] lg:px-6">
      {/* Start Cluster: Mobile Menu + Breadcrumbs + Command Search */}
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onOpenMobileMenu}
          aria-label={tCommon("openMenu")}
          className="text-muted-foreground hover:bg-accent hover:text-foreground lg:hidden"
        >
          <Menu className="size-5" />
        </Button>

        <Link href="/" className="shrink-0 lg:hidden">
          <ScoutIqLogo variant="compact" showWordmark={false} />
        </Link>

        <nav
          aria-label={tCommon("breadcrumbAria")}
          className="hidden items-center gap-1 font-mono text-[11px] font-semibold tracking-wide text-muted-foreground uppercase xl:flex"
        >
          <span>{tNav("breadcrumbs.root")}</span>
          <ChevronRight className="size-3.5 rtl:rotate-180" />
          <span>{tNav("breadcrumbs.module")}</span>
          <ChevronRight className="size-3.5 rtl:rotate-180" />
          <span className="text-foreground">{tNav("breadcrumbs.current")}</span>
        </nav>

        <div className="relative flex w-full max-w-xs items-center sm:max-w-sm">
          <Search className="pointer-events-none absolute start-2.5 size-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder={tCommon("searchPlaceholder")}
            aria-label={tCommon("searchPlaceholder")}
            className="h-8 w-full rounded-[6px] border border-slate-200 bg-slate-100/80 ps-8 pe-11 text-xs text-slate-900 placeholder:text-slate-500 focus-visible:border-emerald-600 focus-visible:ring-1 focus-visible:ring-emerald-600/30 dark:border-[#1E293B] dark:bg-[#0F1623] dark:text-foreground dark:placeholder:text-muted-foreground/70 dark:focus-visible:border-ring dark:focus-visible:ring-ring"
          />
          <kbd className="pointer-events-none absolute end-2 rounded-[4px] border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 dark:border-[#1E293B] dark:bg-[#151E2E] dark:text-muted-foreground">
            {tCommon("shortcutSearch")}
          </kbd>
        </div>
      </div>

      {/* End Cluster: Active Workspace + Window + New Report + Notifications + Language + Profile */}
      <div className="flex shrink-0 items-center gap-2">
        {activeWorkspace && (
          <Badge
            variant="outline"
            className="hidden h-8 items-center gap-1.5 rounded-[6px] border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-900 dark:border-[#1E293B] dark:bg-[#0F1623] dark:text-foreground xl:inline-flex"
          >
            <Shield className="size-3.5 text-primary" />
            <span className="max-w-44 truncate">{activeWorkspace.name}</span>
          </Badge>
        )}

        <Badge
          variant="outline"
          className="hidden h-8 items-center gap-1.5 rounded-[6px] border-slate-200 bg-slate-50 px-2.5 font-sans text-xs font-medium text-slate-900 dark:border-[#1E293B] dark:bg-[#0F1623] dark:text-foreground md:inline-flex"
        >
          <CalendarRange className="size-3.5 text-signal-cyan" />
          <span>{tCommon("activeWindow")}</span>
        </Badge>

        <Button
          type="button"
          size="sm"
          className="hidden h-8 gap-1.5 rounded-[6px] bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 sm:inline-flex"
        >
          <Plus className="size-3.5" />
          <span>{tCommon("newReport")}</span>
        </Button>

        {/* Notifications Popover */}
        <DropdownMenu
          open={bellOpen}
          onOpenChange={(open) => {
            setBellOpen(open);
            if (open) {
              void loadActivity();
            }
          }}
        >
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={tActivity("bellAria")}
                className="relative text-muted-foreground hover:bg-accent hover:text-foreground"
              />
            }
          >
            <Bell className="size-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -end-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-amber-600 px-1 font-mono text-[9px] leading-4 font-bold text-white tabular-nums dark:bg-signal-amber dark:text-slate-950">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
            <span className="sr-only">{tActivity("bellAria")}</span>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="end"
            className="w-80 border border-border-elevated bg-popover p-0 text-popover-foreground sm:w-96"
          >
            <div className="flex items-center justify-between gap-2 border-b border-border px-3.5 py-2.5">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-foreground">
                  {tActivity("title")}
                </p>
                <p className="font-mono text-[10px] text-muted-foreground tabular-nums">
                  {unreadCount > 0
                    ? tActivity("unreadCount", { count: unreadCount })
                    : tActivity("allCaughtUp")}
                </p>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  disabled={markingRead}
                  onClick={() => void handleMarkAllRead()}
                  className="inline-flex items-center gap-1 rounded border border-border bg-secondary px-2 py-1 text-[11px] font-medium text-primary transition-colors hover:border-border-elevated hover:bg-accent disabled:opacity-50"
                >
                  <CheckCheck className="size-3" />
                  <span>
                    {markingRead
                      ? tActivity("markingRead")
                      : tActivity("markAllRead")}
                  </span>
                </button>
              )}
            </div>

            <div className="max-h-80 divide-y divide-border overflow-y-auto">
              {!activityData || activityData.items.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-muted-foreground">
                  {tActivity("empty")}
                </div>
              ) : (
                activityData.items.slice(0, 10).map((item) => {
                  const style = getActivityBadgeStyle(item.actionType);
                  const Icon = style.icon;
                  const actionKey = resolveActivityActionKey(item.actionType);
                  const href = item.entityLink || "/";

                  return (
                    <Link
                      key={item.id}
                      href={href}
                      onClick={() => setBellOpen(false)}
                      className={cn(
                        "flex items-start gap-2.5 px-3.5 py-2.5 transition-colors hover:bg-accent/60",
                        !item.isRead && "bg-secondary/45"
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded border",
                          style.colorClass
                        )}
                      >
                        <Icon className="size-3.5" />
                      </span>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-mono text-[10px] font-semibold text-primary uppercase">
                            {tActivity(`actions.${actionKey}`)}
                          </span>
                          {!item.isRead && (
                            <span className="size-1.5 shrink-0 rounded-full bg-signal-amber" />
                          )}
                        </div>
                        <p className="truncate text-xs font-medium text-foreground">
                          {item.entityTitle}
                        </p>
                        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                          <span className="truncate">
                            {tActivity("byActor", {
                              name:
                                item.actor?.fullName ??
                                tActivity("systemActor"),
                            })}
                          </span>
                          <span className="shrink-0 font-mono text-[10px] tabular-nums">
                            {formatRelativeActivityTime(item.createdAt, locale)}
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })
              )}
            </div>

            <div className="border-t border-border bg-secondary/40 px-3.5 py-2">
              <Link
                href="/notifications"
                onClick={() => setBellOpen(false)}
                className="flex w-full items-center justify-center rounded py-1 text-xs font-semibold text-primary transition-colors hover:bg-accent/50 hover:underline"
              >
                {tActivity("viewAllNotifications")}
              </Link>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Theme Switcher (Dark / Light) */}
        <ThemeSwitcher />

        {/* Global Currency Switcher (EUR € | DZD DA) */}
        <CurrencySwitcher compact />

        {/* Multilingual Switcher (English | Français | العربية) */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={tCommon("language")}
                className="h-8 gap-1.5 rounded-[6px] border border-slate-200 bg-slate-50 px-2.5 text-slate-900 hover:border-slate-300 hover:bg-slate-100 dark:border-[#1E293B] dark:bg-[#0F1623] dark:text-foreground dark:hover:border-[#334155] dark:hover:bg-[#151E2E]"
              />
            }
          >
            <Globe className="size-3.5 text-primary" />
            <span className="text-xs font-medium">
              {tCommon(`languages.${locale}`)}
            </span>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-44 border border-border-elevated bg-popover text-popover-foreground"
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
                {tCommon("language")}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup
                value={locale}
                onValueChange={handleLocaleChange}
              >
                {routing.locales.map((code) => (
                  <DropdownMenuRadioItem
                    key={code}
                    value={code}
                    className="text-xs font-medium"
                  >
                    <span className="font-mono text-[11px] text-primary">
                      {tCommon(`languageCodes.${code}`)}
                    </span>
                    <span>{tCommon(`languages.${code}`)}</span>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* User Profile + Logout */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                aria-label={tCommon("accountProfile")}
                className="flex items-center gap-2 rounded-full pe-1 outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
            }
          >
            <Avatar className="size-8 border border-border">
              <AvatarFallback className="bg-primary/15 font-heading text-xs font-semibold text-primary">
                {getInitials(user?.fullName)}
              </AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-60 border border-border-elevated bg-popover text-popover-foreground"
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="flex flex-col gap-0.5 py-1.5">
                <span className="truncate text-xs font-semibold text-foreground">
                  {user?.fullName ?? tCommon("roleLabel")}
                </span>
                <span className="truncate text-[11px] font-normal text-muted-foreground">
                  {user?.email}
                </span>
                {activeWorkspace && (
                  <span className="mt-1 truncate font-mono text-[10px] text-primary uppercase">
                    {activeWorkspace.name} •{" "}
                    {tCommon(`roles.${activeWorkspace.role}`)}
                  </span>
                )}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-xs">
                {tCommon("accountProfile")}
              </DropdownMenuItem>
              <DropdownMenuItem className="text-xs">
                {tCommon("workspaceSettings")}
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={logout}
              className="gap-2 text-xs"
            >
              <LogOut className="size-3.5" />
              <span>{tCommon("signOut")}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
