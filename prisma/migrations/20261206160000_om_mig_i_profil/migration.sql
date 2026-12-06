-- Frivilligt fält för en kort presentation (Om mig). Används i personliga brev.

-- AlterTable
ALTER TABLE "user_profile" ADD COLUMN     "about" TEXT NOT NULL DEFAULT '';
