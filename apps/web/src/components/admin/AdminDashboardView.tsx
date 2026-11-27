"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Database,
  DollarSign,
  Edit3,
  Globe,
  LogOut,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { AdminCsvImportModal } from "@/components/admin/AdminCsvImportModal";
import { AdminPlayerModal } from "@/components/admin/AdminPlayerModal";
import { AdminSubscriptionModal } from "@/components/admin/AdminSubscriptionModal";
import { CurrencySwitcher } from "@/components/currency/CurrencySwitcher";
import { AppShell } from "@/components/layout/AppShell";
import { ThemeSwitcher } from "@/components/theme/ThemeSwitcher";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCurrency } from "@/contexts/CurrencyContext";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context/AuthContext";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { apiClient, ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type {
  AdminOverviewResponse,
  AdminPlayerItem,
  AdminPlayerScopeFilter,
  AdminPlayersResponse,
  AdminWorkspaceItem,
} from "@/types/admin";

const ADMIN_PLAYER_SCOPES: AdminPlayerScopeFilter[] = [
  "ALL",
  "GLOBAL",
  "PRIVATE",
];
import type { SubscriptionStatus } from "@/types/billing";

function getStatusBadgeClass(status?: SubscriptionStatus | null): string {
  switch (status) {
    case "ACTIVE":
      return "border-[#10B981]/40 bg-[#10B981]/12 text-[#10B981]";
    case "PENDING":
      return "border-[#0EA5E9]/40 bg-[#0EA5E9]/12 text-[#0EA5E9]";
    case "PAST_DUE":
      return "border-[#F59E0B]/40 bg-[#F59E0B]/12 text-[#F59E0B]";
    default:
      return "border-[#EF4444]/40 bg-[#EF4444]/12 text-[#EF4444]";
  }
}

