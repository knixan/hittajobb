-- Jobbkortet visar bara skäl som säger något (#40). Synken sparar inte längre
-- källans standardtext när inga roller eller nyckelord matchade, så de gamla
-- standardskälen töms. AI-rankade matchningar rörs inte.
UPDATE "JobMatch"
SET "reasons" = '{}'
WHERE "relevanceScore" IS NULL
  AND array_length("reasons", 1) = 1
  AND "reasons"[1] IN (
    'Hämtad från profilens sökfråga och plats.',
    'Hämtad från Platsbanken via profilens roller och plats.',
    'Hämtad från ITjobb.se via profilens kategori och plats.',
    'Matchade Teamtailor-profilens roller, nyckelord och plats.',
    'Matchade profilens roller, nyckelord och plats hos ett konsultbolag.',
    'Hämtad direkt från en kommunal jobbsida.',
    'Matchade profilens roller, nyckelord och plats hos Sogeti eller Capgemini.'
  );
