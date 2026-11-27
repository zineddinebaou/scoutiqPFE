"use client";

import * as React from "react";
import {
  createColumnHelper,
  rowSelectionFeature,
  tableFeatures,
  useTable,
  type RowSelectionState,
  type Updater,
} from "@tanstack/react-table";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCurrency } from "@/contexts/CurrencyContext";
import { Link } from "@/i18n/navigation";
import {
  formatContractDate,
  getContractStatus,
} from "@/lib/contract-status";
import { cn } from "@/lib/utils";
import type { PlayerListItem } from "@/types/players";

const features = tableFeatures({
  rowSelectionFeature,
});

const columnHelper = createColumnHelper<typeof features, PlayerListItem>();

const MAX_COMPARE_SELECTION = 4;

interface PlayersDataTableProps {
  data: PlayerListItem[];
  rowSelection: RowSelectionState;
  onRowSelectionChange: (updater: Updater<RowSelectionState>) => void;
}

function getRatingPillClass(rating: number | null): string {
  if (rating === null) {
    return "border-slate-200 bg-slate-100 text-slate-600 dark:border-border dark:bg-secondary dark:text-muted-foreground";
  }
  if (rating >= 85) {
    return "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-signal-emerald/35 dark:bg-signal-emerald/15 dark:text-signal-emerald";
  }
  if (rating >= 75) {
    return "border-sky-200 bg-sky-50 text-sky-700 dark:border-signal-cyan/35 dark:bg-signal-cyan/15 dark:text-signal-cyan";
  }
  return "border-amber-200 bg-amber-50 text-amber-800 dark:border-signal-amber/35 dark:bg-signal-amber/15 dark:text-signal-amber";
}

function formatPer90(value: number | undefined): string {
  if (value === undefined || value === null) return "—";
  return value.toFixed(2);
}

