import { z } from "zod";

export const signInSchema = z.object({
  email: z.email("Ange en giltig e-postadress."),
  password: z.string().min(8, "Lösenordet måste ha minst 8 tecken."),
});

/** Längsta namn vid registrering. */
export const MAX_USER_NAME_LENGTH = 80;

// Webbadress (https://, www., falsk-bank.se) eller e-postadress. Namnet står
// i mejlen vi skickar, även till en adress som någon annan har angett.
const LINK_PATTERN = /:\/\/|www\.|@|[\p{L}\d-]\.\p{L}{2,}/iu;

export const userNameSchema = z
  .string()
  .trim()
  .min(2, "Ange ditt namn.")
  .max(
    MAX_USER_NAME_LENGTH,
    `Namnet får vara högst ${MAX_USER_NAME_LENGTH} tecken.`,
  )
  .refine(
    (name) => !LINK_PATTERN.test(name),
    "Namnet får inte innehålla webbadresser eller e-postadresser.",
  );

/**
 * Serverns kontroll av ett nytt konto (better-auths user.validateUserInfo).
 * Formuläret kontrollerar samma sak, men better-auths endpoint går att anropa
 * direkt. Utan den här kunde vem som helst registrera en annans e-postadress
 * med en länk som namn, och få den skickad i verifieringsmejlet från oss.
 */
export function validateNewUser(user: { name?: unknown }) {
  return userNameSchema.safeParse(user.name).success
    ? undefined
    : { error: "INVALID_NAME" };
}

export const signUpSchema = signInSchema
  .extend({
    name: userNameSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Lösenorden matchar inte.",
    path: ["confirmPassword"],
  });

export const geminiKeySchema = z.object({
  apiKey: z
    .string()
    .trim()
    .min(20, "API-nyckeln verkar vara för kort.")
    .max(500, "API-nyckeln verkar vara för lång."),
});
