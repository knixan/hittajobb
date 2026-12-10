-- E-postverifiering krävs från och med nu för nya konton (requireEmailVerification
-- i src/lib/auth.ts). Konton som fanns innan räknas som verifierade, så att
-- ingen låses ute. Ändrar bara fältet emailVerified; inget raderas och
-- schemat är oförändrat.
UPDATE "user" SET "emailVerified" = true WHERE "emailVerified" = false;
