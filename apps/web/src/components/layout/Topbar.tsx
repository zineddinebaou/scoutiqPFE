"use client";

import { useLocale, useTranslations } from "next-intl";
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
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";

interface TopbarProps {
  onOpenMobileMenu: () => void;
}

export function Topbar({ onOpenMobileMenu }: TopbarProps) {
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const pathname = usePathname();
  const tCommon = useTranslations("Common");
  const tNav = useTranslations("Navigation");

  const handleLocaleChange = (nextLocale: string) => {
    if (nextLocale !== locale) {
      router.replace(pathname, { locale: nextLocale as AppLocale });
    }
  };

  return (
    <header className="sticky top-0 z-40 flex h-16 w-full shrink-0 items-center justify-between gap-4 border-b border-border bg-background/90 px-4 backdrop-blur-md lg:px-6">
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
            className="h-8 w-full rounded-md border border-border bg-secondary ps-8 pe-11 text-xs text-foreground placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring"
          />
          <kbd className="pointer-events-none absolute end-2 rounded bg-card px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
            {tCommon("shortcutSearch")}
          </kbd>
        </div>
      </div>

      {/* End Cluster: Active Window + New Report + Notifications + Language Switcher + Profile */}
      <div className="flex shrink-0 items-center gap-2">
        <Badge
          variant="outline"
          className="hidden h-8 items-center gap-1.5 rounded-md border-border bg-secondary px-2.5 font-sans text-xs font-medium text-foreground md:inline-flex"
        >
          <CalendarRange className="size-3.5 text-signal-cyan" />
          <span>{tCommon("activeWindow")}</span>
        </Badge>

        <Button
          type="button"
          size="sm"
          className="hidden h-8 gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 sm:inline-flex"
        >
          <Plus className="size-3.5" />
          <span>{tCommon("newReport")}</span>
        </Button>

        {/* Notifications */}
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={tCommon("notifications")}
                className="relative text-muted-foreground hover:bg-accent hover:text-foreground"
              />
            }
          >
            <Bell className="size-4" />
            <span className="absolute top-1.5 end-1.5 size-1.5 rounded-full bg-signal-amber" />
            <span className="sr-only">{tCommon("notifications")}</span>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            {tCommon("notifications")}
          </TooltipContent>
        </Tooltip>

        {/* Multilingual Switcher (English | Français | العربية) */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={tCommon("language")}
                className="h-8 gap-1.5 rounded-md border border-border bg-secondary px-2.5 text-foreground hover:border-border-elevated hover:bg-accent"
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
          </DropdownMenuContent>
        </DropdownMenu>

        {/* User Profile */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                aria-label={tCommon("accountProfile")}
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
                {tCommon("roleLabel")}
              </span>
              <span className="font-mono text-[10px] text-signal-amber">
                {tCommon("demoWorkspaceBadge")}
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-xs">
              {tCommon("accountProfile")}
            </DropdownMenuItem>
            <DropdownMenuItem className="text-xs">
              {tCommon("workspaceSettings")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" className="text-xs">
              {tCommon("signOut")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
