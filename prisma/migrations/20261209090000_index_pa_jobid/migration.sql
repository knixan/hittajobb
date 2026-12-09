-- Index på jobId i tabellerna som pekar på Job. Utan dem söker Postgres
-- igenom hela JobMatch och job_application för varje annons som städningen
-- raderar (ON DELETE CASCADE / SET NULL). Med 128 000 matchningar tog
-- 15 000 raderade annonser 64 s utan index och 0,1 s med (stresstest 2026-12-09).
-- Bara nya index; inget befintligt ändras eller raderas.

-- CreateIndex
CREATE INDEX "JobMatch_jobId_idx" ON "JobMatch"("jobId");

-- CreateIndex
CREATE INDEX "job_application_jobId_idx" ON "job_application"("jobId");
