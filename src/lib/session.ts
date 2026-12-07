import "server-only";

import { io } from "next/cache";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

import { hasAdminRole } from "@/lib/admin";
import { auth } from "@/lib/auth";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  /** Har rollen admin och får använda /admin. */
  isAdmin: boolean;
};

async function readCurrentUser(): Promise<CurrentUser | null> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    return null;
  }

  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    isAdmin: hasAdminRole(session.user.role),
  };
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  "use cache: private";

  return readCurrentUser();
}

export async function requireCurrentUser(): Promise<CurrentUser> {
  "use cache: private";

  const user = await readCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  return user;
}

export async function requireCurrentUserForMutation(): Promise<CurrentUser> {
  const user = await readCurrentUser();

  if (!user) {
    throw new Error("Du måste vara inloggad.");
  }

  return user;
}

export async function getCurrentUserForMutation(): Promise<CurrentUser | null> {
  return readCurrentUser();
}

/**
 * Kräver en inloggad admin. Inte inloggad → inloggningen, inte admin → 404, så
 * att sidan inte avslöjar att den finns. Cachas inte: rollen läses per anrop.
 */
export async function requireAdmin(): Promise<CurrentUser> {
  // better-auth läser klockan (new Date()) när sessionen kontrolleras. Utan
  // io() försöker Next förrendera det, eftersom funktionen inte är cachad.
  await io();
  const user = await readCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }
  if (!user.isAdmin) {
    notFound();
  }

  return user;
}

export async function requireAdminForMutation(): Promise<CurrentUser> {
  const user = await readCurrentUser();

  if (!user?.isAdmin) {
    throw new Error("Du saknar behörighet.");
  }

  return user;
}
