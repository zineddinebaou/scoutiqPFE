"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type {
  ContractStatusFilter,
  PlayerFiltersState,
  PlayerScopeFilter,
  PlayerSortBy,
} from "@/types/players";

const SCOPE_OPTIONS: PlayerScopeFilter[] = ["ALL", "GLOBAL", "PRIVATE"];
const CONTRACT_OPTIONS: ContractStatusFilter[] = [
  "ALL",
  "EXPIRING_6M",
  "FREE_AGENT",
];

const POSITIONS = [
  "ALL",
  "CB",
  "LB",
  "RB",
  "CDM",
  "CM",
  "CAM",
  "RW",
  "LW",
  "ST",
] as const;

const MAX_AGE_OPTIONS = ["20", "21", "23", "25", "28"] as const;
const MIN_MINUTES_OPTIONS = ["300", "900", "1500"] as const;
const SORT_OPTIONS: PlayerSortBy[] = [
  "scoutIqRating",
  "minutesPlayed",
  "age",
  "fullName",
];

interface PlayerFiltersBarProps {
  filters: PlayerFiltersState;
  onChange: (patch: Partial<PlayerFiltersState>) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
}

export function PlayerFiltersBar({
  filters,
  onChange,
  onReset,
  hasActiveFilters,
}: PlayerFiltersBarProps) {
  const t = useTranslations("Players");
  const [searchDraft, setSearchDraft] = React.useState(filters.search);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleSearchInput = (nextValue: string) => {
    setSearchDraft(nextValue);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      onChange({ search: nextValue });
    }, 300);
  };

  React.useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleReset = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    setSearchDraft("");
    onReset();
  };

  return (
    <div className="space-y-3 rounded-lg border border-border bg-card p-4">
      {/* Top Row: Search + Parametric Selects + Reset */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={searchDraft}
            onChange={(e) => handleSearchInput(e.target.value)}
            placeholder={t("filters.searchPlaceholder")}
            aria-label={t("filters.searchPlaceholder")}
            className="h-9 w-full rounded-md border border-slate-200 bg-slate-100/80 ps-9 pe-3 text-xs text-slate-900 placeholder:text-slate-500 focus-visible:border-emerald-700 focus-visible:ring-1 focus-visible:ring-emerald-700/25 dark:border-border dark:bg-secondary dark:text-foreground dark:placeholder:text-muted-foreground/70 dark:focus-visible:border-ring dark:focus-visible:ring-ring"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Contract Status */}
          <Select
            value={filters.contractStatus}
            onValueChange={(value) => {
              if (!value) return;
              onChange({ contractStatus: value as ContractStatusFilter });
            }}
          >
            <SelectTrigger
              aria-label={t("filters.contractStatusLabel")}
              className="h-9 min-w-[165px] rounded-md border-slate-200 bg-slate-100/80 text-xs text-slate-900 dark:border-border dark:bg-secondary dark:text-foreground"
            >
              <SelectValue className="text-start">
                {t(`filters.contractOptions.${filters.contractStatus}`)}
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="border border-border-elevated bg-popover text-popover-foreground">
              {CONTRACT_OPTIONS.map((statusOption) => (
                <SelectItem
                  key={statusOption}
                  value={statusOption}
                  className="text-xs"
                >
                  {t(`filters.contractOptions.${statusOption}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Max Age */}
          <Select
            value={filters.maxAge || "all"}
            onValueChange={(value) =>
              onChange({
                maxAge: !value || value === "all" ? "" : String(value),
              })
            }
          >
            <SelectTrigger
              aria-label={t("filters.maxAgeLabel")}
              className="h-9 min-w-[130px] rounded-md border-slate-200 bg-slate-100/80 text-xs text-slate-900 dark:border-border dark:bg-secondary dark:text-foreground"
            >
              <SelectValue className="text-start">
                {filters.maxAge
                  ? t("filters.maxAgeOption", { age: filters.maxAge })
                  : t("filters.maxAgeAll")}
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="border border-border-elevated bg-popover text-popover-foreground">
              <SelectItem value="all" className="text-xs">
                {t("filters.maxAgeAll")}
              </SelectItem>
              {MAX_AGE_OPTIONS.map((age) => (
                <SelectItem key={age} value={age} className="text-xs">
                  {t("filters.maxAgeOption", { age })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Min Minutes */}
          <Select
            value={filters.minMinutes || "all"}
            onValueChange={(value) =>
              onChange({
                minMinutes: !value || value === "all" ? "" : String(value),
              })
            }
          >
            <SelectTrigger
              aria-label={t("filters.minMinutesLabel")}
              className="h-9 min-w-[140px] rounded-md border-slate-200 bg-slate-100/80 text-xs text-slate-900 dark:border-border dark:bg-secondary dark:text-foreground"
            >
              <SelectValue className="text-start">
                {filters.minMinutes
                  ? t("filters.minMinutesOption", {
                      minutes: filters.minMinutes,
                    })
                  : t("filters.minMinutesAll")}
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="border border-border-elevated bg-popover text-popover-foreground">
              <SelectItem value="all" className="text-xs">
                {t("filters.minMinutesAll")}
              </SelectItem>
              {MIN_MINUTES_OPTIONS.map((mins) => (
                <SelectItem key={mins} value={mins} className="text-xs">
                  {t("filters.minMinutesOption", { minutes: mins })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Sort By */}
          <Select
            value={filters.sortBy}
            onValueChange={(value) => {
              if (!value) return;
              const sortBy = value as PlayerSortBy;
              onChange({
                sortBy,
                sortOrder: sortBy === "fullName" || sortBy === "age" ? "asc" : "desc",
              });
            }}
          >
            <SelectTrigger
              aria-label={t("filters.sortByLabel")}
              className="h-9 min-w-[155px] rounded-md border-slate-200 bg-slate-100/80 text-xs text-slate-900 dark:border-border dark:bg-secondary dark:text-foreground"
            >
              <SelectValue className="text-start">
                {t(`filters.sortOptions.${filters.sortBy}`)}
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="border border-border-elevated bg-popover text-popover-foreground">
              {SORT_OPTIONS.map((field) => (
                <SelectItem key={field} value={field} className="text-xs">
                  {t(`filters.sortOptions.${field}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!hasActiveFilters}
            onClick={handleReset}
            className="h-9 gap-1.5 rounded-md border-border bg-secondary px-3 text-xs text-foreground hover:border-border-elevated hover:bg-accent disabled:opacity-45"
          >
            <RotateCcw className="size-3.5 rtl:-scale-x-100" />
            <span>{t("filters.reset")}</span>
          </Button>
        </div>
      </div>

      {/* Bottom Row: Scope Filter + Tactical Position Chips */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <span className="me-1 shrink-0 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
            {t("filters.positionLabel")}:
          </span>
          {POSITIONS.map((pos) => {
            const active = filters.position === pos;
            return (
              <button
                key={pos}
                type="button"
                onClick={() => onChange({ position: pos })}
                className={cn(
                  "shrink-0 rounded border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-secondary text-muted-foreground hover:border-border-elevated hover:text-foreground"
                )}
              >
                {pos === "ALL" ? t("filters.allPositions") : pos}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <span className="me-1 shrink-0 font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
            {t("filters.scopeLabel")}:
          </span>
          {SCOPE_OPTIONS.map((scopeValue) => {
            const active = filters.scope === scopeValue;
            return (
              <button
                key={scopeValue}
                type="button"
                onClick={() => onChange({ scope: scopeValue })}
                className={cn(
                  "shrink-0 rounded border px-2.5 py-1 text-[11px] font-medium transition-colors",
                  active
                    ? "border-signal-emerald/50 bg-signal-emerald/15 text-signal-emerald"
                    : "border-border bg-secondary text-muted-foreground hover:border-border-elevated hover:text-foreground"
                )}
              >
                {t(`filters.scopes.${scopeValue}`)}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
