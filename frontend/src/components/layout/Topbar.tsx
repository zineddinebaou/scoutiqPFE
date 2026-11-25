"use client";

import {
  Bell,
  CalendarRange,
  ChevronRight,
  Globe,
  Menu,
  Plus,
  Search,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useI18n } from "@/lib/i18n/context";
import type { Locale } from "@/lib/i18n/types";

interface TopbarProps {
  onOpenMobileMenu: () => void;
}

const LOCALE_LABELS: Record<Locale, { code: string; name: string }> = {
  en: { code: "EN", name: "English" },
  fr: { code: "FR", name: "Français" },
  ar: { code: "AR", name: "العربية (RTL)" },
};

export function Topbar({ onOpenMobileMenu }: TopbarProps) {
  const { locale, setLocale, t } = useI18n();

  return (
    <header className="sticky top-0 z-40 flex h-16 w-full shrink-0 items-center justify-between gap-4 border-b border-border bg-background/90 px-4 backdrop-blur-md lg:px-6">
      {/* Start Cluster: Mobile Menu + Breadcrumbs + Command Search */}
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onOpenMobileMenu}
          aria-label={t.common.openMenu}
          className="text-muted-foreground hover:bg-accent hover:text-foreground lg:hidden"
        >
          <Menu className="size-5" />
        </Button>

        {/* Breadcrumb Trail (Stitch Shell) */}
        <nav
          aria-label="Breadcrumb"
          className="hidden items-center gap-1 font-mono text-[11px] font-semibold tracking-wide text-muted-foreground uppercase xl:flex"
        >
          <span>{t.navigation.breadcrumbs.root}</span>
          <ChevronRight className="size-3.5 rtl:rotate-180" />
          <span>{t.navigation.breadcrumbs.module}</span>
          <ChevronRight className="size-3.5 rtl:rotate-180" />
          <span className="text-foreground">
            {t.navigation.breadcrumbs.current}
          </span>
        </nav>

        {/* Global Search Input */}
        <div className="relative flex w-full max-w-xs items-center sm:max-w-sm">
          <Search className="pointer-events-none absolute start-2.5 size-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder={t.common.searchPlaceholder}
            aria-label={t.common.searchPlaceholder}
            className="h-8 w-full rounded-md border border-border bg-secondary ps-8 pe-11 text-xs text-foreground placeholder:text-[#64748B] focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring"
          />
          <kbd className="pointer-events-none absolute end-2 rounded bg-card px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
            {t.common.shortcutSearch}
          </kbd>
        </div>
      </div>

      {/* End Cluster: Season Badge + New Report CTA + Notifications + Language + Profile */}
      <div className="flex shrink-0 items-center gap-2">
        <Badge
          variant="outline"
          className="hidden h-8 items-center gap-1.5 rounded-md border-border bg-secondary px-2.5 font-sans text-xs font-medium text-foreground md:inline-flex"
        >
          <CalendarRange className="size-3.5 text-signal-cyan" />
          <span>{t.topbar.activeSeason}</span>
        </Badge>

        <Button
          type="button"
          size="sm"
          className="hidden h-8 gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-[#059669] sm:inline-flex"
        >
          <Plus className="size-3.5" />
          <span>{t.common.newReport}</span>
        </Button>

        {/* Notifications Trigger */}
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t.common.notifications}
                className="relative text-muted-foreground hover:bg-accent hover:text-foreground"
              />
            }
          >
            <Bell className="size-4" />
            <span className="sr-only">{t.common.notifications}</span>
          </TooltipTrigger>
          <TooltipContent side="bottom">{t.common.notifications}</TooltipContent>
        </Tooltip>

        {/* Multilingual Switcher (EN / FR / AR RTL) */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={t.common.language}
                className="h-8 gap-1.5 rounded-md px-2 text-muted-foreground hover:bg-accent hover:text-foreground"
              />
            }
          >
            <Globe className="size-4" />
            <span className="font-mono text-[11px] font-semibold">
              {LOCALE_LABELS[locale].code}
            </span>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-44 border border-border-elevated bg-popover text-popover-foreground"
          >
            <DropdownMenuLabel className="font-mono text-[10px] tracking-wider text-muted-foreground uppercase">
              {t.common.language}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuRadioGroup
              value={locale}
              onValueChange={(value) => setLocale(value as Locale)}
            >
              {(Object.keys(LOCALE_LABELS) as Locale[]).map((code) => (
                <DropdownMenuRadioItem
                  key={code}
                  value={code}
                  className="text-xs font-medium"
                >
                  <span className="font-mono text-[11px] text-primary">
                    {LOCALE_LABELS[code].code}
                  </span>
                  <span>{LOCALE_LABELS[code].name}</span>
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* User Profile Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                aria-label={t.topbar.profileMenu.account}
                className="rounded-full outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
            }
          >
            <Avatar className="size-8 border border-border">
              <AvatarFallback className="bg-primary/15 font-heading text-xs font-semibold text-primary">
                SD
              </AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-52 border border-border-elevated bg-popover text-popover-foreground"
          >
            <DropdownMenuLabel className="flex flex-col gap-0.5 py-1.5">
              <span className="text-xs font-semibold text-foreground">
                {t.common.roleLabel}
              </span>
              <span className="font-mono text-[10px] text-signal-amber">
                {t.common.demoBadge}
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-xs">
              {t.topbar.profileMenu.account}
            </DropdownMenuItem>
            <DropdownMenuItem className="text-xs">
              {t.topbar.profileMenu.workspaceSettings}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" className="text-xs">
              {t.topbar.profileMenu.signOut}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
