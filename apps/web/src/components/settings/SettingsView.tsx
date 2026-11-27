"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  CreditCard,
  Download,
  FileSpreadsheet,
  KeyRound,
  Lock,
  Save,
  Shield,
  Upload,
  UserCog,
} from "lucide-react";
import { SubscriptionLimitBanner } from "@/components/billing/SubscriptionLimitBanner";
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
import { useCurrency } from "@/contexts/CurrencyContext";
import { Link } from "@/i18n/navigation";
import { apiClient, ApiError } from "@/lib/api-client";
import { extractSubscriptionLimitError } from "@/lib/billing-errors";
import { parseCsvOrJsonRecords } from "@/lib/csv-import";
import { cn } from "@/lib/utils";
import type {
  SubscriptionLimitErrorPayload,
  WorkspaceUsageResponse,
} from "@/types/billing";
import type {
  CsvTemplateApiResponse,
  ImportPlayerRecordInput,
  ImportPlayersPayload,
  ImportPlayersSummaryResponse,
} from "@/types/imports";

const WORKSPACE_EDIT_ROLES = new Set(["CLUB_ADMIN", "SPORTING_DIRECTOR"]);

const IMPORT_ALLOWED_ROLES = new Set([
  "CLUB_ADMIN",
  "SPORTING_DIRECTOR",
  "ANALYST",
]);

const MAX_PREVIEW_ROWS = 25;

