-- Sökta jobb: användarens ansökningar, både markerade Sökt i appen och
-- tillagda själv. Bara nya tabeller; inget befintligt ändras eller raderas.

-- CreateTable
CREATE TABLE "job_application" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "jobId" TEXT,
    "fromApp" BOOLEAN NOT NULL DEFAULT false,
    "title" TEXT NOT NULL,
    "company" TEXT NOT NULL,
    "location" TEXT,
    "url" TEXT,
    "status" TEXT,
    "notes" TEXT,
    "appliedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "job_application_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "job_application_userId_appliedAt_idx" ON "job_application"("userId", "appliedAt");

-- CreateIndex
CREATE UNIQUE INDEX "job_application_userId_jobId_key" ON "job_application"("userId", "jobId");

-- AddForeignKey
ALTER TABLE "job_application" ADD CONSTRAINT "job_application_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_application" ADD CONSTRAINT "job_application_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "Job"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Fyll i ansökningar för jobb som redan är markerade Sökt. En per användare
-- och annons, även om flera sökprofiler har samma annons. Datumet är när
-- statusen senast ändrades, det bästa som finns.
INSERT INTO "job_application" (
    "id", "userId", "jobId", "fromApp", "title", "company", "location", "url",
    "appliedAt", "createdAt", "updatedAt"
)
SELECT
    gen_random_uuid()::text,
    sp."userId",
    j."id",
    true,
    j."title",
    j."company",
    j."location",
    j."url",
    MIN(jm."updatedAt"),
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "JobMatch" jm
JOIN "SearchProfile" sp ON sp."id" = jm."searchProfileId"
JOIN "Job" j ON j."id" = jm."jobId"
WHERE jm."progress" = 'APPLIED'
GROUP BY sp."userId", j."id", j."title", j."company", j."location", j."url";
