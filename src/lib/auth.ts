import { prismaAdapter } from "@better-auth/prisma-adapter";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";

import { DISABLED_ADMIN_PATHS } from "@/lib/admin";
import {
  AUTH_RATE_LIMIT_DEFAULT,
  authRateLimitRules,
} from "@/lib/auth-rate-limit";
import { sendEmail } from "@/lib/email/send-email";
import {
  deleteAccountEmail,
  resetPasswordEmail,
  verifyEmailEmail,
} from "@/lib/email/templates";
import { isEmailConfigured } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { SITE_URL } from "@/lib/site";
import { validateNewUser } from "@/lib/validation/auth";
import { withVerifyEmailCallback } from "@/lib/verify-email";

// Mejlfunktionerna slås bara på när Resend är konfigurerad. Utan e-post
// raderas ett konto direkt efter lösenordskontroll, Glömt lösenord finns inte
// och nya konton behöver inte bekräfta e-postadressen.
const emailEnabled = isEmailConfigured();

// 24 timmar, samma som texten i verifieringsmejlet.
const VERIFY_EMAIL_EXPIRES_IN_SECONDS = 60 * 60 * 24;

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  // Inloggning godtas bara från dessa adresser utöver BETTER_AUTH_URL.
  // Både www och domänen utan www når appen på Vercel.
  trustedOrigins: [SITE_URL, SITE_URL.replace("://www.", "://")],
  emailAndPassword: {
    enabled: true,
    ...(emailEnabled
      ? {
          // Nya konton loggas inte in förrän e-postadressen är bekräftad.
          // Befintliga konton markerades som bekräftade i en migrering.
          requireEmailVerification: true,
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
  ...(emailEnabled
    ? {
        emailVerification: {
          // Länken skickas vid registrering och igen varje gång ett
          // obekräftat konto loggar in med rätt lösenord.
          sendOnSignUp: true,
          sendOnSignIn: true,
          autoSignInAfterVerification: true,
          expiresIn: VERIFY_EMAIL_EXPIRES_IN_SECONDS,
          sendVerificationEmail: async ({ user, url }) => {
            // Samma som återställningsmejlet: felet loggas, aldrig till klienten.
            try {
              await sendEmail({
                to: user.email,
                ...verifyEmailEmail(user.name, withVerifyEmailCallback(url)),
              });
            } catch {
              console.error("Verifieringsmejlet kunde inte skickas.");
            }
          },
        },
      }
    : {}),
  user: {
    // Servern kontrollerar namnet innan kontot skapas och mejlet skickas.
    validateUserInfo: ({ user, source }) =>
      source.action === "create-user" ? validateNewUser(user) : undefined,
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
  // Gäller bara i produktion (better-auths standard), se auth-rate-limit.ts.
  rateLimit: {
    storage: "database",
    ...AUTH_RATE_LIMIT_DEFAULT,
    customRules: authRateLimitRules,
  },
  advanced: {
    database: {
      joins: true,
    },
    // Vercel sätter x-forwarded-for själv och skriver över det klienten skickar,
    // så adressen går inte att förfalska för att slippa spärren.
    ipAddress: {
      ipAddressHeaders: ["x-forwarded-for"],
    },
  },
  // Admin-funktionerna nås bara från server actions på /admin. /update-user
  // används inte av appen och skulle låta namnet ändras utan kontrollen ovan.
  disabledPaths: [...DISABLED_ADMIN_PATHS, "/update-user"],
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
