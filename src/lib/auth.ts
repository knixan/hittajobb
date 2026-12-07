import { prismaAdapter } from "@better-auth/prisma-adapter";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";

import { DISABLED_ADMIN_PATHS } from "@/lib/admin";
import { sendEmail } from "@/lib/email/send-email";
import { deleteAccountEmail, resetPasswordEmail } from "@/lib/email/templates";
import { isEmailConfigured } from "@/lib/env";
import { prisma } from "@/lib/prisma";

// Mejlfunktionerna slås bara på när Resend är konfigurerad. Utan e-post
// raderas ett konto direkt efter lösenordskontroll, och Glömt lösenord finns inte.
const emailEnabled = isEmailConfigured();

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    ...(emailEnabled
      ? {
          revokeSessionsOnPasswordReset: true,
          sendResetPassword: async ({ user, url }) => {
            // Ett misslyckat utskick får inte avslöja om kontot finns:
            // svaret till klienten är detsamma, felet loggas.
            try {
              await sendEmail({
                to: user.email,
                ...resetPasswordEmail(user.name, url),
              });
            } catch {
              console.error("Återställningsmejlet kunde inte skickas.");
            }
          },
        }
      : {}),
  },
  user: {
    deleteUser: {
      enabled: true,
      ...(emailEnabled
        ? {
            sendDeleteAccountVerification: async ({ user, url }) => {
              await sendEmail({
                to: user.email,
                ...deleteAccountEmail(user.name, url),
              });
            },
          }
        : {}),
    },
  },
  advanced: {
    database: {
      joins: true,
    },
  },
  // Admin-funktionerna nås bara från server actions på /admin.
  disabledPaths: DISABLED_ADMIN_PATHS,
  plugins: [
    admin({
      bannedUserMessage:
        "Ditt konto är spärrat. Kontakta oss om du tror att det är fel.",
      defaultBanReason: "Ingen anledning angiven",
    }),
    // Måste ligga sist.
    nextCookies(),
  ],
});
