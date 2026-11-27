"use client";

import { useLocale, useTranslations } from "next-intl";
import {
  Check,
  ChevronsUpDown,
  PanelLeftClose,
  PanelLeftOpen,
  Shield,
  ShieldCheck,
  X,
} from "lucide-react";
import { ScoutIqLogo } from "@/components/brand/ScoutIqLogo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAuth } from "@/context/AuthContext";
import { Link, usePathname } from "@/i18n/navigation";
import { isRtlLocale } from "@/i18n/routing";
import { useWorkspaceActivityStore } from "@/lib/activity-store";
import { cn } from "@/lib/utils";
import { NAV_SECTIONS } from "./navigation";

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();
  const locale = useLocale();
  const isRtl = isRtlLocale(locale);
  const tCommon = useTranslations("Common");
  const tNav = useTranslations("Navigation");
  const { user, activeWorkspace, workspaces, setActiveWorkspaceId } = useAuth();
  const isSuperAdmin = user?.isSuperAdmin === true;
  const isStandaloneSuperAdmin = isSuperAdmin && workspaces.length === 0;
  const activityStore = useWorkspaceActivityStore();
  const unreadCount = activityStore.data?.unreadCount ?? 0;

  const isRouteActive = (href: string) => {
    if (href === "/") {
      return pathname === "/";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <aside
      aria-label={tCommon("primaryNavigationAria")}
      className={cn(
        "fixed inset-y-0 start-0 z-50 flex flex-col justify-between border-e border-[#1E293B] bg-[#090D16] transition-[width] duration-200",
        collapsed ? "lg:w-16" : "lg:w-60",
        mobileOpen ? "flex w-64" : "hidden lg:flex"
      )}
    >
      <div className="flex min-h-0 flex-1 flex-col">
        {/* Brand Header */}
        <div
          className={cn(
            "flex h-14 shrink-0 items-center border-b border-[#1E293B] px-3",
            collapsed ? "lg:justify-center lg:px-2" : "justify-between"
          )}
        >
          <Link
            href="/"
            onClick={onCloseMobile}
            className={cn(
              "flex items-center overflow-hidden",
              collapsed && "lg:justify-center"
            )}
          >
            <ScoutIqLogo
              variant="compact"
              showWordmark={!collapsed || mobileOpen}
              showTagline={!collapsed || mobileOpen}
            />
          </Link>

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onToggleCollapse}
            aria-label={
              collapsed ? tCommon("expandSidebar") : tCommon("collapseSidebar")
            }
            className={cn(
              "hidden text-muted-foreground hover:bg-accent hover:text-foreground lg:inline-flex",
              collapsed && "lg:hidden"
            )}
          >
            <PanelLeftClose className="size-4 rtl:rotate-180" />
          </Button>

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onCloseMobile}
            aria-label={tCommon("closeMenu")}
            className="text-muted-foreground hover:bg-accent hover:text-foreground lg:hidden"
          >
            <X className="size-4" />
          </Button>
        </div>

        {/* Expand Trigger when Collapsed */}
        {collapsed && (
          <div className="hidden justify-center border-b border-[#1E293B] py-2 lg:flex">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={onToggleCollapse}
                    aria-label={tCommon("expandSidebar")}
                    className="text-muted-foreground hover:bg-accent hover:text-foreground"
                  />
                }
              >
                <PanelLeftOpen className="size-4 rtl:rotate-180" />
              </TooltipTrigger>
              <TooltipContent side={isRtl ? "left" : "right"}>
                {tCommon("expandSidebar")}
              </TooltipContent>
            </Tooltip>
          </div>
        )}

        {/* Active Club Workspace Switcher (hidden for standalone Super Admin) */}
        {!isStandaloneSuperAdmin && (
          <div className={cn("px-3 py-2.5", collapsed && "lg:px-2")}>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button
                    type="button"
                    aria-label={tCommon("switchWorkspace")}
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-2.5 rounded-[6px] border border-[#1E293B] bg-[#0F1623] p-2 text-start transition-colors hover:border-[#334155] hover:bg-[#151E2E]",
                      collapsed ? "lg:justify-center lg:p-1.5" : "justify-between"
                    )}
                  />
                }
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-signal-cyan/15 text-signal-cyan">
                    <Shield className="size-4" />
                  </div>
                  {(!collapsed || mobileOpen) && (
                    <div className={cn("min-w-0 flex-1", collapsed && "lg:hidden")}>
                      <p className="truncate text-xs leading-tight font-semibold text-foreground">
                        {activeWorkspace?.name ?? tCommon("workspaceName")}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-[10px] text-primary uppercase">
                        {activeWorkspace
                          ? tCommon(`roles.${activeWorkspace.role}`)
                          : tCommon("roleLabel")}
                      </p>
                    </div>
                  )}
                </div>
                {(!collapsed || mobileOpen) && (
                  <ChevronsUpDown
                    className={cn(
                      "size-3.5 shrink-0 text-muted-foreground",
                      collapsed && "lg:hidden"
                    )}
                  />
                )}
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                side={isRtl ? "left" : "right"}
                className="w-60 border border-border-elevated bg-popover text-popover-foreground"
              >
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
                    {tCommon("switchWorkspace")}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {workspaces.map((ws) => (
                    <DropdownMenuItem
                      key={ws.id}
                      onClick={() => setActiveWorkspaceId(ws.id)}
                      className="flex items-center justify-between gap-2"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        {ws.id === activeWorkspace?.id ? (
                          <Check className="size-3.5 shrink-0 text-primary" />
                        ) : (
                          <span className="size-3.5 shrink-0" />
                        )}
                        <span className="truncate text-xs font-medium">
                          {ws.name}
                        </span>
                      </div>
                      <Badge
                        variant="outline"
                        className="rounded border-border bg-secondary px-1.5 py-0 font-mono text-[9px] text-muted-foreground"
                      >
                        {tCommon(`roles.${ws.role}`)}
                      </Badge>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}

        {/* Section 24 Grouped Navigation (hidden for standalone Super Admin with no club workspace) */}
        {!isStandaloneSuperAdmin && (
          <nav className="flex-1 space-y-4 overflow-y-auto px-2.5 py-1">
          {NAV_SECTIONS.map((section) => {
            const visibleItems = section.items.filter((item) => {
              if (!item.allowedRoles || item.allowedRoles.length === 0) {
                return true;
              }
              if (!activeWorkspace?.role) {
                return false;
              }
              return item.allowedRoles.includes(activeWorkspace.role);
            });

            if (visibleItems.length === 0) {
              return null;
            }

            return (
              <div key={section.key} className="space-y-1">
                {(!collapsed || mobileOpen) && (
                  <p
                    className={cn(
                      "px-2.5 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase",
                      collapsed && "lg:hidden"
                    )}
                  >
                    {tNav(`sections.${section.key}`)}
                  </p>
                )}

                <div className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const active = isRouteActive(item.href);
                    const label = tNav(`items.${item.key}`);
                    let badgeText: string | null = null;
                    if (item.badgeKey === "notificationsCount") {
                      badgeText =
                        unreadCount > 0
                          ? unreadCount > 99
                            ? "99+"
                            : String(unreadCount)
                          : null;
                    } else if (item.badgeKey) {
                      badgeText = tNav(`badges.${item.badgeKey}`);
                    }

                    const linkEl = (
                      <Link
                        key={item.key}
                        href={item.href}
                        onClick={onCloseMobile}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "group flex items-center gap-2.5 rounded-s-none rounded-e-[6px] border-s-2 px-2.5 py-1.5 text-[13px] transition-colors",
                          collapsed && "lg:justify-center lg:rounded-[6px] lg:border-s-0 lg:px-0 lg:py-2",
                          active
                            ? "border-primary bg-[#151E2E] font-medium text-foreground"
                            : "border-transparent text-muted-foreground hover:bg-[#0F1623] hover:text-foreground"
                        )}
                      >
                        <Icon
                          className={cn(
                            "size-4 shrink-0",
                            active
                              ? "text-primary"
                              : item.accentIcon && "text-primary"
                          )}
                        />
                        {(!collapsed || mobileOpen) && (
                          <span
                            className={cn(
                              "flex-1 truncate text-start",
                              collapsed && "lg:hidden"
                            )}
                          >
                            {label}
                          </span>
                        )}
                        {(!collapsed || mobileOpen) && badgeText && (
                          <span
                            className={cn(
                              "tabular-metric rounded-[4px] border border-[#1E293B] bg-[#0F1623] px-1.5 py-0.5 font-mono text-[10px] font-medium text-primary",
                              collapsed && "lg:hidden"
                            )}
                          >
                            {badgeText}
                          </span>
                        )}
                      </Link>
                    );

                    if (collapsed && !mobileOpen) {
                      return (
                        <Tooltip key={item.key}>
                          <TooltipTrigger render={linkEl} />
                          <TooltipContent side={isRtl ? "left" : "right"}>
                            {label}
                          </TooltipContent>
                        </Tooltip>
                      );
                    }

                    return linkEl;
                  })}
                </div>
              </div>
            );
          })}
          </nav>
        )}
      </div>

      {/* Bottom Connection Footer */}
      <div className="shrink-0 space-y-2 border-t border-[#1E293B] p-3">
        {isSuperAdmin &&
          (!collapsed || mobileOpen ? (
            <Link
              href="/admin"
              onClick={onCloseMobile}
              aria-current={isRouteActive("/admin") ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 rounded-[6px] border px-2.5 py-1.5 text-xs font-medium transition-colors",
                isRouteActive("/admin")
                  ? "border-primary/40 bg-primary/15 text-primary"
                  : "border-[#1E293B] bg-[#0F1623] text-muted-foreground hover:border-[#334155] hover:text-foreground"
              )}
            >
              <ShieldCheck className="size-3.5 shrink-0 text-[#10B981]" />
              <span className="truncate">{tNav("items.platformAdmin")}</span>
            </Link>
          ) : (
            <div className="hidden justify-center lg:flex">
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Link
                      href="/admin"
                      aria-label={tNav("items.platformAdmin")}
                      className={cn(
                        "flex size-8 items-center justify-center rounded-md border transition-colors",
                        isRouteActive("/admin")
                          ? "border-primary/40 bg-primary/15 text-primary"
                          : "border-[#1E293B] bg-[#0F1623] text-muted-foreground hover:border-[#334155] hover:text-foreground"
                      )}
                    />
                  }
                >
                  <ShieldCheck className="size-4 text-[#10B981]" />
                </TooltipTrigger>
                <TooltipContent side={isRtl ? "left" : "right"}>
                  {tNav("items.platformAdmin")}
                </TooltipContent>
              </Tooltip>
            </div>
          ))}

        {!collapsed || mobileOpen ? (
          <div
            className={cn(
              "flex items-center justify-between rounded-[6px] border border-[#1E293B] bg-[#0F1623] px-2.5 py-1.5",
              collapsed && "lg:hidden"
            )}
          >
            <div className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-primary" />
              <span className="font-mono text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                {tCommon("seedVersionBadge")}
              </span>
            </div>
            <span className="font-mono text-[10px] text-primary">
              {tCommon(`languageCodes.${locale}`)}
            </span>
          </div>
        ) : (
          <div className="hidden justify-center lg:flex">
            <Tooltip>
              <TooltipTrigger
                render={
                  <div className="flex size-8 items-center justify-center rounded-md border border-border bg-background" />
                }
              >
                <span className="size-2 rounded-full bg-primary" />
              </TooltipTrigger>
              <TooltipContent side={isRtl ? "left" : "right"}>
                {tCommon("seedVersionBadge")}
              </TooltipContent>
            </Tooltip>
          </div>
        )}
      </div>
    </aside>
  );
}
