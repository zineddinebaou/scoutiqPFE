-- CreateEnum
CREATE TYPE "MatchVenue" AS ENUM ('HOME', 'AWAY', 'NEUTRAL');

-- CreateEnum
CREATE TYPE "ScoutingMode" AS ENUM ('LIVE_STADIUM', 'VIDEO_ANALYSIS');

-- CreateTable
CREATE TABLE "MatchScoutingLog" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "scoutUserId" TEXT NOT NULL,
    "opponent" TEXT NOT NULL,
    "competition" TEXT NOT NULL,
    "matchDate" TIMESTAMP(3) NOT NULL,
    "venue" "MatchVenue" NOT NULL DEFAULT 'HOME',
    "scoutingMode" "ScoutingMode" NOT NULL DEFAULT 'LIVE_STADIUM',
    "minutesPlayed" INTEGER NOT NULL,
    "startedMatch" BOOLEAN NOT NULL DEFAULT true,
    "matchRating" DOUBLE PRECISION NOT NULL,
    "tacticalNotes" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MatchScoutingLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MatchScoutingLog_workspaceId_matchDate_idx" ON "MatchScoutingLog"("workspaceId", "matchDate");

-- CreateIndex
CREATE INDEX "MatchScoutingLog_workspaceId_playerId_idx" ON "MatchScoutingLog"("workspaceId", "playerId");

-- AddForeignKey
ALTER TABLE "MatchScoutingLog" ADD CONSTRAINT "MatchScoutingLog_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchScoutingLog" ADD CONSTRAINT "MatchScoutingLog_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchScoutingLog" ADD CONSTRAINT "MatchScoutingLog_scoutUserId_fkey" FOREIGN KEY ("scoutUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
