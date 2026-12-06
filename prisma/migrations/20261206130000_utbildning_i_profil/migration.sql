-- Frivilligt fält för utbildning i Min profil. Används i personliga brev.

-- AlterTable
ALTER TABLE "user_profile" ADD COLUMN     "education" TEXT NOT NULL DEFAULT '';
