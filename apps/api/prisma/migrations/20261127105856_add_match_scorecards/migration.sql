-- CreateTable
CREATE TABLE "MatchScorecard" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "matchTitle" TEXT NOT NULL,
    "opponent" TEXT NOT NULL,
    "matchDate" TIMESTAMP(3) NOT NULL,
    "minutesObserved" INTEGER NOT NULL,
    "technicalRating" DOUBLE PRECISION NOT NULL,
    "tacticalRating" DOUBLE PRECISION NOT NULL,
    "physicalRating" DOUBLE PRECISION NOT NULL,
    "mentalRating" DOUBLE PRECISION NOT NULL,
    "overallRating" DOUBLE PRECISION NOT NULL,
    "strengths" TEXT NOT NULL,
    "weaknesses" TEXT NOT NULL,
    "verdict" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MatchScorecard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TacticalLineup" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "formation" TEXT NOT NULL,
    "slots" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TacticalLineup_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MatchScorecard_workspaceId_createdAt_idx" ON "MatchScorecard"("workspaceId", "createdAt");

-- CreateIndex
CREATE INDEX "MatchScorecard_workspaceId_playerId_idx" ON "MatchScorecard"("workspaceId", "playerId");

-- CreateIndex
CREATE INDEX "TacticalLineup_workspaceId_updatedAt_idx" ON "TacticalLineup"("workspaceId", "updatedAt");

-- AddForeignKey
ALTER TABLE "MatchScorecard" ADD CONSTRAINT "MatchScorecard_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchScorecard" ADD CONSTRAINT "MatchScorecard_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchScorecard" ADD CONSTRAINT "MatchScorecard_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TacticalLineup" ADD CONSTRAINT "TacticalLineup_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TacticalLineup" ADD CONSTRAINT "TacticalLineup_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
