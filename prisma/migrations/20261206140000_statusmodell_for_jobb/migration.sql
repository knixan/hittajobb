-- En statusmodell för jobb (#39).
-- Filtrets uteslutning får ett eget fält, så att DISMISSED bara betyder
-- användarens "Inte aktuellt". Stjärnan slås ihop med Intressant.

-- AlterTable
ALTER TABLE "JobMatch" ADD COLUMN "filterExcluded" BOOLEAN NOT NULL DEFAULT false;

-- Tidigare satte bara synken DISMISSED (filtret), aldrig användaren.
UPDATE "JobMatch"
SET "filterExcluded" = true, "progress" = 'UNREAD'
WHERE "progress" = 'DISMISSED';

-- Stjärnmärkta jobb blir intressanta, utom de som redan är sökta.
UPDATE "JobMatch"
SET "progress" = 'INTERESTED'
WHERE "starred" = true AND "progress" IN ('UNREAD', 'READ');

-- AlterTable
ALTER TABLE "JobMatch" DROP COLUMN "starred";
