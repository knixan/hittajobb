"use server";

import "server-only";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { requireCurrentUserForMutation } from "@/lib/session";
import { userProfileSchema } from "@/lib/validation/user-profile";

export type UserProfileActionState = {
  status: "idle" | "success" | "error";
  message: string;
};

export async function saveUserProfileAction(
  _previousState: UserProfileActionState,
  formData: FormData,
): Promise<UserProfileActionState> {
  const parsed = userProfileSchema.safeParse({
    about: formData.get("about") ?? "",
    experience: formData.get("experience"),
    projects: formData.get("projects") ?? "",
    education: formData.get("education") ?? "",
    strengths: formData.get("strengths"),
    lookingFor: formData.get("lookingFor") ?? "",
    tonePreference: formData.get("tonePreference"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message ??
        "Kontrollera formuläret och försök igen.",
    };
  }

  const user = await requireCurrentUserForMutation();

  await prisma.userProfile.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      ...parsed.data,
    },
    update: parsed.data,
  });

  revalidatePath("/profile");
  // Dashboarden visar om Om mig är ifylld (krävs för personliga brev).
  revalidatePath("/dashboard");

  return {
    status: "success",
    message: "Din profil är sparad.",
  };
}
