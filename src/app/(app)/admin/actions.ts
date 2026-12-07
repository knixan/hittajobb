"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { cleanupOldData } from "@/data/cleanup";
import { syncDueProfiles } from "@/integrations/shared/sync-due-profiles";
import { ADMIN_ROLE } from "@/lib/admin";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireAdminForMutation } from "@/lib/session";
import { dueProfilesSyncMessage } from "@/lib/sync-message";
import {
  adminUserIdSchema,
  banUserSchema,
  deleteUserSchema,
  setAdminRoleSchema,
} from "@/lib/validation/admin";

export type AdminActionState = {
  status: "idle" | "success" | "warning" | "error";
  message: string;
};

const INVALID: AdminActionState = {
  status: "error",
  message: "Ogiltig förfrågan. Ladda om sidan och försök igen.",
};

const NOT_YOURSELF: AdminActionState = {
  status: "error",
  message: "Du kan inte ändra ditt eget konto här.",
};

/**
 * Kör ett better-auth-anrop med adminens session. better-auths fel är på
 * engelska och visas aldrig: de loggas och användaren får ett eget meddelande.
 */
async function callAuth(
  run: (requestHeaders: Headers) => Promise<unknown>,
  failure: string,
): Promise<AdminActionState | null> {
  try {
    await run(await headers());
    return null;
  } catch {
    console.error(`Adminåtgärden misslyckades: ${failure}`);
    return { status: "error", message: failure };
  }
}

export async function deleteUserAction(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = deleteUserSchema.safeParse({
    userId: formData.get("userId"),
    confirmEmail: formData.get("confirmEmail") ?? "",
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? INVALID.message,
    };
  }

  const admin = await requireAdminForMutation();
  if (parsed.data.userId === admin.id) return NOT_YOURSELF;

  const target = await prisma.user.findUnique({
    where: { id: parsed.data.userId },
    select: { email: true },
  });
  if (!target) {
    return { status: "error", message: "Användaren finns inte längre." };
  }
  if (target.email.toLowerCase() !== parsed.data.confirmEmail.toLowerCase()) {
    return {
      status: "error",
      message: "E-postadressen stämmer inte med kontot.",
    };
  }

  const failed = await callAuth(
    (requestHeaders) =>
      auth.api.removeUser({
        body: { userId: parsed.data.userId },
        headers: requestHeaders,
      }),
    "Kontot kunde inte raderas. Försök igen.",
  );
  if (failed) return failed;

  revalidatePath("/admin");
  return { status: "success", message: `${target.email} är raderat.` };
}

export async function banUserAction(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = banUserSchema.safeParse({
    userId: formData.get("userId"),
    reason: formData.get("reason") ?? undefined,
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? INVALID.message,
    };
  }

  const admin = await requireAdminForMutation();
  if (parsed.data.userId === admin.id) return NOT_YOURSELF;

  const failed = await callAuth(
    (requestHeaders) =>
      auth.api.banUser({
        body: {
          userId: parsed.data.userId,
          banReason: parsed.data.reason || undefined,
        },
        headers: requestHeaders,
      }),
    "Kontot kunde inte spärras. Försök igen.",
  );
  if (failed) return failed;

  revalidatePath("/admin");
  return {
    status: "success",
    message: "Kontot är spärrat och utloggat från alla enheter.",
  };
}

export async function unbanUserAction(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = adminUserIdSchema.safeParse({
    userId: formData.get("userId"),
  });
  if (!parsed.success) return INVALID;

  const admin = await requireAdminForMutation();
  if (parsed.data.userId === admin.id) return NOT_YOURSELF;

  const failed = await callAuth(
    (requestHeaders) =>
      auth.api.unbanUser({
        body: { userId: parsed.data.userId },
        headers: requestHeaders,
      }),
    "Spärren kunde inte hävas. Försök igen.",
  );
  if (failed) return failed;

  revalidatePath("/admin");
  return { status: "success", message: "Spärren är hävd." };
}

export async function revokeUserSessionsAction(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = adminUserIdSchema.safeParse({
    userId: formData.get("userId"),
  });
  if (!parsed.success) return INVALID;

  const admin = await requireAdminForMutation();
  if (parsed.data.userId === admin.id) return NOT_YOURSELF;

  const failed = await callAuth(
    (requestHeaders) =>
      auth.api.revokeUserSessions({
        body: { userId: parsed.data.userId },
        headers: requestHeaders,
      }),
    "Användaren kunde inte loggas ut. Försök igen.",
  );
  if (failed) return failed;

  revalidatePath("/admin");
  return {
    status: "success",
    message: "Användaren är utloggad från alla enheter.",
  };
}

export async function setAdminRoleAction(
  _previousState: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = setAdminRoleSchema.safeParse({
    userId: formData.get("userId"),
    makeAdmin: formData.get("makeAdmin"),
  });
  if (!parsed.success) return INVALID;

  const admin = await requireAdminForMutation();
  if (parsed.data.userId === admin.id) return NOT_YOURSELF;

  const failed = await callAuth(
    (requestHeaders) =>
      auth.api.setRole({
        body: {
          userId: parsed.data.userId,
          role: parsed.data.makeAdmin ? ADMIN_ROLE : "user",
        },
        headers: requestHeaders,
      }),
    "Rollen kunde inte ändras. Försök igen.",
  );
  if (failed) return failed;

  revalidatePath("/admin");
  return {
    status: "success",
    message: parsed.data.makeAdmin
      ? "Användaren är nu admin."
      : "Användaren är inte längre admin.",
  };
}

export async function syncAllProfilesAction(): Promise<AdminActionState> {
  await requireAdminForMutation();

  try {
    const summary = await syncDueProfiles();
    // Samma städning som cron, så att den körs även när cron är avstängd.
    await cleanupOldData().catch(() => {
      console.error("Städningen efter adminens synk misslyckades.");
    });
    revalidatePath("/admin");
    return dueProfilesSyncMessage(summary);
  } catch {
    console.error("Adminens manuella synk misslyckades.");
    return {
      status: "error",
      message: "Synken kunde inte köras. Försök igen.",
    };
  }
}
