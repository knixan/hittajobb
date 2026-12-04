import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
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
