-- AI-klassificeringens fält flyttas från det delade jobbet till matchningen,
-- så att en användares AI-svar aldrig syns hos en annan användare.

-- AlterTable
ALTER TABLE "JobMatch" ADD COLUMN     "workplaceType" "WorkplaceType",
ADD COLUMN     "seniority" TEXT,
ADD COLUMN     "techStack" TEXT[];

-- Kopiera befintliga AI-värden till matchningar som har AI-rankats.
-- Arbetsform kopieras inte: det går inte att avgöra om värdet kom från källan.
UPDATE "JobMatch" AS m
SET "seniority" = j."seniority",
    "techStack" = j."techStack"
FROM "Job" AS j
WHERE m."jobId" = j."id"
  AND m."relevanceScore" IS NOT NULL;

-- AlterTable
ALTER TABLE "Job" DROP COLUMN "seniority",
DROP COLUMN "techStack";
