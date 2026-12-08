import { z } from "zod";

/**
 * En hel webbadress med http(s) och ett riktigt domännamn, så att t.ex.
 * javascript:-länkar aldrig hamnar i en href.
 */
export const httpUrlSchema = z.url({
  protocol: /^https?$/,
  hostname: z.regexes.domain,
  error: "Ange en hel webbadress som börjar med https://",
});