export function PlayersDataTable({
  data,
  rowSelection,
  onRowSelectionChange,
}: PlayersDataTableProps) {
  const locale = useLocale();
  const t = useTranslations("Players");
  const { formatMoney } = useCurrency();
  const selectedCount = Object.keys(rowSelection).length;

  const translateNationality = React.useCallback(
    (nationality: string): string => {
      const known = [
        "Algeria",
        "Tunisia",
        "Morocco",
        "Mali",
        "Ivory Coast",
        "Senegal",
      ];
      return known.includes(nationality)
        ? t(`nationalities.${nationality}`)
        : nationality;
    },
    [t]
  );

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
        columnHelper.display({
          id: "select",
          header: () => (
            <span className="font-mono text-[10px] text-muted-foreground">
              {t("columns.select")}
            </span>
          ),
          cell: ({ row }) => {
            const checked = row.getIsSelected();
            const canSelect = row.getCanSelect();
            return (
              <div className="flex items-center justify-center">
                <Checkbox
                  checked={checked}
                  disabled={!checked && !canSelect}
                  onCheckedChange={(next) => row.toggleSelected(Boolean(next))}
                  aria-label={t("columns.selectPlayerAria", {
                    name: row.original.fullName,
                  })}
                />
              </div>
            );
          },
        }),
        columnHelper.accessor("fullName", {
          id: "player",
          header: () => <span>{t("columns.player")}</span>,
          cell: ({ row }) => {
            const player = row.original;
            const isClubPrivate =
              player.scope === "CLUB_PRIVATE" || Boolean(player.workspaceId);
            return (
              <div className="flex min-w-[200px] flex-col py-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Link
                    href={`/players/${player.id}`}
                    className="font-heading text-[13px] font-semibold text-foreground transition-colors hover:text-primary hover:underline"
                  >
                    {player.fullName}
                  </Link>
                  <Badge
                    variant="outline"
                    className={cn(
                      "rounded px-1.5 py-0 font-mono text-[9px] font-medium",
                      isClubPrivate
                        ? "border-signal-emerald/35 bg-signal-emerald/10 text-signal-emerald"
                        : "border-signal-cyan/30 bg-signal-cyan/10 text-signal-cyan"
                    )}
                  >
                    {isClubPrivate
                      ? t("scopeBadges.CLUB_PRIVATE")
                      : t("scopeBadges.GLOBAL_CATALOG")}
                  </Badge>
                  {player.dataTransparency.isSynthetic && (
                    <Badge
                      variant="outline"
                      className="rounded border-signal-amber/30 bg-signal-amber/10 px-1 py-0 font-mono text-[9px] font-medium text-signal-amber"
                    >
                      {t("syntheticTag")}
                    </Badge>
                  )}
                </div>
                <span className="text-[11px] text-muted-foreground">
                  {translateNationality(player.nationality)}
                </span>
              </div>
            );
          },
        }),
        columnHelper.display({
          id: "clubAndCompetition",
          header: () => <span>{t("columns.clubAndCompetition")}</span>,
          cell: ({ row }) => {
            const club = row.original.currentClub;
            return (
              <div className="flex min-w-[160px] flex-col">
                <span className="text-xs font-medium text-foreground">
                  {club?.name ?? "—"}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {club?.competition?.shortName ??
                    club?.competition?.name ??
                    "—"}
                </span>
              </div>
            );
          },
        }),
        columnHelper.accessor("primaryPosition", {
          id: "position",
          header: () => <span>{t("columns.position")}</span>,
          cell: ({ row }) => (
            <Badge
              variant="outline"
              className="rounded border-signal-cyan/30 bg-signal-cyan/10 px-1.5 py-0 font-mono text-[10px] font-semibold text-signal-cyan"
            >
              {row.original.primaryPosition}
            </Badge>
          ),
        }),
        columnHelper.accessor("age", {
          id: "age",
          header: () => <span>{t("columns.age")}</span>,
          cell: ({ row }) => (
            <span className="tabular-metric font-mono text-xs text-foreground">
              {row.original.age ?? "—"}
            </span>
          ),
        }),
        columnHelper.display({
          id: "minutes",
          header: () => <span>{t("columns.minutes")}</span>,
          cell: ({ row }) => {
            const stat = row.original.latestStat;
            const mins = stat?.minutesPlayed ?? null;
            const lowSample = mins !== null && !stat?.sampleSizeSufficient;
            return (
              <div className="flex items-center justify-end gap-1.5">
                {lowSample && (
                  <span
                    title={t("lowSampleTag")}
                    className="size-1.5 shrink-0 rounded-full bg-signal-amber"
                  />
                )}
                <span className="tabular-metric font-mono text-xs text-foreground">
                  {mins !== null ? mins.toLocaleString() : "—"}
                </span>
              </div>
            );
          },
        }),
        columnHelper.display({
          id: "goalsPer90",
          header: () => <span>{t("columns.goalsPer90")}</span>,
          cell: ({ row }) => (
            <span className="tabular-metric font-mono text-xs text-foreground">
              {formatPer90(row.original.latestStat?.per90Metrics?.goalsPer90)}
            </span>
          ),
        }),
        columnHelper.display({
          id: "assistsPer90",
          header: () => <span>{t("columns.assistsPer90")}</span>,
          cell: ({ row }) => (
            <span className="tabular-metric font-mono text-xs text-foreground">
              {formatPer90(row.original.latestStat?.per90Metrics?.assistsPer90)}
            </span>
          ),
        }),
        columnHelper.display({
          id: "progPassesPer90",
          header: () => <span>{t("columns.progPassesPer90")}</span>,
          cell: ({ row }) => (
            <span className="tabular-metric font-mono text-xs text-foreground">
              {formatPer90(
                row.original.latestStat?.per90Metrics?.progressivePassesPer90
              )}
            </span>
          ),
        }),
        columnHelper.accessor("marketValueEur", {
          id: "marketValue",
          header: () => <span>{t("columns.marketValue")}</span>,
          cell: ({ row }) => {
            const val = row.original.marketValueEur;
            return (
              <span className="tabular-metric font-mono text-xs text-foreground">
                {val !== null ? formatMoney(val, { compact: true }) : "—"}
              </span>
            );
          },
        }),
        columnHelper.accessor("contractExpiresAt", {
          id: "contract",
          header: () => <span>{t("columns.contract")}</span>,
          cell: ({ row }) => {
            const expiresAt = row.original.contractExpiresAt;
            const status = getContractStatus(expiresAt);
            const formatted = formatContractDate(expiresAt, locale);

            if (status === "FREE_AGENT") {
              return (
                <Badge
                  variant="outline"
                  className="rounded border-signal-emerald/40 bg-signal-emerald/12 px-1.5 py-0 font-mono text-[10px] font-semibold text-signal-emerald"
                >
                  {t("contractBadges.FREE_AGENT")}
                </Badge>
              );
            }

            return (
              <div className="flex flex-col items-end gap-0.5">
                {status === "EXPIRING_6M" && (
                  <Badge
                    variant="outline"
                    className="rounded border-signal-amber/40 bg-signal-amber/12 px-1.5 py-0 font-mono text-[9px] font-semibold text-signal-amber"
                  >
                    {t("contractBadges.EXPIRING_6M")}
                  </Badge>
                )}
                <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                  {formatted ?? "—"}
                </span>
              </div>
            );
          },
        }),
        columnHelper.display({
          id: "rating",
          header: () => <span>{t("columns.rating")}</span>,
          cell: ({ row }) => {
            const rating = row.original.latestStat?.scoutIqRating ?? null;
            return (
              <div className="flex justify-end">
                <Badge
                  variant="outline"
                  className={cn(
                    "tabular-metric rounded px-2 py-0.5 font-heading text-xs font-bold",
                    getRatingPillClass(rating)
                  )}
                >
                  {rating !== null ? rating.toFixed(1) : "—"}
                </Badge>
              </div>
            );
          },
        }),
      ]),
    [t, translateNationality, formatMoney, locale]
  );

  const table = useTable(
    {
      features,
      data,
      columns,
      getRowId: (row) => row.id,
      state: { rowSelection },
      onRowSelectionChange,
      enableRowSelection: (row) =>
        Boolean(rowSelection[row.id]) || selectedCount < MAX_COMPARE_SELECTION,
    },
    (state) => ({ rowSelection: state.rowSelection })
  );

  const numericColumns = new Set([
    "age",
    "minutes",
    "goalsPer90",
    "assistsPer90",
    "progPassesPer90",
    "marketValue",
    "contract",
    "rating",
  ]);

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow
              key={headerGroup.id}
              className="border-b border-slate-200 bg-slate-50 hover:bg-slate-50 dark:border-border dark:bg-secondary dark:hover:bg-secondary"
            >
              {headerGroup.headers.map((header) => {
                const isNumeric = numericColumns.has(header.id);
                const isSelect = header.id === "select";
                return (
                  <TableHead
                    key={header.id}
                    className={cn(
                      "h-8 px-3 font-mono text-[11px] font-semibold tracking-wider text-slate-600 uppercase dark:font-medium dark:text-muted-foreground",
                      isSelect
                        ? "w-12 ps-4 text-center"
                        : isNumeric
                          ? "text-end"
                          : "text-start",
                      header.id === "rating" && "pe-4"
                    )}
                  >
                    {header.isPlaceholder ? null : (
                      <table.FlexRender header={header} />
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>

        <TableBody>
          {table.getRowModel().rows.map((row, index) => {
            const isSelected = row.getIsSelected();
            return (
              <TableRow
                key={row.id}
                data-state={isSelected ? "selected" : undefined}
                className={cn(
                  "h-11 border-b border-slate-200/80 text-[13px] transition-colors hover:bg-slate-50 dark:border-border/60 dark:hover:bg-accent/70",
                  index % 2 === 1 &&
                    !isSelected &&
                    "bg-slate-50/45 dark:bg-surface-table-alt/70",
                  isSelected &&
                    "bg-emerald-50/70 hover:bg-emerald-50 dark:bg-primary/10 dark:hover:bg-primary/15"
                )}
              >
                {row.getAllCells().map((cell) => {
                  const isNumeric = numericColumns.has(cell.column.id);
                  const isSelect = cell.column.id === "select";
                  return (
                    <TableCell
                      key={cell.id}
                      className={cn(
                        "px-3 py-2",
                        isSelect
                          ? "w-12 ps-4 text-center"
                          : isNumeric
                            ? "text-end"
                            : "text-start",
                        cell.column.id === "rating" && "pe-4"
                      )}
                    >
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  );
                })}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
