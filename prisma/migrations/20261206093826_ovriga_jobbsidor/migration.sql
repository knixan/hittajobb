-- CreateTable
CREATE TABLE "job_site_link" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "job_site_link_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "job_site_link_userId_createdAt_idx" ON "job_site_link"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "job_site_link" ADD CONSTRAINT "job_site_link_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
