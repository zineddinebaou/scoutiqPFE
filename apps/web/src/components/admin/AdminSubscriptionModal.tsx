"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { CreditCard, Save, X } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiClient, ApiError } from "@/lib/api-client";
import type { AdminWorkspaceItem } from "@/types/admin";
import type { PlanTier, SubscriptionStatus } from "@/types/billing";

interface AdminSubscriptionModalProps {
  workspace: AdminWorkspaceItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated: () => void;
}

const PLAN_TIERS: PlanTier[] = [
  "SCOUT",
  "AGENT",
  "CLUB_STARTER",
  "CLUB_PRO",
  "CLUB_ENTERPRISE",
];

const SUBSCRIPTION_STATUSES: SubscriptionStatus[] = [
  "ACTIVE",
  "PENDING",
  "PAST_DUE",
  "SUSPENDED",
  "CANCELLED",
  "EXPIRED",
];

function toDateInputValue(iso?: string | null): string {
  if (!iso) {
    const nextYear = new Date();
    nextYear.setUTCFullYear(nextYear.getUTCFullYear() + 1);
    return nextYear.toISOString().slice(0, 10);
  }
  return iso.slice(0, 10);
}

export function AdminSubscriptionModal({
  workspace,
  open,
  onOpenChange,
  onUpdated,
}: AdminSubscriptionModalProps) {
  const t = useTranslations("Admin");
  const tBilling = useTranslations("Billing");

  const [planCode, setPlanCode] = React.useState<PlanTier>(
    workspace?.subscription?.planCode ?? "CLUB_STARTER"
  );
  const [status, setStatus] = React.useState<SubscriptionStatus>(
    workspace?.subscription?.status ?? "ACTIVE"
  );
  const [expiresAt, setExpiresAt] = React.useState(() =>
    toDateInputValue(workspace?.subscription?.expiresAt)
  );
  const [paymentStatus, setPaymentStatus] = React.useState(
    workspace?.subscription?.paymentStatus ?? "PAID"
  );
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace || saving) return;

    setSaving(true);
    setError(null);
    try {
      await apiClient.patch(`/admin/workspaces/${workspace.id}/subscription`, {
        planCode,
        status,
        expiresAt: expiresAt
          ? new Date(`${expiresAt}T23:59:59Z`).toISOString()
          : undefined,
        paymentStatus: paymentStatus.trim() || undefined,
      });
      onUpdated();
      onOpenChange(false);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) return;
      setError(
        err instanceof Error ? err.message : t("subscriptionModal.error")
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="border border-slate-200 bg-white text-slate-900 shadow-xl dark:border-border-elevated dark:bg-[#111921] dark:text-card-foreground sm:max-w-md"
      >
        <DialogHeader>
          <div className="flex items-start justify-between gap-3">
            <div>
              <DialogTitle className="flex items-center gap-2 text-base font-semibold text-foreground">
                <CreditCard className="size-4 text-[#10B981]" />
                {t("subscriptionModal.title")}
              </DialogTitle>
              <DialogDescription className="mt-1 text-xs text-muted-foreground">
                {workspace?.name ?? ""}
              </DialogDescription>
            </div>
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("subscriptionModal.cancel")}
                />
              }
            >
              <X className="size-4" />
            </DialogClose>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="admin-sub-plan" className="text-xs">
              {t("subscriptionModal.planLabel")}
            </Label>
            <Select
              value={planCode}
              onValueChange={(v) => setPlanCode(v as PlanTier)}
            >
              <SelectTrigger
                id="admin-sub-plan"
                className="h-9 w-full rounded-md border-[#1E293B] bg-[#0B1116] text-xs text-foreground"
              >
                <SelectValue>{planCode}</SelectValue>
              </SelectTrigger>
              <SelectContent className="border border-border-elevated bg-popover text-popover-foreground">
                {PLAN_TIERS.map((tier) => (
                  <SelectItem key={tier} value={tier} className="text-xs">
                    {tier}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="admin-sub-status" className="text-xs">
              {t("subscriptionModal.statusLabel")}
            </Label>
            <Select
              value={status}
              onValueChange={(v) => setStatus(v as SubscriptionStatus)}
            >
              <SelectTrigger
                id="admin-sub-status"
                className="h-9 w-full rounded-md border-[#1E293B] bg-[#0B1116] text-xs text-foreground"
              >
                <SelectValue>{tBilling(`statuses.${status}`)}</SelectValue>
              </SelectTrigger>
              <SelectContent className="border border-border-elevated bg-popover text-popover-foreground">
                {SUBSCRIPTION_STATUSES.map((st) => (
                  <SelectItem key={st} value={st} className="text-xs">
                    {tBilling(`statuses.${st}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="admin-sub-expires" className="text-xs">
                {t("subscriptionModal.expiresAtLabel")}
              </Label>
              <Input
                id="admin-sub-expires"
                type="date"
                required
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="h-9 rounded-md border-[#1E293B] bg-[#0B1116] font-mono text-xs text-foreground"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-sub-payment" className="text-xs">
                {t("subscriptionModal.paymentStatusLabel")}
              </Label>
              <Input
                id="admin-sub-payment"
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value)}
                className="h-9 rounded-md border-[#1E293B] bg-[#0B1116] font-mono text-xs text-foreground"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-md border border-[#EF4444]/35 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#EF4444]">
              {error}
            </p>
          )}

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
              {t("subscriptionModal.cancel")}
            </DialogClose>
            <Button
              type="submit"
              size="sm"
              disabled={saving}
              className="h-8 gap-1.5 rounded-md bg-[#10B981] text-xs font-semibold text-[#06281E] hover:bg-[#059669]"
            >
              <Save className="size-3.5" />
              {saving
                ? t("subscriptionModal.saving")
                : t("subscriptionModal.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
