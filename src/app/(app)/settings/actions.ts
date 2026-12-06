"use server";

import "server-only";

import { revalidatePath } from "next/cache";

import {
  deleteGeminiCredential,
  saveGeminiCredential,
  validateGeminiApiKey,
} from "@/data/gemini-credentials";
import { requireCurrentUserForMutation } from "@/lib/session";
import { geminiKeySchema } from "@/lib/validation/auth";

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
