-- AlterTable
ALTER TABLE "JobMatch" ADD COLUMN     "keywordScore" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "SearchProfile" ADD COLUMN     "lastSyncedAt" TIMESTAMP(3);