export function AdminDashboardView() {
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations("Admin");
  const tCommon = useTranslations("Common");
  const tBilling = useTranslations("Billing");
  const { currency, formatMoney } = useCurrency();
  const { isHydrated, isAuthenticated, user, logout } = useAuth();

  const [overview, setOverview] = React.useState<AdminOverviewResponse | null>(
    null
  );
  const [workspaces, setWorkspaces] = React.useState<AdminWorkspaceItem[]>([]);
  const [playersRes, setPlayersRes] = React.useState<AdminPlayersResponse>({
    data: [],
    meta: { total: 0, page: 1, limit: 15, totalPages: 1 },
  });

  const [wsSearch, setWsSearch] = React.useState("");
  const [playerSearch, setPlayerSearch] = React.useState("");
  const [playerPosition, setPlayerPosition] = React.useState("");
  const [playerLeague, setPlayerLeague] = React.useState("");
  const [playerScope, setPlayerScope] =
    React.useState<AdminPlayerScopeFilter>("ALL");
  const [playerPage, setPlayerPage] = React.useState(1);

  const [reloadNonce, setReloadNonce] = React.useState(0);
  const [resolvedKey, setResolvedKey] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busyWorkspaceId, setBusyWorkspaceId] = React.useState<string | null>(
    null
  );

  const [subModalWorkspace, setSubModalWorkspace] =
    React.useState<AdminWorkspaceItem | null>(null);
  const [subModalOpen, setSubModalOpen] = React.useState(false);

  const [playerModalTarget, setPlayerModalTarget] =
    React.useState<AdminPlayerItem | null>(null);
  const [playerModalOpen, setPlayerModalOpen] = React.useState(false);
  const [csvModalOpen, setCsvModalOpen] = React.useState(false);

  const [deleteTarget, setDeleteTarget] = React.useState<AdminPlayerItem | null>(
    null
  );
  const [deletingPlayer, setDeletingPlayer] = React.useState(false);

  const [feedback, setFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const isSuperAdmin = user?.isSuperAdmin === true;

  React.useEffect(() => {
    if (isHydrated && isAuthenticated && user && !isSuperAdmin) {
      router.replace("/");
    }
  }, [isHydrated, isAuthenticated, user, isSuperAdmin, router]);

  const requestKey =
    isHydrated && isAuthenticated && isSuperAdmin
      ? `${wsSearch}:${playerSearch}:${playerPosition}:${playerLeague}:${playerScope}:${playerPage}:${reloadNonce}`
      : null;

  React.useEffect(() => {
    if (!requestKey) return;
    let cancelled = false;

    const wsParams = new URLSearchParams();
    if (wsSearch.trim()) wsParams.set("search", wsSearch.trim());

    const playerParams = new URLSearchParams({
      page: String(playerPage),
      limit: "15",
    });
    if (playerSearch.trim()) playerParams.set("search", playerSearch.trim());
    if (playerPosition.trim()) {
      playerParams.set("position", playerPosition.trim());
    }
    if (playerLeague.trim()) playerParams.set("league", playerLeague.trim());
    if (playerScope !== "ALL") playerParams.set("scope", playerScope);

    Promise.all([
      apiClient.get<AdminOverviewResponse>("/admin/overview"),
      apiClient.get<AdminWorkspaceItem[]>(
        `/admin/workspaces${wsParams.toString() ? `?${wsParams.toString()}` : ""}`
      ),
      apiClient.get<AdminPlayersResponse>(
        `/admin/players?${playerParams.toString()}`
      ),
    ])
      .then(([overviewData, workspacesData, playersData]) => {
        if (cancelled) return;
        setOverview(overviewData);
        setWorkspaces(workspacesData);
        setPlayersRes(playersData);
        setError(null);
        setResolvedKey(requestKey);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) return;
        if (err instanceof ApiError && err.status === 403) {
          router.replace("/");
          return;
        }
        setError(err instanceof Error ? err.message : t("errorTitle"));
        setResolvedKey(requestKey);
      });

    return () => {
      cancelled = true;
    };
  }, [
    requestKey,
    wsSearch,
    playerSearch,
    playerPosition,
    playerLeague,
    playerScope,
    playerPage,
    router,
    t,
  ]);

  const loading = requestKey !== null && resolvedKey !== requestKey;

  const formatDate = (iso?: string | null) => {
    if (!iso) return "—";
    return new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
      new Date(iso)
    );
  };

  const handleQuickSubscriptionAction = async (
    ws: AdminWorkspaceItem,
    action: "ACTIVATE" | "SUSPEND"
  ) => {
    if (busyWorkspaceId) return;
    setBusyWorkspaceId(ws.id);
    setFeedback(null);

    try {
      const nextExpiry = new Date();
      nextExpiry.setUTCFullYear(nextExpiry.getUTCFullYear() + 1);

      await apiClient.patch(`/admin/workspaces/${ws.id}/subscription`, {
        status: action === "ACTIVATE" ? "ACTIVE" : "SUSPENDED",
        ...(action === "ACTIVATE"
          ? {
              planCode: ws.subscription?.planCode ?? "CLUB_STARTER",
              expiresAt: nextExpiry.toISOString(),
              paymentStatus: "PAID",
            }
          : {}),
      });
      setFeedback({
        type: "success",
        text: t("workspaces.subscriptionUpdated", { name: ws.name }),
      });
      setReloadNonce((n) => n + 1);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) return;
      setFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : t("workspaces.subscriptionUpdateError"),
      });
    } finally {
      setBusyWorkspaceId(null);
    }
  };

  const handleConfirmDeletePlayer = async () => {
    if (!deleteTarget || deletingPlayer) return;
    setDeletingPlayer(true);
    setFeedback(null);
    try {
      await apiClient.delete(`/admin/players/${deleteTarget.id}`);
      setFeedback({
        type: "success",
        text: t("players.deletedSuccess", { name: deleteTarget.fullName }),
      });
      setDeleteTarget(null);
      setReloadNonce((n) => n + 1);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) return;
      setFeedback({
        type: "error",
        text:
          err instanceof Error ? err.message : t("players.deleteError"),
      });
    } finally {
      setDeletingPlayer(false);
    }
  };

  if (isHydrated && isAuthenticated && user && !isSuperAdmin) {
    return (
      <AppShell>
        <div className="flex min-h-[45vh] items-center justify-center rounded-md border border-[#1E293B] bg-[#111921] p-6 text-xs text-muted-foreground">
          {t("redirecting")}
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge
                variant="outline"
                className="gap-1 rounded-[4px] border-[#10B981]/35 bg-[#10B981]/12 font-mono text-[10px] font-semibold text-[#10B981]"
              >
                <ShieldCheck className="size-3" />
                {t("badge")}
              </Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {t("title")}
            </h1>
            <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <ThemeSwitcher className="size-9 bg-[#111921]" />

            <CurrencySwitcher className="h-9 bg-[#111921] px-1" />

            <div
              role="group"
              aria-label={tCommon("language")}
              className="flex h-9 items-center gap-1 rounded-md border border-[#1E293B] bg-[#111921] px-1.5"
            >
              <Globe className="ms-1 me-0.5 size-3.5 text-[#10B981]" />
              {routing.locales.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    if (code !== locale) {
                      router.replace(pathname, { locale: code });
                    }
                  }}
                  className={cn(
                    "rounded px-2 py-1 font-mono text-[11px] font-semibold transition-colors",
                    locale === code
                      ? "bg-[#10B981]/15 text-[#10B981]"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {tCommon(`languageCodes.${code}`)}
                </button>
              ))}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={() => setReloadNonce((n) => n + 1)}
              className="h-9 gap-1.5 rounded-md border-[#1E293B] bg-[#111921] px-3 text-xs font-medium text-foreground hover:border-[#334155]"
            >
              <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
              {t("refresh")}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={logout}
              className="h-9 gap-1.5 rounded-md border-[#EF4444]/30 bg-[#111921] px-3 text-xs font-medium text-[#EF4444] hover:border-[#EF4444]/50 hover:bg-[#EF4444]/10"
            >
              <LogOut className="size-3.5 rtl:-scale-x-100" />
              {t("logout")}
            </Button>
          </div>
        </div>

        {/* Status Feedback */}
        {feedback && (
          <div
            role="status"
            className={cn(
              "flex items-center justify-between gap-3 rounded-md border px-4 py-2.5 text-xs",
              feedback.type === "success"
                ? "border-[#10B981]/35 bg-[#10B981]/10 text-[#10B981]"
                : "border-[#EF4444]/35 bg-[#EF4444]/10 text-[#EF4444]"
            )}
          >
            <div className="flex items-center gap-2">
              {feedback.type === "success" && (
                <CheckCircle2 className="size-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label={t("subscriptionModal.cancel")}
              className="opacity-75 hover:opacity-100"
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex flex-col items-center justify-center rounded-md border border-[#EF4444]/35 bg-[#111921] px-6 py-12 text-center">
            <AlertCircle className="mb-3 size-8 text-[#EF4444]" />
            <p className="text-sm font-semibold text-foreground">
              {t("errorTitle")}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{error}</p>
          </div>
        )}

        {/* Top KPI Cards */}
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-md border border-[#1E293B] bg-[#111921] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                {t("kpi.totalClubs")}
              </span>
              <Building2 className="size-4 text-[#0EA5E9]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-foreground">
              {overview ? overview.totalWorkspaces.toLocaleString(locale) : "—"}
            </p>
            <p className="mt-1 text-[11px] tabular-nums text-muted-foreground">
              {overview
                ? t("kpi.usersHint", {
                    count: overview.totalUsers.toLocaleString(locale),
                  })
                : "—"}
            </p>
          </div>

          <div className="rounded-md border border-[#1E293B] bg-[#111921] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                {t("kpi.activeSubscriptions")}
              </span>
              <CreditCard className="size-4 text-[#10B981]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#10B981]">
              {overview
                ? overview.activeSubscriptions.toLocaleString(locale)
                : "—"}
            </p>
            <p className="mt-1 text-[11px] tabular-nums text-muted-foreground">
              {overview
                ? t("kpi.inactiveHint", {
                    count: overview.inactiveSubscriptions.toLocaleString(locale),
                  })
                : "—"}
            </p>
          </div>

          <div className="rounded-md border border-[#1E293B] bg-[#111921] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                {t("kpi.arr")}
              </span>
              <DollarSign className="size-4 text-[#10B981]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-foreground">
              {overview ? formatMoney(overview.arr) : "—"}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {currency === "DZD"
                ? `${t("kpi.arrHint")} · ${tCommon("currency.rateNotice")}`
                : t("kpi.arrHint")}
            </p>
          </div>

          <div className="rounded-md border border-[#1E293B] bg-[#111921] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                {t("kpi.totalPlayers")}
              </span>
              <Database className="size-4 text-[#F59E0B]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-foreground">
              {overview
                ? (
                    overview.totalGlobalPlayers ?? overview.totalPlayers
                  ).toLocaleString(locale)
                : "—"}
            </p>
            <p className="mt-1 text-[11px] tabular-nums text-muted-foreground">
              {overview
                ? t("kpi.globalPlayersHint", {
                    global: (
                      overview.totalGlobalPlayers ?? overview.totalPlayers
                    ).toLocaleString(locale),
                    private: (overview.totalPrivatePlayers ?? 0).toLocaleString(
                      locale
                    ),
                  })
                : t("kpi.playersHint")}
            </p>
          </div>
        </section>

        {/* Main Operations Tabs */}
        <Tabs defaultValue="workspaces" className="space-y-4">
          <TabsList
            variant="line"
            className="w-full justify-start border-b border-[#1E293B] bg-transparent p-0"
          >
            <TabsTrigger
              value="workspaces"
              className="gap-2 rounded-none px-4 py-2.5 text-xs font-semibold after:bg-[#10B981] data-active:text-[#10B981]"
            >
              <Building2 className="size-3.5" />
              {t("tabs.workspaces")}
              <Badge
                variant="outline"
                className="border-[#1E293B] bg-[#111921] px-1.5 py-0 font-mono text-[10px]"
              >
                {workspaces.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger
              value="players"
              className="gap-2 rounded-none px-4 py-2.5 text-xs font-semibold after:bg-[#10B981] data-active:text-[#10B981]"
            >
              <Database className="size-3.5" />
              {t("tabs.players")}
              <Badge
                variant="outline"
                className="border-[#1E293B] bg-[#111921] px-1.5 py-0 font-mono text-[10px]"
              >
                {playersRes.meta.total}
              </Badge>
            </TabsTrigger>
          </TabsList>

          {/* Tab 1: Workspaces & Subscriptions */}
          <TabsContent value="workspaces" className="space-y-3 pt-1">
            <div className="flex flex-col gap-3 rounded-md border border-[#1E293B] bg-[#111921] p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-sm">
                <Search className="pointer-events-none absolute start-2.5 top-2.5 size-3.5 text-muted-foreground" />
                <Input
                  type="search"
                  value={wsSearch}
                  onChange={(e) => setWsSearch(e.target.value)}
                  placeholder={t("workspaces.searchPlaceholder")}
                  aria-label={t("workspaces.searchPlaceholder")}
                  className="h-8 rounded-md border-[#1E293B] bg-[#0B1116] ps-8 text-xs text-foreground"
                />
              </div>

              <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                {t("workspaces.countLabel", { count: workspaces.length })}
              </span>
            </div>

            <div className="overflow-hidden rounded-md border border-[#1E293B] bg-[#111921]">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-slate-50 dark:bg-[#0B1116]">
                    <TableRow className="border-slate-200 hover:bg-transparent dark:border-[#1E293B]">
                      <TableHead className="text-start text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {t("workspaces.columns.club")}
                      </TableHead>
                      <TableHead className="text-start text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {t("workspaces.columns.owner")}
                      </TableHead>
                      <TableHead className="text-end text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {t("workspaces.columns.members")}
                      </TableHead>
                      <TableHead className="text-start text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {t("workspaces.columns.plan")}
                      </TableHead>
                      <TableHead className="text-start text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {t("workspaces.columns.status")}
                      </TableHead>
                      <TableHead className="text-start text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {t("workspaces.columns.expires")}
                      </TableHead>
                      <TableHead className="text-end text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {t("workspaces.columns.actions")}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {workspaces.length === 0 ? (
                      <TableRow className="border-[#1E293B]">
                        <TableCell
                          colSpan={7}
                          className="py-10 text-center text-xs text-muted-foreground"
                        >
                          {t("workspaces.empty")}
                        </TableCell>
                      </TableRow>
                    ) : (
                      workspaces.map((ws) => {
                        const sub = ws.subscription;
                        const isBusy = busyWorkspaceId === ws.id;
                        const isActive = sub?.status === "ACTIVE";

                        return (
                          <TableRow
                            key={ws.id}
                            className="border-[#1E293B] hover:bg-[#151E2E]"
                          >
                            <TableCell className="text-xs">
                              <p className="font-semibold text-foreground">
                                {ws.name}
                              </p>
                              <p className="font-mono text-[10px] text-muted-foreground">
                                {ws.slug}
                                {ws.country ? ` · ${ws.country}` : ""}
                              </p>
                            </TableCell>

                            <TableCell className="text-xs">
                              <p className="font-medium text-foreground">
                                {ws.owner?.fullName ?? "—"}
                              </p>
                              <p className="font-mono text-[10px] text-muted-foreground">
                                {ws.owner?.email ?? ""}
                              </p>
                            </TableCell>

                            <TableCell className="text-end font-mono text-xs tabular-nums text-foreground">
                              {ws.memberCount}
                            </TableCell>

                            <TableCell className="text-xs">
                              <Badge
                                variant="outline"
                                className="rounded-[4px] border-[#1E293B] bg-[#0B1116] font-mono text-[10px] text-foreground"
                              >
                                {sub?.planCode ?? t("workspaces.noPlan")}
                              </Badge>
                              {sub?.annualPriceEur !== null &&
                                sub?.annualPriceEur !== undefined && (
                                  <span className="ms-1.5 font-mono text-[10px] tabular-nums text-muted-foreground">
                                    {formatMoney(sub.annualPriceEur)}
                                  </span>
                                )}
                            </TableCell>

                            <TableCell>
                              <Badge
                                variant="outline"
                                className={cn(
                                  "rounded-[4px] font-mono text-[10px]",
                                  getStatusBadgeClass(sub?.status)
                                )}
                              >
                                {sub
                                  ? tBilling(`statuses.${sub.status}`)
                                  : t("workspaces.noPlan")}
                              </Badge>
                            </TableCell>

                            <TableCell className="font-mono text-[11px] tabular-nums text-muted-foreground">
                              {formatDate(sub?.expiresAt)}
                            </TableCell>

                            <TableCell className="text-end">
                              <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                {!isActive ? (
                                  <Button
                                    type="button"
                                    size="sm"
                                    disabled={isBusy}
                                    onClick={() =>
                                      handleQuickSubscriptionAction(
                                        ws,
                                        "ACTIVATE"
                                      )
                                    }
                                    className="h-7 gap-1 rounded-[4px] bg-[#10B981] px-2 text-[11px] font-semibold text-[#06281E] hover:bg-[#059669]"
                                  >
                                    <PlayCircle className="size-3" />
                                    {t("workspaces.activateButton")}
                                  </Button>
                                ) : (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={isBusy}
                                    onClick={() =>
                                      handleQuickSubscriptionAction(
                                        ws,
                                        "SUSPEND"
                                      )
                                    }
                                    className="h-7 gap-1 rounded-[4px] border-[#EF4444]/35 bg-[#EF4444]/10 px-2 text-[11px] text-[#EF4444] hover:bg-[#EF4444]/20"
                                  >
                                    <PauseCircle className="size-3" />
                                    {t("workspaces.suspendButton")}
                                  </Button>
                                )}

                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={isBusy}
                                  onClick={() => {
                                    setSubModalWorkspace(ws);
                                    setSubModalOpen(true);
                                  }}
                                  className="h-7 gap-1 rounded-[4px] border-[#1E293B] bg-[#0B1116] px-2 text-[11px] text-foreground hover:border-[#334155]"
                                >
                                  <SlidersHorizontal className="size-3" />
                                  {t("workspaces.manageTierButton")}
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </TabsContent>

          {/* Tab 2: Global Player Database */}
          <TabsContent value="players" className="space-y-3 pt-1">
            <div className="flex flex-col gap-3 rounded-md border border-[#1E293B] bg-[#111921] p-3">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-3">
                  <div className="relative">
                    <Search className="pointer-events-none absolute start-2.5 top-2.5 size-3.5 text-muted-foreground" />
                    <Input
                      type="search"
                      value={playerSearch}
                      onChange={(e) => {
                        setPlayerSearch(e.target.value);
                        setPlayerPage(1);
                      }}
                      placeholder={t("players.searchPlaceholder")}
                      aria-label={t("players.searchPlaceholder")}
                      className="h-8 rounded-md border-[#1E293B] bg-[#0B1116] ps-8 text-xs text-foreground"
                    />
                  </div>

                  <Input
                    value={playerPosition}
                    onChange={(e) => {
                      setPlayerPosition(e.target.value);
                      setPlayerPage(1);
                    }}
                    placeholder={t("players.positionPlaceholder")}
                    aria-label={t("players.positionPlaceholder")}
                    className="h-8 rounded-md border-[#1E293B] bg-[#0B1116] text-xs text-foreground"
                  />

                  <Input
                    value={playerLeague}
                    onChange={(e) => {
                      setPlayerLeague(e.target.value);
                      setPlayerPage(1);
                    }}
                    placeholder={t("players.leaguePlaceholder")}
                    aria-label={t("players.leaguePlaceholder")}
                    className="h-8 rounded-md border-[#1E293B] bg-[#0B1116] text-xs text-foreground"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setCsvModalOpen(true)}
                    className="h-8 gap-1.5 rounded-md border-[#1E293B] bg-[#0B1116] px-3 text-xs font-medium text-foreground hover:border-[#334155]"
                  >
                    <Upload className="size-3.5 text-[#10B981]" />
                    {t("players.importCsvButton")}
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setPlayerModalTarget(null);
                      setPlayerModalOpen(true);
                    }}
                    className="h-8 gap-1.5 rounded-md bg-[#10B981] px-3 text-xs font-semibold text-[#06281E] hover:bg-[#059669]"
                  >
                    <Plus className="size-3.5" />
                    {t("players.addButton")}
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 border-t border-[#1E293B] pt-2.5">
                {ADMIN_PLAYER_SCOPES.map((scopeValue) => {
                  const active = playerScope === scopeValue;
                  return (
                    <button
                      key={scopeValue}
                      type="button"
                      onClick={() => {
                        setPlayerScope(scopeValue);
                        setPlayerPage(1);
                      }}
                      className={cn(
                        "rounded border px-2.5 py-1 text-[11px] font-medium transition-colors",
                        active
                          ? "border-[#10B981]/50 bg-[#10B981]/15 text-[#10B981]"
                          : "border-[#1E293B] bg-[#0B1116] text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {t(`players.scopes.${scopeValue}`)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="overflow-hidden rounded-md border border-[#1E293B] bg-[#111921]">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-slate-50 dark:bg-[#0B1116]">
                    <TableRow className="border-slate-200 hover:bg-transparent dark:border-[#1E293B]">
                      <TableHead className="text-start text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {t("players.columns.player")}
                      </TableHead>
                      <TableHead className="text-start text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {t("players.columns.scope")}
                      </TableHead>
                      <TableHead className="text-center text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {t("players.columns.pos")}
                      </TableHead>
                      <TableHead className="text-start text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {t("players.columns.clubLeague")}
                      </TableHead>
                      <TableHead className="text-end text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {t("players.columns.marketValue")}
                      </TableHead>
                      <TableHead className="text-end text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {t("players.columns.minutes")}
                      </TableHead>
                      <TableHead className="text-end text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {t("players.columns.rating")}
                      </TableHead>
                      <TableHead className="text-end text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {t("players.columns.actions")}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {playersRes.data.length === 0 ? (
                      <TableRow className="border-[#1E293B]">
                        <TableCell
                          colSpan={8}
                          className="py-10 text-center text-xs text-muted-foreground"
                        >
                          {t("players.empty")}
                        </TableCell>
                      </TableRow>
                    ) : (
                      playersRes.data.map((player) => (
                        <TableRow
                          key={player.id}
                          className="border-[#1E293B] hover:bg-[#151E2E]"
                        >
                          <TableCell className="text-xs">
                            <p className="font-semibold text-foreground">
                              {player.fullName}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              {player.nationality}
                              {player.age !== null ? ` · ${player.age}` : ""}
                            </p>
                          </TableCell>

                          <TableCell>
                            <Badge
                              variant="outline"
                              className={cn(
                                "rounded-[4px] font-mono text-[10px]",
                                player.workspaceId
                                  ? "border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#F59E0B]"
                                  : "border-[#0EA5E9]/35 bg-[#0EA5E9]/10 text-[#0EA5E9]"
                              )}
                            >
                              {player.workspaceId
                                ? (player.workspaceName ?? player.scope)
                                : t("players.globalScope")}
                            </Badge>
                          </TableCell>

                          <TableCell className="text-center">
                            <Badge
                              variant="outline"
                              className="rounded-[4px] border-[#1E293B] bg-[#0B1116] font-mono text-[10px] text-[#10B981]"
                            >
                              {player.primaryPosition}
                            </Badge>
                          </TableCell>

                          <TableCell className="text-xs">
                            <p className="text-foreground">
                              {player.clubName ?? "—"}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              {player.leagueName ?? "—"}
                            </p>
                          </TableCell>

                          <TableCell className="text-end font-mono text-xs tabular-nums text-foreground">
                            {player.marketValueEur !== null
                              ? formatMoney(player.marketValueEur)
                              : "—"}
                          </TableCell>

                          <TableCell className="text-end font-mono text-xs tabular-nums text-muted-foreground">
                            {player.latestStat?.minutesPlayed !== null &&
                            player.latestStat?.minutesPlayed !== undefined
                              ? player.latestStat.minutesPlayed.toLocaleString(
                                  locale
                                )
                              : "—"}
                          </TableCell>

                          <TableCell className="text-end font-mono text-xs font-bold tabular-nums text-[#10B981]">
                            {player.latestStat?.scoutIqRating !== null &&
                            player.latestStat?.scoutIqRating !== undefined
                              ? player.latestStat.scoutIqRating.toFixed(1)
                              : "—"}
                          </TableCell>

                          <TableCell className="text-end">
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setPlayerModalTarget(player);
                                  setPlayerModalOpen(true);
                                }}
                                className="h-7 gap-1 rounded-[4px] border-[#1E293B] bg-[#0B1116] px-2 text-[11px] text-foreground hover:border-[#334155]"
                              >
                                <Edit3 className="size-3" />
                                {t("players.editButton")}
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => setDeleteTarget(player)}
                                aria-label={t("players.deleteButton")}
                                className="size-7 rounded-[4px] border border-[#1E293B] bg-[#0B1116] text-muted-foreground hover:border-[#EF4444]/40 hover:bg-[#EF4444]/10 hover:text-[#EF4444]"
                              >
                                <Trash2 className="size-3" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination Footer */}
              <div className="flex items-center justify-between border-t border-[#1E293B] bg-[#0B1116] px-4 py-2.5 text-xs">
                <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                  {t("players.pageInfo", {
                    page: playersRes.meta.page,
                    totalPages: playersRes.meta.totalPages,
                    total: playersRes.meta.total,
                  })}
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={playersRes.meta.page <= 1}
                    onClick={() => setPlayerPage((p) => Math.max(1, p - 1))}
                    className="h-7 gap-1 rounded-[4px] border-[#1E293B] bg-[#111921] px-2 text-[11px]"
                  >
                    <ChevronLeft className="size-3.5 rtl:rotate-180" />
                    {t("players.prevPage")}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={playersRes.meta.page >= playersRes.meta.totalPages}
                    onClick={() =>
                      setPlayerPage((p) =>
                        Math.min(playersRes.meta.totalPages, p + 1)
                      )
                    }
                    className="h-7 gap-1 rounded-[4px] border-[#1E293B] bg-[#111921] px-2 text-[11px]"
                  >
                    {t("players.nextPage")}
                    <ChevronRight className="size-3.5 rtl:rotate-180" />
                  </Button>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {/* Subscription Override Modal */}
        <AdminSubscriptionModal
          key={`${subModalWorkspace?.id ?? "none"}-${subModalOpen ? "open" : "closed"}`}
          workspace={subModalWorkspace}
          open={subModalOpen}
          onOpenChange={setSubModalOpen}
          onUpdated={() => {
            setFeedback({
              type: "success",
              text: t("subscriptionModal.success"),
            });
            setReloadNonce((n) => n + 1);
          }}
        />

        {/* Global Player Add / Edit Modal */}
        <AdminPlayerModal
          key={`${playerModalTarget?.id ?? "new"}-${playerModalOpen ? "open" : "closed"}`}
          player={playerModalTarget}
          open={playerModalOpen}
          onOpenChange={setPlayerModalOpen}
          onSaved={() => {
            setFeedback({
              type: "success",
              text: t("playerModal.success"),
            });
            setReloadNonce((n) => n + 1);
          }}
        />

        {/* Global CSV Bulk Import Modal */}
        <AdminCsvImportModal
          key={csvModalOpen ? "csv-open" : "csv-closed"}
          open={csvModalOpen}
          onOpenChange={setCsvModalOpen}
          onImported={(summary) => {
            setFeedback({
              type: "success",
              text: t("csvImportModal.toastSuccess", {
                created: summary.created,
                updated: summary.updated,
              }),
            });
            setPlayerPage(1);
            setReloadNonce((n) => n + 1);
          }}
        />

        {/* Delete Player Confirmation Dialog */}
        <Dialog
          open={Boolean(deleteTarget)}
          onOpenChange={(nextOpen) => {
            if (!nextOpen) setDeleteTarget(null);
          }}
        >
          <DialogContent
            showCloseButton={false}
            className="border border-slate-200 bg-white text-slate-900 shadow-xl dark:border-border-elevated dark:bg-[#111921] dark:text-card-foreground sm:max-w-md"
          >
            <DialogHeader>
              <DialogTitle className="text-base font-semibold text-foreground">
                {t("deleteDialog.title")}
              </DialogTitle>
              <DialogDescription className="mt-1 text-xs text-muted-foreground">
                {t("deleteDialog.description", {
                  name: deleteTarget?.fullName ?? "",
                })}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="gap-2 border-t border-[#1E293B] bg-transparent px-0 pt-3 pb-0">
              <DialogClose
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-md border-[#1E293B] bg-[#0B1116] text-xs"
                  />
                }
              >
                {t("deleteDialog.cancel")}
              </DialogClose>
              <Button
                type="button"
                size="sm"
                disabled={deletingPlayer}
                onClick={handleConfirmDeletePlayer}
                className="h-8 gap-1.5 rounded-md bg-[#EF4444] text-xs font-semibold text-white hover:bg-[#DC2626]"
              >
                <Trash2 className="size-3.5" />
                {deletingPlayer
                  ? t("deleteDialog.deleting")
                  : t("deleteDialog.confirm")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppShell>
  );
}
