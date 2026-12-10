/** Sidan som verifieringslänken leder till, med eller utan ?error=. */
export const VERIFY_EMAIL_PATH = "/verify-email";

/**
 * Pekar verifieringslänken till /verify-email. better-auth använder annars
 * formulärets callbackURL eller "/", och på startsidan syns inget fel om
 * länken gått ut. Formulären skickar ingen callbackURL, eftersom klienten då
 * laddar om sidan efter en lyckad inloggning.
 */
export function withVerifyEmailCallback(url: string): string {
  const link = new URL(url);
  link.searchParams.set("callbackURL", VERIFY_EMAIL_PATH);
  return link.toString();
}

export type VerifyEmailError = "expired" | "invalid";

/** better-auths felkod i ?error= till det sidan visar. */
export function verifyEmailError(
  error: string | string[] | undefined,
): VerifyEmailError | null {
  if (!error) return null;
  const code = Array.isArray(error) ? error[0] : error;
  return code === "TOKEN_EXPIRED" ? "expired" : "invalid";
}
