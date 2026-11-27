"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Globe,
  Loader2,
  Upload,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  downloadGlobalPlayersCsvTemplate,
  importGlobalPlayersCsv,
} from "@/lib/api/admin";
import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type { AdminGlobalCsvImportResult } from "@/types/admin";

interface AdminCsvImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImported: (result: AdminGlobalCsvImportResult) => void;
}

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AdminCsvImportModal({
  open,
  onOpenChange,
  onImported,
}: AdminCsvImportModalProps) {
  const t = useTranslations("Admin");
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [dragOver, setDragOver] = React.useState(false);
  const [downloadingTemplate, setDownloadingTemplate] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] =
    React.useState<AdminGlobalCsvImportResult | null>(null);

  const validateAndSelectFile = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setResult(null);

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setSelectedFile(null);
      setError(t("csvImportModal.invalidExtensionError"));
      return;
    }

    if (file.size === 0) {
      setSelectedFile(null);
      setError(t("csvImportModal.emptyFileError"));
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setSelectedFile(null);
      setError(t("csvImportModal.fileTooLargeError"));
      return;
    }

    setSelectedFile(file);
  };

  const handleDownloadTemplate = async () => {
    if (downloadingTemplate) return;
    setDownloadingTemplate(true);
    setError(null);
    try {
      await downloadGlobalPlayersCsvTemplate();
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) return;
      setError(
        err instanceof Error
          ? err.message
          : t("csvImportModal.templateError")
      );
    } finally {
      setDownloadingTemplate(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    validateAndSelectFile(e.target.files?.[0]);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    validateAndSelectFile(e.dataTransfer.files?.[0]);
  };

  const handleClearFile = () => {
    setSelectedFile(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || uploading) return;
    setUploading(true);
    setError(null);

    try {
      const summary = await importGlobalPlayersCsv(selectedFile);
      setResult(summary);
      if (summary.created > 0 || summary.updated > 0) {
        onImported(summary);
      }
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) return;
      setError(
        err instanceof Error ? err.message : t("csvImportModal.uploadError")
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[90vh] overflow-y-auto border border-slate-200 bg-white text-slate-900 shadow-xl dark:border-border-elevated dark:bg-[#111921] dark:text-card-foreground sm:max-w-xl"
      >
        <DialogHeader className="flex flex-row items-start justify-between gap-4 border-b border-[#1E293B] pb-3">
          <div className="space-y-1 text-start">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="size-4 text-[#10B981]" />
              <DialogTitle className="text-base font-semibold text-foreground">
                {t("csvImportModal.title")}
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-muted-foreground">
              {t("csvImportModal.description")}
            </DialogDescription>
          </div>
          <DialogClose
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t("csvImportModal.close")}
                className="text-muted-foreground hover:text-foreground"
              />
            }
          >
            <X className="size-4" />
          </DialogClose>
        </DialogHeader>

        <div className="space-y-4 py-1">
          {/* Global SaaS Scope Notice */}
          <div className="flex items-start gap-2.5 rounded-md border border-sky-200 bg-sky-50/80 p-3 text-xs text-slate-800 dark:border-[#0EA5E9]/30 dark:bg-[#0EA5E9]/10 dark:text-[#E2E8F0]">
            <Globe className="mt-0.5 size-4 shrink-0 text-sky-700 dark:text-[#0EA5E9]" />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-foreground">
                  {t("csvImportModal.globalNoticeTitle")}
                </span>
                <Badge
                  variant="outline"
                  className="rounded-[4px] border-sky-200 bg-white font-mono text-[10px] text-sky-700 dark:border-[#0EA5E9]/40 dark:bg-[#0B1116] dark:text-[#0EA5E9]"
                >
                  workspaceId = null
                </Badge>
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                {t("csvImportModal.globalNoticeBody")}
              </p>
            </div>
          </div>

          {/* Template Download Strip */}
          <div className="flex flex-col gap-2 rounded-md border border-[#1E293B] bg-[#0B1116] p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-foreground">
                {t("csvImportModal.templateTitle")}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {t("csvImportModal.templateHint")}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={downloadingTemplate || uploading}
              onClick={handleDownloadTemplate}
              className="h-8 shrink-0 gap-1.5 rounded-md border-[#1E293B] bg-[#111921] px-3 text-xs font-medium text-foreground hover:border-[#334155]"
            >
              {downloadingTemplate ? (
                <Loader2 className="size-3.5 animate-spin text-[#10B981]" />
              ) : (
                <Download className="size-3.5 text-[#10B981]" />
              )}
              {downloadingTemplate
                ? t("csvImportModal.downloadingTemplate")
                : t("csvImportModal.downloadTemplateButton")}
            </Button>
          </div>

          {/* Drag & Drop / File Picker */}
          <div
            role="button"
            tabIndex={0}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => {
              if (!uploading) {
                fileInputRef.current?.click();
              }
            }}
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === " ") && !uploading) {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed px-4 py-6 text-center transition-colors",
              dragOver
                ? "border-[#10B981] bg-[#10B981]/10"
                : "border-[#334155] bg-[#0B1116] hover:border-[#10B981]/60",
              uploading && "pointer-events-none opacity-65"
            )}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <Upload className="mb-2 size-6 text-[#10B981]" />
            <p className="text-xs font-semibold text-foreground">
              {t("csvImportModal.dropzoneTitle")}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {t("csvImportModal.dropzoneHint")}
            </p>
          </div>

          {/* Selected File Preview */}
          {selectedFile && (
            <div className="flex items-center justify-between gap-3 rounded-md border border-[#1E293B] bg-[#0F1623] px-3 py-2 text-xs">
              <div className="flex min-w-0 items-center gap-2">
                <FileSpreadsheet className="size-4 shrink-0 text-[#10B981]" />
                <div className="min-w-0">
                  <p className="truncate font-mono text-xs font-medium text-foreground">
                    {selectedFile.name}
                  </p>
                  <p className="font-mono text-[10px] text-muted-foreground">
                    {formatFileSize(selectedFile.size)}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={uploading}
                onClick={handleClearFile}
                aria-label={t("csvImportModal.clearFile")}
                className="size-7 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </Button>
            </div>
          )}

          {/* Upload Progress */}
          {uploading && (
            <div
              role="status"
              className="space-y-2 rounded-md border border-[#10B981]/30 bg-[#10B981]/10 p-3 text-xs text-[#10B981]"
            >
              <div className="flex items-center gap-2 font-medium">
                <Loader2 className="size-3.5 animate-spin" />
                <span>{t("csvImportModal.uploadingProgress")}</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0B1116]">
                <div className="h-full w-2/3 animate-pulse rounded-full bg-[#10B981]" />
              </div>
            </div>
          )}

          {/* Error Feedback */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 py-2.5 text-xs text-[#EF4444]"
            >
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Post-Import Results Summary */}
          {result && (
            <div className="space-y-3 rounded-md border border-[#1E293B] bg-[#0B1116] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <CheckCircle2 className="size-4 text-[#10B981]" />
                  <span>{t("csvImportModal.summaryTitle")}</span>
                </div>
                <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                  {t("csvImportModal.totalRowsLabel", {
                    count: result.totalRows,
                  })}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="rounded border border-[#10B981]/30 bg-[#10B981]/10 px-2.5 py-2">
                  <p className="text-[10px] font-medium text-[#10B981] uppercase">
                    {t("csvImportModal.createdLabel")}
                  </p>
                  <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#10B981]">
                    {result.created}
                  </p>
                </div>

                <div className="rounded border border-[#0EA5E9]/30 bg-[#0EA5E9]/10 px-2.5 py-2">
                  <p className="text-[10px] font-medium text-[#0EA5E9] uppercase">
                    {t("csvImportModal.updatedLabel")}
                  </p>
                  <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#0EA5E9]">
                    {result.updated}
                  </p>
                </div>

                <div
                  className={cn(
                    "rounded border px-2.5 py-2",
                    result.errors.length > 0
                      ? "border-[#F59E0B]/35 bg-[#F59E0B]/10"
                      : "border-[#1E293B] bg-[#111921]"
                  )}
                >
                  <p
                    className={cn(
                      "text-[10px] font-medium uppercase",
                      result.errors.length > 0
                        ? "text-[#F59E0B]"
                        : "text-muted-foreground"
                    )}
                  >
                    {t("csvImportModal.errorsLabel")}
                  </p>
                  <p
                    className={cn(
                      "mt-0.5 font-mono text-lg font-bold tabular-nums",
                      result.errors.length > 0
                        ? "text-[#F59E0B]"
                        : "text-foreground"
                    )}
                  >
                    {result.errors.length}
                  </p>
                </div>
              </div>

              {result.errors.length > 0 && (
                <div className="space-y-1.5 border-t border-[#1E293B] pt-2.5">
                  <p className="text-[11px] font-semibold text-[#F59E0B]">
                    {t("csvImportModal.rowErrorsTitle")}
                  </p>
                  <ul className="max-h-36 space-y-1 overflow-y-auto pe-1 font-mono text-[11px]">
                    {result.errors.map((rowErr, idx) => (
                      <li
                        key={`${rowErr.row}-${idx}`}
                        className="rounded border border-[#F59E0B]/25 bg-[#F59E0B]/5 px-2.5 py-1.5 text-muted-foreground"
                      >
                        <span className="font-semibold text-[#F59E0B]">
                          {t("csvImportModal.rowLabel", { row: rowErr.row })}
                        </span>
                        {rowErr.fullName ? (
                          <span className="text-foreground">
                            {" "}
                            · {rowErr.fullName}
                          </span>
                        ) : null}
                        : {rowErr.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 border-t border-[#1E293B] bg-transparent px-0 pt-3 pb-0">
          <DialogClose
            render={
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploading}
                className="h-8 rounded-md border-[#1E293B] bg-[#0B1116] text-xs"
              />
            }
          >
            {t("csvImportModal.close")}
          </DialogClose>
          <Button
            type="button"
            size="sm"
            disabled={!selectedFile || uploading}
            onClick={handleUpload}
            className="h-8 gap-1.5 rounded-md bg-[#10B981] text-xs font-semibold text-[#06281E] hover:bg-[#059669]"
          >
            {uploading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Upload className="size-3.5" />
            )}
            {uploading
              ? t("csvImportModal.uploadingButton")
              : t("csvImportModal.importButton")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
