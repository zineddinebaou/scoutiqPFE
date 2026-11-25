"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Shield,
  Upload,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/context/AuthContext";
import { apiClient, ApiError } from "@/lib/api-client";
import { parseCsvOrJsonRecords } from "@/lib/csv-import";
import { cn } from "@/lib/utils";
import type {
  CsvTemplateApiResponse,
  ImportPlayerRecordInput,
  ImportPlayersPayload,
  ImportPlayersSummaryResponse,
} from "@/types/imports";

const IMPORT_ALLOWED_ROLES = new Set([
  "CLUB_ADMIN",
  "SPORTING_DIRECTOR",
  "ANALYST",
]);

const MAX_PREVIEW_ROWS = 25;

export function SettingsView() {
  const tSettings = useTranslations("Settings");
  const tImports = useTranslations("Imports");
  const { user, activeWorkspace } = useAuth();

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const [dataSource, setDataSource] = React.useState("");
  const [sourceUrl, setSourceUrl] = React.useState("");
  const [isSynthetic, setIsSynthetic] = React.useState(false);

  const [fileName, setFileName] = React.useState<string | null>(null);
  const [parsedRecords, setParsedRecords] = React.useState<
    ImportPlayerRecordInput[]
  >([]);
  const [dragOver, setDragOver] = React.useState(false);

  const [templateBusy, setTemplateBusy] = React.useState(false);
  const [importBusy, setImportBusy] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [importResult, setImportResult] =
    React.useState<ImportPlayersSummaryResponse | null>(null);

  const role = activeWorkspace?.role ?? "VIEWER";
  const canImport = IMPORT_ALLOWED_ROLES.has(role);

  const handleDownloadTemplate = async () => {
    if (templateBusy) return;
    setTemplateBusy(true);
    setErrorMessage(null);

    try {
      const tpl = await apiClient.get<CsvTemplateApiResponse>(
        "/imports/template"
      );
      const blob = new Blob([tpl.csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = tpl.filename || "scoutiq-players-template.csv";
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) return;
      setErrorMessage(
        err instanceof Error ? err.message : tImports("templateError")
      );
    } finally {
      setTemplateBusy(false);
    }
  };

  const loadSelectedFile = async (file: File) => {
    setErrorMessage(null);
    setImportResult(null);
    try {
      const text = await file.text();
      const records = parseCsvOrJsonRecords(text, file.name);
      if (records.length === 0) {
        setFileName(null);
        setParsedRecords([]);
        setErrorMessage(tImports("parseErrorEmpty"));
        return;
      }
      setFileName(file.name);
      setParsedRecords(records);
    } catch {
      setFileName(null);
      setParsedRecords([]);
      setErrorMessage(tImports("parseErrorFormat"));
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void loadSelectedFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void loadSelectedFile(file);
    }
  };

  const handleRunImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canImport || importBusy || parsedRecords.length === 0) return;

    const trimmedSource = dataSource.trim();
    if (!trimmedSource) {
      setErrorMessage(tImports("missingSourceError"));
      return;
    }

    const payload: ImportPlayersPayload = {
      dataSource: trimmedSource,
      sourceUrl: sourceUrl.trim() || undefined,
      isSynthetic,
      records: parsedRecords,
    };

    setImportBusy(true);
    setErrorMessage(null);
    setImportResult(null);

    try {
      const summary = await apiClient.post<ImportPlayersSummaryResponse>(
        "/imports/players",
        payload
      );
      setImportResult(summary);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) return;
      setErrorMessage(
        err instanceof Error ? err.message : tImports("importError")
      );
    } finally {
      setImportBusy(false);
    }
  };

  const previewRows = parsedRecords.slice(0, MAX_PREVIEW_ROWS);

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {tSettings("title")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {tSettings("subtitle")}
          </p>
        </div>

        {/* Workspace Identity Card */}
        <section className="rounded-xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center gap-2">
            <Building2 className="size-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">
              {tSettings("workspaceCardTitle")}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-border bg-secondary/60 p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                {tSettings("clubNameLabel")}
              </p>
              <p className="mt-1 text-sm font-semibold text-foreground">
                {activeWorkspace?.name ?? "—"}
              </p>
            </div>

            <div className="rounded-lg border border-border bg-secondary/60 p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                {tSettings("roleLabel")}
              </p>
              <div className="mt-1">
                <Badge
                  variant="outline"
                  className="gap-1.5 border-primary/40 bg-primary/10 text-xs font-semibold text-primary"
                >
                  <Shield className="size-3" />
                  {tSettings(`roles.${role}`)}
                </Badge>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-secondary/60 p-3.5">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                {tSettings("accountLabel")}
              </p>
              <p className="mt-1 truncate text-sm font-semibold text-foreground">
                {user?.fullName ?? "—"}
              </p>
              <p className="truncate font-mono text-[11px] text-muted-foreground">
                {user?.email ?? ""}
              </p>
            </div>
          </div>
        </section>

        {/* Data Importer Panel */}
        <section className="space-y-5 rounded-xl border border-border bg-card p-5">
          <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="size-4 text-primary" />
                <h2 className="text-base font-semibold text-foreground">
                  {tImports("title")}
                </h2>
              </div>
              <p className="text-xs text-muted-foreground">
                {tImports("subtitle")}
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={templateBusy}
              onClick={handleDownloadTemplate}
              className="h-9 gap-1.5 self-start border-border bg-secondary px-3 text-xs sm:self-auto"
            >
              <Download className="size-3.5" />
              {templateBusy
                ? tImports("downloadingTemplate")
                : tImports("downloadTemplate")}
            </Button>
          </div>

          {!canImport && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-signal-amber/40 bg-signal-amber/10 px-4 py-3 text-xs text-signal-amber"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <span>
                {tImports("roleRestrictedNotice", {
                  role: tSettings(`roles.${role}`),
                })}
              </span>
            </div>
          )}

          <form onSubmit={handleRunImport} className="space-y-5">
            {/* Metadata Inputs */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="import-data-source" className="text-xs">
                  {tImports("dataSourceLabel")}
                </Label>
                <Input
                  id="import-data-source"
                  required
                  value={dataSource}
                  disabled={!canImport || importBusy}
                  onChange={(e) => setDataSource(e.target.value)}
                  placeholder={tImports("dataSourcePlaceholder")}
                  className="h-9 border-border bg-secondary text-xs text-foreground"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="import-source-url" className="text-xs">
                  {tImports("sourceUrlLabel")}
                </Label>
                <Input
                  id="import-source-url"
                  type="url"
                  value={sourceUrl}
                  disabled={!canImport || importBusy}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder={tImports("sourceUrlPlaceholder")}
                  className="h-9 border-border bg-secondary text-xs text-foreground"
                />
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Checkbox
                id="import-is-synthetic"
                checked={isSynthetic}
                disabled={!canImport || importBusy}
                onCheckedChange={(checked) => setIsSynthetic(Boolean(checked))}
              />
              <Label
                htmlFor="import-is-synthetic"
                className="cursor-pointer text-xs text-foreground"
              >
                {tImports("isSyntheticLabel")}
              </Label>
            </div>

            {/* File Drop / Select Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              className={cn(
                "flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-8 text-center transition-colors",
                dragOver
                  ? "border-primary bg-primary/10"
                  : "border-border bg-secondary/40"
              )}
            >
              <Upload className="mb-3 size-7 text-primary" />
              <p className="text-sm font-medium text-foreground">
                {tImports("fileDropTitle")}
              </p>
              <p className="mt-1 max-w-md text-xs text-muted-foreground">
                {tImports("fileDropHint")}
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.json,text/csv,application/json"
                onChange={handleFileInputChange}
                className="hidden"
              />

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!canImport || importBusy}
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 h-8 border-border bg-card px-3 text-xs"
              >
                {tImports("chooseFile")}
              </Button>

              {fileName && (
                <p className="mt-3 font-mono text-xs text-signal-emerald">
                  {tImports("selectedFileLabel", {
                    name: fileName,
                    count: parsedRecords.length,
                  })}
                </p>
              )}
            </div>

            {/* Error Banner */}
            {errorMessage && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-signal-crimson/40 bg-signal-crimson/10 px-4 py-3 text-xs text-signal-crimson"
              >
                <AlertCircle className="size-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Preview Table */}
            {parsedRecords.length > 0 && (
              <div className="overflow-hidden rounded-xl border border-border bg-background/40">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/50 px-4 py-2.5">
                  <h3 className="text-xs font-semibold text-foreground">
                    {tImports("previewTitle", { count: parsedRecords.length })}
                  </h3>
                  {parsedRecords.length > MAX_PREVIEW_ROWS && (
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {tImports("previewLimited", {
                        shown: MAX_PREVIEW_ROWS,
                        total: parsedRecords.length,
                      })}
                    </span>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-secondary/30">
                      <TableRow className="border-border hover:bg-transparent">
                        <TableHead className="text-start text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {tImports("columns.fullName")}
                        </TableHead>
                        <TableHead className="text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {tImports("columns.primaryPosition")}
                        </TableHead>
                        <TableHead className="text-end text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {tImports("columns.age")}
                        </TableHead>
                        <TableHead className="text-start text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {tImports("columns.clubName")}
                        </TableHead>
                        <TableHead className="text-start text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {tImports("columns.competitionName")}
                        </TableHead>
                        <TableHead className="text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {tImports("columns.seasonLabel")}
                        </TableHead>
                        <TableHead className="text-end text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {tImports("columns.minutesPlayed")}
                        </TableHead>
                        <TableHead className="text-end text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {tImports("columns.goals")}
                        </TableHead>
                        <TableHead className="text-end text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {tImports("columns.assists")}
                        </TableHead>
                        <TableHead className="text-end text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {tImports("columns.xg")}
                        </TableHead>
                        <TableHead className="text-end text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {tImports("columns.xa")}
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {previewRows.map((row, idx) => (
                        <TableRow
                          key={`${row.fullName}-${row.seasonLabel}-${idx}`}
                          className="border-border"
                        >
                          <TableCell className="text-xs font-medium text-foreground">
                            {row.fullName}
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge
                              variant="outline"
                              className="border-border bg-secondary font-mono text-[10px]"
                            >
                              {row.primaryPosition}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-end font-mono text-xs tabular-nums text-muted-foreground">
                            {row.age ?? "—"}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {row.clubName}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {row.competitionName}
                          </TableCell>
                          <TableCell className="text-center font-mono text-xs text-muted-foreground">
                            {row.seasonLabel}
                          </TableCell>
                          <TableCell className="text-end font-mono text-xs tabular-nums text-foreground">
                            {row.minutesPlayed}
                          </TableCell>
                          <TableCell className="text-end font-mono text-xs tabular-nums text-foreground">
                            {row.goals}
                          </TableCell>
                          <TableCell className="text-end font-mono text-xs tabular-nums text-foreground">
                            {row.assists}
                          </TableCell>
                          <TableCell className="text-end font-mono text-xs tabular-nums text-foreground">
                            {row.xg.toFixed(2)}
                          </TableCell>
                          <TableCell className="text-end font-mono text-xs tabular-nums text-foreground">
                            {row.xa.toFixed(2)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={
                  !canImport ||
                  importBusy ||
                  parsedRecords.length === 0 ||
                  dataSource.trim().length === 0
                }
                className="h-9 bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
              >
                {importBusy
                  ? tImports("submittingImport")
                  : tImports("submitImport")}
              </Button>
            </div>
          </form>

          {/* Import Result Summary */}
          {importResult && (
            <div className="space-y-4 rounded-xl border border-signal-emerald/35 bg-signal-emerald/10 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-signal-emerald">
                <CheckCircle2 className="size-4" />
                <span>{tImports("resultTitle")}</span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-border bg-card p-3">
                  <p className="text-[11px] uppercase text-muted-foreground">
                    {tImports("createdPlayers")}
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold tabular-nums text-foreground">
                    {importResult.createdPlayers}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-card p-3">
                  <p className="text-[11px] uppercase text-muted-foreground">
                    {tImports("updatedPlayers")}
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold tabular-nums text-foreground">
                    {importResult.updatedPlayers}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-card p-3">
                  <p className="text-[11px] uppercase text-muted-foreground">
                    {tImports("statsUpserted")}
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold tabular-nums text-foreground">
                    {importResult.statsUpserted}
                  </p>
                </div>
              </div>

              {importResult.warnings.length > 0 && (
                <div className="space-y-1.5 rounded-lg border border-signal-amber/35 bg-card p-3">
                  <p className="text-xs font-semibold text-signal-amber">
                    {tImports("warningsTitle", {
                      count: importResult.warnings.length,
                    })}
                  </p>
                  <ul className="list-disc space-y-1 ps-5 text-xs text-muted-foreground">
                    {importResult.warnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
