-- AlterTable
ALTER TABLE "Player" ADD COLUMN     "workspaceId" TEXT;

-- CreateIndex
CREATE INDEX "Player_workspaceId_idx" ON "Player"("workspaceId");

-- AddForeignKey
ALTER TABLE "Player" ADD CONSTRAINT "Player_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
