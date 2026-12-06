-- Frivilligt fält för egna projekt i Om mig. Används i personliga brev.

-- AlterTable
ALTER TABLE "user_profile" ADD COLUMN     "projects" TEXT NOT NULL DEFAULT '';
