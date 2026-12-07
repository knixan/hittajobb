-- Spärr för knappen Hämta jobb (#52): när användaren senast bad om en
-- hämtning, oavsett om den lyckades.
ALTER TABLE "SearchProfile" ADD COLUMN "lastSyncRequestedAt" TIMESTAMP(3);
