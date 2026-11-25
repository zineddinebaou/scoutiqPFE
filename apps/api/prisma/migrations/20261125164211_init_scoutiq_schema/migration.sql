-- CreateEnum
CREATE TYPE "WorkspaceRole" AS ENUM ('CLUB_ADMIN', 'SPORTING_DIRECTOR', 'HEAD_SCOUT', 'SCOUT', 'ANALYST', 'VIEWER');

-- CreateEnum
CREATE TYPE "PreferredFoot" AS ENUM ('LEFT', 'RIGHT', 'BOTH');

-- CreateEnum
CREATE TYPE "RecommendationType" AS ENUM ('WATCH', 'SHORTLIST', 'RECOMMEND', 'REJECT');

-- CreateEnum
CREATE TYPE "PipelineStage" AS ENUM ('IDENTIFIED', 'INITIAL_REVIEW', 'SCOUTING', 'SHORTLISTED', 'CONTACT', 'NEGOTIATION', 'SIGNED', 'REJECTED');

-- CreateEnum
CREATE TYPE "PriorityLevel" AS ENUM ('HIGH', 'MEDIUM', 'LOW');

-- CreateEnum
CREATE TYPE "AssignmentStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "preferredLocale" TEXT NOT NULL DEFAULT 'en',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Workspace" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "country" TEXT,
    "isSynthetic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Workspace_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkspaceMember" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "WorkspaceRole" NOT NULL DEFAULT 'SCOUT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WorkspaceMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Competition" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "shortName" TEXT,
    "country" TEXT NOT NULL,
    "tier" INTEGER,
    "dataSource" TEXT,
    "isSynthetic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Competition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Season" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "startYear" INTEGER NOT NULL,
    "endYear" INTEGER NOT NULL,
    "isCurrent" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Season_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Club" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "shortName" TEXT,
    "country" TEXT NOT NULL,
    "competitionId" TEXT,
    "dataSource" TEXT,
    "isSynthetic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Club_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Player" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "dateOfBirth" TIMESTAMP(3),
    "nationality" TEXT NOT NULL,
    "primaryPosition" TEXT NOT NULL,
    "secondaryPositions" TEXT[],
    "heightCm" INTEGER,
    "preferredFoot" "PreferredFoot",
    "currentClubId" TEXT,
    "marketValueEur" INTEGER,
    "contractExpiresAt" TIMESTAMP(3),
    "imageUrl" TEXT,
    "dataSource" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "isSynthetic" BOOLEAN NOT NULL DEFAULT false,
    "dataConfidence" DOUBLE PRECISION,
    "dataUpdatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Player_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlayerSeasonStat" (
    "id" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "seasonId" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "competitionId" TEXT NOT NULL,
    "appearances" INTEGER,
    "starts" INTEGER,
    "minutesPlayed" INTEGER,
    "goals" INTEGER,
    "assists" INTEGER,
    "expectedGoals" DOUBLE PRECISION,
    "expectedAssists" DOUBLE PRECISION,
    "progressivePasses" INTEGER,
    "progressiveCarries" INTEGER,
    "pressures" INTEGER,
    "interceptions" INTEGER,
    "tacklesWon" INTEGER,
    "aerialDuelsWon" INTEGER,
    "aerialDuelsTotal" INTEGER,
    "per90Metrics" JSONB,
    "percentiles" JSONB,
    "scoutIqRating" DOUBLE PRECISION,
    "sampleSizeSufficient" BOOLEAN NOT NULL DEFAULT false,
    "dataSource" TEXT NOT NULL,
    "dataConfidence" DOUBLE PRECISION,
    "isSynthetic" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlayerSeasonStat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Shortlist" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "priority" "PriorityLevel" NOT NULL DEFAULT 'MEDIUM',
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Shortlist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShortlistPlayer" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "shortlistId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "priority" "PriorityLevel" NOT NULL DEFAULT 'MEDIUM',
    "notes" TEXT,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShortlistPlayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScoutAssignment" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "assignedScoutId" TEXT NOT NULL,
    "assignedById" TEXT NOT NULL,
    "priority" "PriorityLevel" NOT NULL DEFAULT 'MEDIUM',
    "status" "AssignmentStatus" NOT NULL DEFAULT 'PENDING',
    "deadline" TIMESTAMP(3),
    "instructions" TEXT,
    "notes" TEXT,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ScoutAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScoutingReport" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "assignmentId" TEXT,
    "matchContext" TEXT,
    "matchDate" TIMESTAMP(3),
    "minutesObserved" INTEGER,
    "technicalRating" DOUBLE PRECISION,
    "tacticalRating" DOUBLE PRECISION,
    "physicalRating" DOUBLE PRECISION,
    "mentalRating" DOUBLE PRECISION,
    "overallRating" DOUBLE PRECISION NOT NULL,
    "strengths" TEXT,
    "weaknesses" TEXT,
    "summary" TEXT,
    "recommendation" "RecommendationType" NOT NULL,
    "isApproved" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ScoutingReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PipelineEntry" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "stage" "PipelineStage" NOT NULL DEFAULT 'IDENTIFIED',
    "priority" "PriorityLevel" NOT NULL DEFAULT 'MEDIUM',
    "assignedScoutId" TEXT,
    "notes" TEXT,
    "stageUpdatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PipelineEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Workspace_slug_key" ON "Workspace"("slug");

-- CreateIndex
CREATE INDEX "WorkspaceMember_workspaceId_idx" ON "WorkspaceMember"("workspaceId");

-- CreateIndex
CREATE INDEX "WorkspaceMember_userId_idx" ON "WorkspaceMember"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "WorkspaceMember_workspaceId_userId_key" ON "WorkspaceMember"("workspaceId", "userId");

-- CreateIndex
CREATE INDEX "Competition_country_idx" ON "Competition"("country");

-- CreateIndex
CREATE UNIQUE INDEX "Season_label_key" ON "Season"("label");

-- CreateIndex
CREATE INDEX "Club_competitionId_idx" ON "Club"("competitionId");

-- CreateIndex
CREATE INDEX "Club_name_idx" ON "Club"("name");

-- CreateIndex
CREATE INDEX "Player_fullName_idx" ON "Player"("fullName");

-- CreateIndex
CREATE INDEX "Player_primaryPosition_idx" ON "Player"("primaryPosition");

-- CreateIndex
CREATE INDEX "Player_nationality_idx" ON "Player"("nationality");

-- CreateIndex
CREATE INDEX "Player_currentClubId_idx" ON "Player"("currentClubId");

-- CreateIndex
CREATE INDEX "PlayerSeasonStat_playerId_idx" ON "PlayerSeasonStat"("playerId");

-- CreateIndex
CREATE INDEX "PlayerSeasonStat_seasonId_idx" ON "PlayerSeasonStat"("seasonId");

-- CreateIndex
CREATE INDEX "PlayerSeasonStat_competitionId_idx" ON "PlayerSeasonStat"("competitionId");

-- CreateIndex
CREATE INDEX "PlayerSeasonStat_clubId_idx" ON "PlayerSeasonStat"("clubId");

-- CreateIndex
CREATE UNIQUE INDEX "PlayerSeasonStat_playerId_seasonId_clubId_competitionId_key" ON "PlayerSeasonStat"("playerId", "seasonId", "clubId", "competitionId");

-- CreateIndex
CREATE INDEX "Shortlist_workspaceId_idx" ON "Shortlist"("workspaceId");

-- CreateIndex
CREATE INDEX "Shortlist_workspaceId_priority_idx" ON "Shortlist"("workspaceId", "priority");

-- CreateIndex
CREATE INDEX "ShortlistPlayer_workspaceId_idx" ON "ShortlistPlayer"("workspaceId");

-- CreateIndex
CREATE INDEX "ShortlistPlayer_workspaceId_shortlistId_idx" ON "ShortlistPlayer"("workspaceId", "shortlistId");

-- CreateIndex
CREATE INDEX "ShortlistPlayer_playerId_idx" ON "ShortlistPlayer"("playerId");

-- CreateIndex
CREATE UNIQUE INDEX "ShortlistPlayer_shortlistId_playerId_key" ON "ShortlistPlayer"("shortlistId", "playerId");

-- CreateIndex
CREATE INDEX "ScoutAssignment_workspaceId_idx" ON "ScoutAssignment"("workspaceId");

-- CreateIndex
CREATE INDEX "ScoutAssignment_workspaceId_status_idx" ON "ScoutAssignment"("workspaceId", "status");

-- CreateIndex
CREATE INDEX "ScoutAssignment_workspaceId_assignedScoutId_idx" ON "ScoutAssignment"("workspaceId", "assignedScoutId");

-- CreateIndex
CREATE INDEX "ScoutAssignment_playerId_idx" ON "ScoutAssignment"("playerId");

-- CreateIndex
CREATE INDEX "ScoutingReport_workspaceId_idx" ON "ScoutingReport"("workspaceId");

-- CreateIndex
CREATE INDEX "ScoutingReport_workspaceId_playerId_idx" ON "ScoutingReport"("workspaceId", "playerId");

-- CreateIndex
CREATE INDEX "ScoutingReport_workspaceId_authorId_idx" ON "ScoutingReport"("workspaceId", "authorId");

-- CreateIndex
CREATE INDEX "PipelineEntry_workspaceId_idx" ON "PipelineEntry"("workspaceId");

-- CreateIndex
CREATE INDEX "PipelineEntry_workspaceId_stage_idx" ON "PipelineEntry"("workspaceId", "stage");

-- CreateIndex
CREATE INDEX "PipelineEntry_playerId_idx" ON "PipelineEntry"("playerId");

-- CreateIndex
CREATE UNIQUE INDEX "PipelineEntry_workspaceId_playerId_key" ON "PipelineEntry"("workspaceId", "playerId");

-- AddForeignKey
ALTER TABLE "WorkspaceMember" ADD CONSTRAINT "WorkspaceMember_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceMember" ADD CONSTRAINT "WorkspaceMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Club" ADD CONSTRAINT "Club_competitionId_fkey" FOREIGN KEY ("competitionId") REFERENCES "Competition"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Player" ADD CONSTRAINT "Player_currentClubId_fkey" FOREIGN KEY ("currentClubId") REFERENCES "Club"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerSeasonStat" ADD CONSTRAINT "PlayerSeasonStat_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerSeasonStat" ADD CONSTRAINT "PlayerSeasonStat_seasonId_fkey" FOREIGN KEY ("seasonId") REFERENCES "Season"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerSeasonStat" ADD CONSTRAINT "PlayerSeasonStat_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlayerSeasonStat" ADD CONSTRAINT "PlayerSeasonStat_competitionId_fkey" FOREIGN KEY ("competitionId") REFERENCES "Competition"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Shortlist" ADD CONSTRAINT "Shortlist_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Shortlist" ADD CONSTRAINT "Shortlist_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShortlistPlayer" ADD CONSTRAINT "ShortlistPlayer_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShortlistPlayer" ADD CONSTRAINT "ShortlistPlayer_shortlistId_fkey" FOREIGN KEY ("shortlistId") REFERENCES "Shortlist"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShortlistPlayer" ADD CONSTRAINT "ShortlistPlayer_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoutAssignment" ADD CONSTRAINT "ScoutAssignment_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoutAssignment" ADD CONSTRAINT "ScoutAssignment_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoutAssignment" ADD CONSTRAINT "ScoutAssignment_assignedScoutId_fkey" FOREIGN KEY ("assignedScoutId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoutAssignment" ADD CONSTRAINT "ScoutAssignment_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoutingReport" ADD CONSTRAINT "ScoutingReport_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoutingReport" ADD CONSTRAINT "ScoutingReport_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoutingReport" ADD CONSTRAINT "ScoutingReport_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoutingReport" ADD CONSTRAINT "ScoutingReport_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "ScoutAssignment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PipelineEntry" ADD CONSTRAINT "PipelineEntry_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PipelineEntry" ADD CONSTRAINT "PipelineEntry_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PipelineEntry" ADD CONSTRAINT "PipelineEntry_assignedScoutId_fkey" FOREIGN KEY ("assignedScoutId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
