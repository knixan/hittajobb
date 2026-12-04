type AuthError = {
  code?: string | null;
  status?: number | null;
};

/**
 * Översätter better-auths fel till svenska. better-auths egna meddelanden är
 * på engelska och visas aldrig direkt.
 */
export function authErrorMessage(
  error: AuthError,
  mode: "sign-in" | "sign-up",
): string {
  const code = error.code ?? "";

  if (error.status === 429) {
    return "För många försök. Vänta en stund och försök igen.";
  }
  if (code.includes("INVALID_EMAIL_OR_PASSWORD")) {
    return "Fel e-post eller lösenord.";
  }
  if (code.includes("ALREADY_EXISTS")) {
    return "Det finns redan ett konto med den e-postadressen. Logga in i stället.";
  }
  if (code.includes("PASSWORD_TOO_SHORT")) {
    return "Lösenordet är för kort. Använd minst 8 tecken.";
  }
  if (code.includes("PASSWORD_TOO_LONG")) {
    return "Lösenordet är för långt.";
  }
  if (code.includes("INVALID_EMAIL")) {
    return "Ange en giltig e-postadress.";
  }

  return mode === "sign-up"
    ? "Kontot kunde inte skapas. Försök igen."
    : "Inloggningen misslyckades. Försök igen.";
}