export function SettingsView() {
  const locale = useLocale();
  const tCommon = useTranslations("Common");
  const tSettings = useTranslations("Settings");
  const tImports = useTranslations("Imports");
  const { currency, formatMoney } = useCurrency();
  const { user, activeWorkspace, activeWorkspaceId, isHydrated, isAuthenticated, refreshSession } =
    useAuth();

  // Workspace Profile Form State
  const [workspaceOverrides, setWorkspaceOverrides] = React.useState<{
    workspaceId?: string;
    name?: string;
    country?: string;
    league?: string;
  }>({});
  const isSameWorkspaceOverride =
    workspaceOverrides.workspaceId === activeWorkspace?.id;
  const clubNameDraft =
    (isSameWorkspaceOverride ? workspaceOverrides.name : undefined) ??
    activeWorkspace?.name ??
    "";
  const countryDraft =
    (isSameWorkspaceOverride ? workspaceOverrides.country : undefined) ??
    activeWorkspace?.country ??
    "";
  const leagueDraft =
    (isSameWorkspaceOverride ? workspaceOverrides.league : undefined) ??
    activeWorkspace?.league ??
    "";
  const setClubNameDraft = (val: string) =>
    setWorkspaceOverrides((prev) => ({
      ...(prev.workspaceId === activeWorkspace?.id ? prev : {}),
      workspaceId: activeWorkspace?.id,
      name: val,
    }));
  const setCountryDraft = (val: string) =>
    setWorkspaceOverrides((prev) => ({
      ...(prev.workspaceId === activeWorkspace?.id ? prev : {}),
      workspaceId: activeWorkspace?.id,
      country: val,
    }));
  const setLeagueDraft = (val: string) =>
    setWorkspaceOverrides((prev) => ({
      ...(prev.workspaceId === activeWorkspace?.id ? prev : {}),
      workspaceId: activeWorkspace?.id,
      league: val,
    }));

  const [fetchedUsage, setFetchedUsage] =
    React.useState<WorkspaceUsageResponse | null>(null);
  const usageSummary =
    activeWorkspaceId && fetchedUsage?.workspaceId === activeWorkspaceId
      ? fetchedUsage
      : null;
  const activePlanName = usageSummary?.plan.name ?? null;
  const [limitError, setLimitError] =
    React.useState<SubscriptionLimitErrorPayload | null>(null);
  const [workspaceBusy, setWorkspaceBusy] = React.useState(false);
  const [workspaceFeedback, setWorkspaceFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Personal Profile & Password State
  const [profileOverride, setProfileOverride] = React.useState<{
    userId?: string;
    fullName?: string;
  }>({});
  const fullNameDraft =
    (profileOverride.userId === user?.id
      ? profileOverride.fullName
      : undefined) ??
    user?.fullName ??
    "";
  const setFullNameDraft = (val: string) =>
    setProfileOverride({ userId: user?.id, fullName: val });
  const [profileBusy, setProfileBusy] = React.useState(false);
  const [profileFeedback, setProfileFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [passwordBusy, setPasswordBusy] = React.useState(false);
  const [passwordFeedback, setPasswordFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  React.useEffect(() => {
    if (!isHydrated || !isAuthenticated || !activeWorkspaceId) {
      return;
    }
    let cancelled = false;
    apiClient
      .get<WorkspaceUsageResponse>("/workspaces/current/usage")
      .then((res) => {
        if (!cancelled) {
          setFetchedUsage(res);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFetchedUsage(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isHydrated, isAuthenticated, activeWorkspaceId]);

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
  const canEditWorkspace = WORKSPACE_EDIT_ROLES.has(role);
  const canImport = IMPORT_ALLOWED_ROLES.has(role);

  const handleSaveWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditWorkspace || workspaceBusy) return;

    setWorkspaceBusy(true);
    setWorkspaceFeedback(null);

    try {
      await apiClient.patch("/workspaces/current", {
        name: clubNameDraft.trim(),
        country: countryDraft.trim() || null,
        league: leagueDraft.trim() || null,
      });
      await refreshSession();
      setWorkspaceFeedback({
        type: "success",
        text: tSettings("workspaceSavedSuccess"),
      });
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) return;
      setWorkspaceFeedback({
        type: "error",
        text:
          err instanceof Error ? err.message : tSettings("workspaceSaveError"),
      });
    } finally {
      setWorkspaceBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (profileBusy) return;

    setProfileBusy(true);
    setProfileFeedback(null);

    try {
      await apiClient.patch("/auth/profile", {
        fullName: fullNameDraft.trim(),
      });
      await refreshSession();
      setProfileFeedback({
        type: "success",
        text: tSettings("profileSavedSuccess"),
      });
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) return;
      setProfileFeedback({
        type: "error",
        text:
          err instanceof Error ? err.message : tSettings("profileSaveError"),
      });
    } finally {
      setProfileBusy(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordBusy) return;
    setPasswordFeedback(null);

    if (!currentPassword) {
      setPasswordFeedback({
        type: "error",
        text: tSettings("currentPasswordRequiredError"),
      });
      return;
    }
    if (newPassword.length < 8) {
      setPasswordFeedback({
        type: "error",
        text: tSettings("passwordLengthError"),
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        type: "error",
        text: tSettings("passwordMismatchError"),
      });
      return;
    }

    setPasswordBusy(true);
    try {
      await apiClient.patch("/auth/profile", {
        currentPassword,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordFeedback({
        type: "success",
        text: tSettings("passwordSavedSuccess"),
      });
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) return;
      setPasswordFeedback({
        type: "error",
        text:
          err instanceof Error ? err.message : tSettings("passwordSaveError"),
      });
    } finally {
      setPasswordBusy(false);
    }
  };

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
    setLimitError(null);
    setImportResult(null);

    try {
      const summary = await apiClient.post<ImportPlayersSummaryResponse>(
        "/imports/players",
        payload
      );
      setImportResult(summary);
      apiClient
        .get<WorkspaceUsageResponse>("/workspaces/current/usage")
        .then((u) => setFetchedUsage(u))
        .catch(() => undefined);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) return;
      const limitPayload = extractSubscriptionLimitError(err);
      if (limitPayload) {
        setLimitError(limitPayload);
        return;
      }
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

        {/* Plan & Usage Quota Card */}
        {usageSummary && (
          <section className="space-y-5 rounded-md border border-[#1E293B] bg-[#0F1623] p-5">
            <div className="flex flex-col gap-3 border-b border-[#1E293B] pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CreditCard className="size-4 text-[#10B981]" />
                  <h2 className="text-sm font-semibold text-foreground">
                    {tSettings("usage.cardTitle")}
                  </h2>
                  <Badge
                    variant="outline"
                    className="rounded-[4px] border-[#10B981]/35 bg-[#10B981]/10 font-mono text-[10px] font-semibold text-[#10B981]"
                  >
                    {usageSummary.plan.canonicalTier} · {usageSummary.plan.name}
                    {usageSummary.plan.annualPriceEur !== null
                      ? ` · ${formatMoney(usageSummary.plan.annualPriceEur)} ${tSettings("usage.perYearSuffix")}`
                      : ""}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {tSettings("usage.cardSubtitle")}
                  {currency === "DZD"
                    ? ` · ${tCommon("currency.rateNotice")}`
                    : ""}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className={cn(
                    "gap-1 rounded-[4px] font-mono text-[10px]",
                    usageSummary.usage.canExportPdf
                      ? "border-[#10B981]/35 bg-[#10B981]/10 text-[#10B981]"
                      : "border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#F59E0B]"
                  )}
                >
                  {!usageSummary.usage.canExportPdf && (
                    <Lock className="size-3" />
                  )}
                  {tSettings("usage.pdfFeatureLabel")}:{" "}
                  {usageSummary.usage.canExportPdf
                    ? tSettings("usage.pdfEnabledBadge")
                    : tSettings("usage.pdfLockedBadge")}
                </Badge>

                <Link
                  href="/billing"
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  <span>{tSettings("usage.manageBillingButton")}</span>
                  <ArrowUpRight className="size-3.5 rtl:-scale-x-100" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  key: "members",
                  used: usageSummary.usage.membersUsed,
                  limit: usageSummary.limits.maxMembers,
                  hint: null,
                },
                {
                  key: "privatePlayers",
                  used: usageSummary.usage.privatePlayersUsed,
                  limit: usageSummary.limits.maxPrivatePlayers,
                  hint: null,
                },
                {
                  key: "shortlists",
                  used: usageSummary.usage.shortlistsUsed,
                  limit: usageSummary.limits.maxShortlists,
                  hint: null,
                },
                {
                  key: "aiQueries",
                  used: usageSummary.usage.aiQueriesUsedThisMonth,
                  limit: usageSummary.limits.monthlyAiQueries,
                  hint: tSettings("usage.resetsOn", {
                    date: new Intl.DateTimeFormat(locale, {
                      dateStyle: "medium",
                    }).format(new Date(usageSummary.usage.aiQuotaResetsAt)),
                  }),
                },
              ].map((meter) => {
                const pct =
                  meter.limit && meter.limit > 0
                    ? Math.min(100, Math.round((meter.used / meter.limit) * 100))
                    : 15;
                const nearCap =
                  meter.limit !== null &&
                  meter.limit > 0 &&
                  meter.used >= meter.limit;

                return (
                  <div
                    key={meter.key}
                    className="space-y-2 rounded-md border border-[#1E293B] bg-[#090D16] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-muted-foreground">
                        {tSettings(`usage.metrics.${meter.key}`)}
                      </span>
                      <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                        {meter.limit === null
                          ? `${meter.used} / ${tSettings("usage.unlimitedLabel")}`
                          : tSettings("usage.usedOfLimit", {
                              used: meter.used,
                              limit: meter.limit,
                            })}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1E293B]">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          nearCap ? "bg-[#F59E0B]" : "bg-[#10B981]"
                        )}
                        style={{ width: `${meter.limit === null ? 24 : pct}%` }}
                      />
                    </div>
                    {meter.hint && (
                      <p className="text-[10px] text-muted-foreground">
                        {meter.hint}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="overflow-hidden rounded-md border border-[#1E293B] bg-[#090D16]">
              <div className="border-b border-[#1E293B] px-3.5 py-2">
                <p className="font-mono text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  {tSettings("usage.comparisonTitle")}
                </p>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-[#1E293B] hover:bg-transparent">
                      <TableHead className="text-start text-[11px] text-muted-foreground">
                        {tSettings("usage.columns.feature")}
                      </TableHead>
                      <TableHead className="text-center font-mono text-[11px] text-foreground">
                        {tSettings("usage.columns.starter")}
                      </TableHead>
                      <TableHead className="text-center font-mono text-[11px] text-[#10B981]">
                        {tSettings("usage.columns.pro")}
                      </TableHead>
                      <TableHead className="text-center font-mono text-[11px] text-[#0EA5E9]">
                        {tSettings("usage.columns.enterprise")}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[
                      {
                        row: "annualPrice",
                        starter: `${formatMoney(499)} ${tSettings("usage.perYearSuffix")}`,
                        pro: `${formatMoney(999)} ${tSettings("usage.perYearSuffix")}`,
                        ent: tSettings("usage.values.custom"),
                      },
                      {
                        row: "seats",
                        starter: "3",
                        pro: "15",
                        ent: tSettings("usage.unlimitedLabel"),
                      },
                      {
                        row: "privatePlayers",
                        starter: "50",
                        pro: "500",
                        ent: tSettings("usage.unlimitedLabel"),
                      },
                      {
                        row: "shortlists",
                        starter: "3",
                        pro: tSettings("usage.unlimitedLabel"),
                        ent: tSettings("usage.unlimitedLabel"),
                      },
                      {
                        row: "compare",
                        starter: tSettings("usage.values.compareCount", {
                          count: 2,
                        }),
                        pro: tSettings("usage.values.compareCount", {
                          count: 4,
                        }),
                        ent: tSettings("usage.unlimitedLabel"),
                      },
                      {
                        row: "ai",
                        starter: "50",
                        pro: "500",
                        ent: tSettings("usage.unlimitedLabel"),
                      },
                      {
                        row: "pdf",
                        starter: tSettings("usage.values.disabled"),
                        pro: tSettings("usage.values.enabled"),
                        ent: tSettings("usage.values.enabled"),
                      },
                    ].map((tierRow) => (
                      <TableRow key={tierRow.row} className="border-[#1E293B]">
                        <TableCell className="text-xs font-medium text-foreground">
                          {tSettings(`usage.rows.${tierRow.row}`)}
                        </TableCell>
                        <TableCell className="text-center font-mono text-xs tabular-nums text-muted-foreground">
                          {tierRow.starter}
                        </TableCell>
                        <TableCell className="text-center font-mono text-xs font-semibold tabular-nums text-[#10B981]">
                          {tierRow.pro}
                        </TableCell>
                        <TableCell className="text-center font-mono text-xs font-semibold tabular-nums text-[#0EA5E9]">
                          {tierRow.ent}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </section>
        )}

        {/* Club Workspace & Personal Account Grid */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Club Workspace Profile */}
          <section className="space-y-4 rounded-md border border-[#1E293B] bg-[#0F1623] p-5 xl:col-span-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1E293B] pb-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Building2 className="size-4 text-[#10B981]" />
                  <h2 className="text-sm font-semibold text-foreground">
                    {tSettings("workspaceCardTitle")}
                  </h2>
                </div>
                <p className="text-xs text-muted-foreground">
                  {tSettings("workspaceProfileSubtitle")}
                </p>
              </div>

              <Badge
                variant="outline"
                className="gap-1 rounded-[4px] border-[#10B981]/35 bg-[#10B981]/10 font-mono text-[10px] font-semibold text-[#10B981]"
              >
                <CreditCard className="size-3" />
                {activePlanName ?? tSettings("noPlanLabel")}
              </Badge>
            </div>

            <div className="rounded-md border border-[#1E293B] bg-[#090D16] px-3 py-2">
              <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                {tSettings("workspaceIdLabel")}
              </p>
              <p className="mt-0.5 truncate font-mono text-xs text-foreground">
                {activeWorkspace?.id ?? "—"}
              </p>
            </div>

            {!canEditWorkspace && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-md border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-3 py-2.5 text-xs text-[#F59E0B]"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                <span>
                  {tSettings("workspaceReadOnlyNotice", {
                    role: tSettings(`roles.${role}`),
                  })}
                </span>
              </div>
            )}

            <form onSubmit={handleSaveWorkspace} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="workspace-club-name" className="text-xs">
                  {tSettings("clubNameFieldLabel")}
                </Label>
                <Input
                  id="workspace-club-name"
                  required
                  minLength={2}
                  maxLength={120}
                  value={clubNameDraft}
                  disabled={!canEditWorkspace || workspaceBusy}
                  onChange={(e) => setClubNameDraft(e.target.value)}
                  placeholder={tSettings("clubNamePlaceholder")}
                  className="h-9 rounded-md border-[#1E293B] bg-[#090D16] text-xs text-foreground"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="workspace-country" className="text-xs">
                    {tSettings("countryFieldLabel")}
                  </Label>
                  <Input
                    id="workspace-country"
                    maxLength={100}
                    value={countryDraft}
                    disabled={!canEditWorkspace || workspaceBusy}
                    onChange={(e) => setCountryDraft(e.target.value)}
                    placeholder={tSettings("countryPlaceholder")}
                    className="h-9 rounded-md border-[#1E293B] bg-[#090D16] text-xs text-foreground"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="workspace-league" className="text-xs">
                    {tSettings("leagueFieldLabel")}
                  </Label>
                  <Input
                    id="workspace-league"
                    maxLength={120}
                    value={leagueDraft}
                    disabled={!canEditWorkspace || workspaceBusy}
                    onChange={(e) => setLeagueDraft(e.target.value)}
                    placeholder={tSettings("leaguePlaceholder")}
                    className="h-9 rounded-md border-[#1E293B] bg-[#090D16] text-xs text-foreground"
                  />
                </div>
              </div>

              {workspaceFeedback && (
                <div
                  role="status"
                  className={cn(
                    "flex items-center gap-2 rounded-md border px-3 py-2 text-xs",
                    workspaceFeedback.type === "success"
                      ? "border-[#10B981]/35 bg-[#10B981]/10 text-[#10B981]"
                      : "border-[#EF4444]/35 bg-[#EF4444]/10 text-[#EF4444]"
                  )}
                >
                  {workspaceFeedback.type === "success" ? (
                    <CheckCircle2 className="size-3.5 shrink-0" />
                  ) : (
                    <AlertCircle className="size-3.5 shrink-0" />
                  )}
                  <span>{workspaceFeedback.text}</span>
                </div>
              )}

              <div className="flex justify-end pt-1">
                <Button
                  type="submit"
                  size="sm"
                  disabled={!canEditWorkspace || workspaceBusy}
                  className="h-8 gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  <Save className="size-3.5" />
                  {workspaceBusy
                    ? tSettings("savingWorkspaceButton")
                    : tSettings("saveWorkspaceButton")}
                </Button>
              </div>
            </form>
          </section>

          {/* Personal Profile & Password */}
          <section className="space-y-5 rounded-md border border-[#1E293B] bg-[#0F1623] p-5 xl:col-span-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1E293B] pb-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <UserCog className="size-4 text-[#0EA5E9]" />
                  <h2 className="text-sm font-semibold text-foreground">
                    {tSettings("personalProfileTitle")}
                  </h2>
                </div>
                <p className="text-xs text-muted-foreground">
                  {tSettings("personalProfileSubtitle")}
                </p>
              </div>

              <Badge
                variant="outline"
                className="gap-1.5 rounded-[4px] border-primary/40 bg-primary/10 text-[10px] font-semibold text-primary"
              >
                <Shield className="size-3" />
                {tSettings(`roles.${role}`)}
              </Badge>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="account-email" className="text-xs">
                    {tSettings("emailFieldLabel")}
                  </Label>
                  <Input
                    id="account-email"
                    readOnly
                    disabled
                    value={user?.email ?? ""}
                    className="h-9 rounded-md border-[#1E293B] bg-[#090D16] font-mono text-xs text-muted-foreground"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="account-full-name" className="text-xs">
                    {tSettings("fullNameFieldLabel")}
                  </Label>
                  <Input
                    id="account-full-name"
                    required
                    minLength={2}
                    maxLength={120}
                    value={fullNameDraft}
                    disabled={profileBusy}
                    onChange={(e) => setFullNameDraft(e.target.value)}
                    placeholder={tSettings("fullNamePlaceholder")}
                    className="h-9 rounded-md border-[#1E293B] bg-[#090D16] text-xs text-foreground"
                  />
                </div>
              </div>

              {profileFeedback && (
                <div
                  role="status"
                  className={cn(
                    "flex items-center gap-2 rounded-md border px-3 py-2 text-xs",
                    profileFeedback.type === "success"
                      ? "border-[#10B981]/35 bg-[#10B981]/10 text-[#10B981]"
                      : "border-[#EF4444]/35 bg-[#EF4444]/10 text-[#EF4444]"
                  )}
                >
                  {profileFeedback.type === "success" ? (
                    <CheckCircle2 className="size-3.5 shrink-0" />
                  ) : (
                    <AlertCircle className="size-3.5 shrink-0" />
                  )}
                  <span>{profileFeedback.text}</span>
                </div>
              )}

              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  disabled={profileBusy}
                  className="h-8 gap-1.5 rounded-md border-[#1E293B] bg-[#151E2E] px-3 text-xs font-medium text-foreground hover:border-[#334155]"
                >
                  <Save className="size-3.5" />
                  {profileBusy
                    ? tSettings("savingProfileButton")
                    : tSettings("saveProfileButton")}
                </Button>
              </div>
            </form>

            <div className="border-t border-[#1E293B] pt-4">
              <div className="mb-3 space-y-0.5">
                <div className="flex items-center gap-2">
                  <KeyRound className="size-3.5 text-muted-foreground" />
                  <h3 className="text-xs font-semibold text-foreground">
                    {tSettings("passwordSectionTitle")}
                  </h3>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {tSettings("passwordSectionSubtitle")}
                </p>
              </div>

              <form onSubmit={handleChangePassword} className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="current-password" className="text-xs">
                      {tSettings("currentPasswordLabel")}
                    </Label>
                    <Input
                      id="current-password"
                      type="password"
                      autoComplete="current-password"
                      value={currentPassword}
                      disabled={passwordBusy}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="h-9 rounded-md border-[#1E293B] bg-[#090D16] text-xs text-foreground"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="new-password" className="text-xs">
                      {tSettings("newPasswordLabel")}
                    </Label>
                    <Input
                      id="new-password"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      value={newPassword}
                      disabled={passwordBusy}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="h-9 rounded-md border-[#1E293B] bg-[#090D16] text-xs text-foreground"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="confirm-password" className="text-xs">
                      {tSettings("confirmPasswordLabel")}
                    </Label>
                    <Input
                      id="confirm-password"
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      value={confirmPassword}
                      disabled={passwordBusy}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="h-9 rounded-md border-[#1E293B] bg-[#090D16] text-xs text-foreground"
                    />
                  </div>
                </div>

                {passwordFeedback && (
                  <div
                    role="status"
                    className={cn(
                      "flex items-center gap-2 rounded-md border px-3 py-2 text-xs",
                      passwordFeedback.type === "success"
                        ? "border-[#10B981]/35 bg-[#10B981]/10 text-[#10B981]"
                        : "border-[#EF4444]/35 bg-[#EF4444]/10 text-[#EF4444]"
                    )}
                  >
                    {passwordFeedback.type === "success" ? (
                      <CheckCircle2 className="size-3.5 shrink-0" />
                    ) : (
                      <AlertCircle className="size-3.5 shrink-0" />
                    )}
                    <span>{passwordFeedback.text}</span>
                  </div>
                )}

                <div className="flex justify-end">
                  <Button
                    type="submit"
                    variant="outline"
                    size="sm"
                    disabled={passwordBusy}
                    className="h-8 gap-1.5 rounded-md border-[#1E293B] bg-[#151E2E] px-3 text-xs font-medium text-foreground hover:border-[#334155]"
                  >
                    <KeyRound className="size-3.5" />
                    {passwordBusy
                      ? tSettings("changingPasswordButton")
                      : tSettings("changePasswordButton")}
                  </Button>
                </div>
              </form>
            </div>
          </section>
        </div>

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

            {/* Limit & Error Banners */}
            {limitError && (
              <SubscriptionLimitBanner
                limitError={limitError}
                onDismiss={() => setLimitError(null)}
              />
            )}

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
