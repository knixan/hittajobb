import { z } from "zod";

/** Användare per sida på /admin. */
export const ADMIN_USERS_PAGE_SIZE = 25;

/** Längsta anledning till en spärr. */
export const MAX_BAN_REASON_LENGTH = 200;

/**
 * Sök och sida i användarlistan, från URL:en. Ogiltiga värden ignoreras i
 * stället för att ge ett fel, eftersom URL:en kan ha skrivits för hand.
 */
export const adminUsersSearchSchema = z.object({
  q: z.string().trim().max(100).catch(""),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
});

export type AdminUsersSearch = z.infer<typeof adminUsersSearchSchema>;

const userId = z.string().trim().min(1).max(100);

export const adminUserIdSchema = z.object({ userId });

export const deleteUserSchema = z.object({
  userId,
  confirmEmail: z
    .string()
    .trim()
    .min(1, "Skriv användarens e-postadress.")
    .max(320),
});

export const banUserSchema = z.object({
  userId,
  reason: z
    .string()
    .trim()
    .max(
      MAX_BAN_REASON_LENGTH,
      `Anledningen får vara högst ${MAX_BAN_REASON_LENGTH} tecken.`,
    )
    .default(""),
});

export const setAdminRoleSchema = z.object({
  userId,
  makeAdmin: z.enum(["true", "false"]).transform((value) => value === "true"),
});
