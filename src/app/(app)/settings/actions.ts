"use server";

import "server-only";

import { isAPIError } from "better-auth/api";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import {
  deleteGeminiCredential,
  saveGeminiCredential,
  validateGeminiApiKey,
} from "@/data/gemini-credentials";
import { consumeUserRateLimit } from "@/data/user-rate-limit";
import { auth } from "@/lib/auth";
import { authErrorMessage, type AuthErrorMode } from "@/lib/auth-errors";
import {
  authRateLimitRules,
  GEMINI_KEY_SAVE_LIMIT,
} from "@/lib/auth-rate-limit";
import { isEmailConfigured } from "@/lib/env";
import { requireCurrentUserForMutation } from "@/lib/session";
import {
  changePasswordSchema,
  deleteAccountSchema,
} from "@/lib/validation/account";
import { geminiKeySchema } from "@/lib/validation/auth";

export type AccountActionState = {
  status: "idle" | "success" | "error" | "email-sent";
  message: string;
};

/** Svenskt meddelande för ett fel från better-auth; okända fel loggas. */
function accountErrorMessage(error: unknown, mode: AuthErrorMode) {
  if (isAPIError(error)) {
    return authErrorMessage(
      { code: error.body?.code ?? null, status: error.statusCode },
      mode,
    );
  }

  console.error(`Kontoåtgärden ${mode} misslyckades.`);
  return authErrorMessage({}, mode);
}

export async function changePasswordAction(
  _previousState: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Kontrollera formuläret.",
    };
  }

  const user = await requireCurrentUserForMutation();
  // better-auths spärr gäller bara HTTP-anrop, inte auth.api här. Utan den
  // här kunde den som kommit åt en session gissa lösenordet obegränsat.
  const limit = await consumeUserRateLimit(
    "change-password",
    user.id,
    authRateLimitRules["/change-password"],
  );
  if (limit.status === "limited") {
    return {
      status: "error",
      message: authErrorMessage({ status: 429 }, "change-password"),
    };
  }
  const requestHeaders = await headers();

  try {
    // revokeOtherSessions: true skulle skapa en ny session och sätta en ny
    // cookie. Next renderar då om sidan i samma förfrågan med den gamla,
    // raderade sessionen och skickar användaren till inloggningen. Därför
    // byts lösenordet först och de andra sessionerna raderas sedan.
    await auth.api.changePassword({
      body: {
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
        revokeOtherSessions: false,
      },
      headers: requestHeaders,
    });
  } catch (error) {
    return {
      status: "error",
      message: accountErrorMessage(error, "change-password"),
    };
  }

  // Eget try: lösenordet är redan bytt, så ett fel här får inte rapporteras
  // som att bytet misslyckades.
  try {
    await auth.api.revokeOtherSessions({ headers: requestHeaders });
  } catch {
    console.error("Andra sessioner kunde inte loggas ut efter lösenordsbyte.");
    revalidatePath("/settings");
    return {
      status: "success",
      message:
        "Lösenordet är bytt, men andra enheter kunde inte loggas ut. Logga ut dem genom att byta lösenord igen.",
    };
  }

  // Säkert nu: den aktuella sessionen och cookien är oförändrade.
  revalidatePath("/settings");

  return {
    status: "success",
    message:
      "Lösenordet är bytt. Andra enheter där du var inloggad har loggats ut.",
  };
}

export async function deleteAccountAction(
  _previousState: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  const parsed = deleteAccountSchema.safeParse({
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Ange ditt lösenord.",
    };
  }

  const user = await requireCurrentUserForMutation();
  // Samma skäl som vid lösenordsbyte: lösenordet går annars att gissa här.
  const limit = await consumeUserRateLimit(
    "delete-user",
    user.id,
    authRateLimitRules["/delete-user"],
  );
  if (limit.status === "limited") {
    return {
      status: "error",
      message: authErrorMessage({ status: 429 }, "delete-account"),
    };
  }

  try {
    // Lösenordet skickas alltid med, så better-auth kontrollerar det även
    // när sessionen är färsk. Med Resend skickas i stället ett bekräftelsemejl.
    await auth.api.deleteUser({
      body: {
        password: parsed.data.password,
        callbackURL: "/account-deleted",
      },
      headers: await headers(),
    });
  } catch (error) {
    return {
      status: "error",
      message: accountErrorMessage(error, "delete-account"),
    };
  }

  // Samma flagga som slår på bekräftelsemejlet i auth.ts, inte better-auths
  // engelska svarstext.
  if (isEmailConfigured()) {
    revalidatePath("/settings");
    return {
      status: "email-sent",
      message:
        "Vi har skickat ett mejl med en länk som bekräftar raderingen. Länken gäller i 24 timmar, och du behöver vara inloggad när du klickar på den.",
    };
  }

  // Utanför try/catch: redirect kastar ett fel som Next fångar.
  redirect("/account-deleted");
}

export type GeminiKeyActionState = {
  status: "idle" | "success" | "error";
  message: string;
};

export async function saveGeminiKeyAction(
  _previousState: GeminiKeyActionState,
  formData: FormData,
): Promise<GeminiKeyActionState> {
  const parsed = geminiKeySchema.safeParse({
    apiKey: formData.get("apiKey"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Kontrollera API-nyckeln.",
    };
  }

  const user = await requireCurrentUserForMutation();
  const limit = await consumeUserRateLimit(
    "spara-gemini-nyckel",
    user.id,
    GEMINI_KEY_SAVE_LIMIT,
  );
  if (limit.status === "limited") {
    return {
      status: "error",
      message: `Du har provat många nycklar den senaste timmen. Försök igen om ${limit.retryInMinutes} ${limit.retryInMinutes === 1 ? "minut" : "minuter"}.`,
    };
  }

  try {
    await validateGeminiApiKey(parsed.data.apiKey);
    await saveGeminiCredential(user.id, parsed.data.apiKey);
  } catch (error) {
    const configurationError =
      error instanceof Error && error.message.includes("serverkonfiguration");

    return {
      status: "error",
      message: configurationError
        ? error.message
        : "Nyckeln kunde inte verifieras mot Gemini. Kontrollera nyckeln och försök igen.",
    };
  }

  revalidatePath("/settings");
  revalidatePath("/dashboard");

  return {
    status: "success",
    message: "Gemini-nyckeln är verifierad och krypterad.",
  };
}

export async function deleteGeminiKeyAction() {
  const user = await requireCurrentUserForMutation();
  await deleteGeminiCredential(user.id);
  revalidatePath("/settings");
  revalidatePath("/dashboard");
}
