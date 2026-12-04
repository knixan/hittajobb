-- AlterTable
ALTER TABLE "SearchProfile" ADD COLUMN     "excludedTerms" TEXT[],
ADD COLUMN     "maxExperienceYears" INTEGER,
ADD COLUMN     "roles" TEXT[],
ADD COLUMN     "workplaceTypes" "WorkplaceType"[];
