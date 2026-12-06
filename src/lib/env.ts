import { z } from "zod";

/** Tom sträng (t.ex. `CRON_SECRET=""` från .env.example) räknas som ej satt. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema);

const serverEnvSchema = z.object({
  DATABASE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url(),
});

let parsedServerEnv: z.infer<typeof serverEnvSchema> | undefined;

function getServerEnv() {
  parsedServerEnv ??= serverEnvSchema.parse({
    DATABASE_URL: process.env.DATABASE_URL,
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
  });
  return parsedServerEnv;
}

/**
 * Obligatoriska variabler. Valideras första gången de läses, så att moduler
 * som bara behöver valfria variabler kan importera filen (t.ex. i tester).
 */
export const serverEnv = {
  get DATABASE_URL() {
    return getServerEnv().DATABASE_URL;
  },
  get BETTER_AUTH_SECRET() {
    return getServerEnv().BETTER_AUTH_SECRET;
  },
  get BETTER_AUTH_URL() {
    return getServerEnv().BETTER_AUTH_URL;
  },
};

// gemini-3.8-flash och 3.7-flash svarade inte alls vid felsökningen 4 dec 2026.
export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash";

const geminiModelSchema = optional(
  z.string().trim().min(1).default(DEFAULT_GEMINI_MODEL),
);

/** Gemini-modellen som AI-tjänsterna använder. */
export function getGeminiModel() {
  const parsed = geminiModelSchema.safeParse(process.env.GEMINI_MODEL);
  return parsed.success ? parsed.data : DEFAULT_GEMINI_MODEL;
}

const cronSecretSchema = optional(z.string().min(16).optional());

/** Hemligheten för cron-routen, eller null om den saknas eller är för kort. */
export function getCronSecret() {
  const parsed = cronSecretSchema.safeParse(process.env.CRON_SECRET);
  return parsed.success ? (parsed.data ?? null) : null;
}

export const DEFAULT_EMAIL_FROM = "Jobbsamlaren <noreply@jobbsamlaren.se>";

const emailEnvSchema = z.object({
  RESEND_API_KEY: z.string().trim().min(1),
  EMAIL_FROM: optional(z.string().trim().min(3).default(DEFAULT_EMAIL_FROM)),
});

/**
 * Resend-nyckeln och avsändaren, eller null om e-post inte är konfigurerad.
 * Utan nyckel skickas inga mejl och Glömt lösenord visas inte.
 */
export function getEmailEnv() {
  const parsed = emailEnvSchema.safeParse({
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
  });
  return parsed.success ? parsed.data : null;
}

export function isEmailConfigured() {
  return getEmailEnv() !== null;
}

const encryptionEnvSchema = z.object({
  GEMINI_ENCRYPTION_KEY: z.string().min(1),
  GEMINI_ENCRYPTION_KEY_VERSION: optional(
    z.coerce.number().int().positive().default(1),
  ),
  GEMINI_PREVIOUS_ENCRYPTION_KEY: optional(z.string().min(1).optional()),
  GEMINI_PREVIOUS_ENCRYPTION_KEY_VERSION: optional(
    z.coerce.number().int().positive().optional(),
  ),
});

/** Krypteringsnycklarna för Gemini-nycklar, eller null om de saknas. */
export function getEncryptionEnv() {
  const parsed = encryptionEnvSchema.safeParse({
    GEMINI_ENCRYPTION_KEY: process.env.GEMINI_ENCRYPTION_KEY,
    GEMINI_ENCRYPTION_KEY_VERSION: process.env.GEMINI_ENCRYPTION_KEY_VERSION,
    GEMINI_PREVIOUS_ENCRYPTION_KEY: process.env.GEMINI_PREVIOUS_ENCRYPTION_KEY,
    GEMINI_PREVIOUS_ENCRYPTION_KEY_VERSION:
      process.env.GEMINI_PREVIOUS_ENCRYPTION_KEY_VERSION,
  });
  return parsed.success ? parsed.data : null;
}
