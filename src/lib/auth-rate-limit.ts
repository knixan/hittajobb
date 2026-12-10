/**
 * Spärrar för better-auths endpoints, per IP-adress och sökväg.
 *
 * Räknarna lagras i databasen (tabellen rateLimit). Minnet duger inte på
 * Vercel: varje serverinstans har eget minne, så en angripare som träffar
 * olika instanser skulle aldrig spärras.
 *
 * better-auths standard för /sign-in och /sign-up är 3 anrop per 10 sekunder,
 * alltså 18 i minuten. Reglerna här är strängare. De räknar alla anrop, även
 * lyckade, så gränserna är satta så att en vanlig användare aldrig når dem.
 */
export const authRateLimitRules = {
  // Lösenordsgissning: högst 5 inloggningsförsök per minut.
  "/sign-in/email": { window: 60, max: 5 },
  // Massregistrering. Generöst nog för ett skolnätverk bakom samma IP.
  "/sign-up/email": { window: 60 * 60, max: 10 },
  // Varje anrop skickar ett mejl.
  "/request-password-reset": { window: 60 * 60, max: 5 },
  // Appen anropar den inte själv, men endpointen är öppen och skickar mejl.
  "/send-verification-email": { window: 60 * 60, max: 5 },
  "/reset-password": { window: 10 * 60, max: 10 },
  // Kräver nuvarande lösenord, så de går också att gissa med. Appen anropar
  // dem från server actions (auth.api), som better-auths spärr inte når.
  // Där används samma värden per användare (src/data/user-rate-limit.ts).
  "/change-password": { window: 10 * 60, max: 5 },
  "/delete-user": { window: 10 * 60, max: 5 },
} as const satisfies Record<string, { window: number; max: number }>;

/**
 * Försök att spara en Gemini-nyckel per användare och timme. Varje försök
 * frågar Google om nyckeln fungerar, så utan gräns kunde servern användas för
 * att pröva stulna nycklar. Tio räcker gott för den som skriver fel några gånger.
 */
export const GEMINI_KEY_SAVE_LIMIT = { window: 60 * 60, max: 10 } as const;

/** Standard för övriga endpoints (samma som better-auths). */
export const AUTH_RATE_LIMIT_DEFAULT = { window: 10, max: 100 } as const;
