-- Städning av gamla jobb och AI-anropsloggen (#53, #56).
--
-- Job.raw: källans hela svar lästes aldrig av appen och kan innehålla
-- kontaktpersoner (Platsbanken). Tas bort av dataminimeringsskäl.
ALTER TABLE "Job" DROP COLUMN "raw";

-- JobSource.enabled: sattes alltid till true och lästes aldrig.
ALTER TABLE "JobSource" DROP COLUMN "enabled";

-- ai_request.jobId: behövs inte för rate limit och visade vilka jobb
-- användaren tittat på med AI.
ALTER TABLE "ai_request" DROP COLUMN "jobId";

-- Index för städningen i cron.
CREATE INDEX "Job_lastSeenAt_idx" ON "Job"("lastSeenAt");
CREATE INDEX "ai_request_createdAt_idx" ON "ai_request"("createdAt");
