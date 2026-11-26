"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Binoculars, Plus } from "lucide-react";
import { LogMatchObservationDialog } from "@/components/match-logs/LogMatchObservationDialog";
import { MatchLogCard } from "@/components/match-logs/MatchLogCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { apiClient, ApiError } from "@/lib/api-client";
import type { WorkspaceRole } from "@/lib/auth-storage";
import type { PlayerProfile } from "@/types/players";
import type { MatchScoutingLogItem } from "@/types/scouting";

interface PlayerMatchLogsSectionProps {
  player: PlayerProfile;
  matchLogs: MatchScoutingLogItem[];
  onMatchLogCreated: (created: MatchScoutingLogItem) => void;
  onMatchLogDeleted: (id: string) => void;
}

const MANAGEMENT_ROLES: readonly WorkspaceRole[] = [
  "CLUB_ADMIN",
  "SPORTING_DIRECTOR",
  "HEAD_SCOUT",
];

export function PlayerMatchLogsSection({
  player,
  matchLogs,
  onMatchLogCreated,
  onMatchLogDeleted,
}: PlayerMatchLogsSectionProps) {
  const t = useTranslations("MatchLogs");
  const { user, activeWorkspace } = useAuth();

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);

  const role = activeWorkspace?.role ?? "VIEWER";
  const canCreate = role !== "VIEWER";
  const isManagement = MANAGEMENT_ROLES.includes(role);

  const handleDelete = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    setDeleteError(null);
    try {
      await apiClient.delete(`/scouting/match-logs/${encodeURIComponent(id)}`);
      onMatchLogDeleted(id);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) return;
      setDeleteError(
        err instanceof Error ? err.message : t("card.deleteError")
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-5">
      <div className="flex flex-col gap-3 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Binoculars className="size-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">
              {t("profilePanel.title")}
            </h2>
            <Badge
              variant="outline"
              className="border-border bg-secondary px-1.5 py-0 font-mono text-[10px] tabular-nums"
            >
              {t("profilePanel.countBadge", { count: matchLogs.length })}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {t("profilePanel.subtitle")}
          </p>
        </div>

        {canCreate && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setDialogOpen(true)}
            className="h-8 gap-1.5 self-start rounded-md border-[#1E293B] bg-[#151E2E] px-3 text-xs font-medium text-foreground hover:border-[#334155] sm:self-auto"
          >
            <Plus className="size-3.5 text-primary" />
            {t("quickLogButton")}
          </Button>
        )}
      </div>

      <LogMatchObservationDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        fixedPlayer={{
          id: player.id,
          fullName: player.fullName,
          primaryPosition: player.primaryPosition,
          clubName: player.currentClub?.name ?? null,
        }}
        onCreated={onMatchLogCreated}
      />

      {deleteError && (
        <p className="rounded-md border border-[#EF4444]/35 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#EF4444]">
          {deleteError}
        </p>
      )}

      {matchLogs.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-[#1E293B] bg-[#090D16] px-6 py-10 text-center">
          <Binoculars className="mb-2.5 size-7 text-muted-foreground/60" />
          <p className="text-sm font-medium text-foreground">
            {t("profilePanel.emptyTitle", { name: player.fullName })}
          </p>
          <p className="mt-1 max-w-md text-xs text-muted-foreground">
            {t("profilePanel.emptyDescription")}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {matchLogs.map((log) => (
            <MatchLogCard
              key={log.id}
              log={log}
              canDelete={isManagement || log.scoutUserId === user?.id}
              deleting={deletingId === log.id}
              onDelete={handleDelete}
              showPlayerLink={false}
            />
          ))}
        </div>
      )}
    </section>
  );
}
