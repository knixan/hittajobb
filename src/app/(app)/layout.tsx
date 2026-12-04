import { Suspense } from "react";
import Link from "next/link";
import {
  BriefcaseBusinessIcon,
  FileTextIcon,
  ListFilterIcon,
  SearchIcon,
  SettingsIcon,
  UserIcon,
} from "lucide-react";

import { SignOutButton } from "@/components/app/sign-out-button";
import { Badge } from "@/components/ui/badge";
import { requireCurrentUser } from "@/lib/session";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<AppShellFallback />}>
      <AuthenticatedApp>{children}</AuthenticatedApp>
    </Suspense>
  );
}

async function AuthenticatedApp({ children }: { children: React.ReactNode }) {
  const user = await requireCurrentUser();

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-6">
          <Link
            className="flex items-center gap-2 font-semibold"
            href="/dashboard"
          >
            <SearchIcon aria-hidden="true" className="size-5" />
            Hitta jobb
          </Link>
          <nav
            className="flex flex-1 items-center gap-1"
            aria-label="Huvudmeny"
          >
            <Link
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium hover:bg-muted"
              href="/dashboard"
            >
              <BriefcaseBusinessIcon aria-hidden="true" className="size-4" />
              Jobb
            </Link>
            <Link
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium hover:bg-muted"
              href="/profiles"
            >
              <ListFilterIcon aria-hidden="true" className="size-4" />
              Sökprofiler
            </Link>
            <Link
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium hover:bg-muted"
              href="/cv"
            >
              <FileTextIcon aria-hidden="true" className="size-4" />
              CV-analys
            </Link>
            <Link
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium hover:bg-muted"
              href="/profile"
            >
              <UserIcon aria-hidden="true" className="size-4" />
              Min profil
            </Link>
            <Link
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium hover:bg-muted"
              href="/settings"
            >
              <SettingsIcon aria-hidden="true" className="size-4" />
              Inställningar
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{user.name}</Badge>
            <SignOutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-6 py-10">{children}</main>
    </div>
  );
}

function AppShellFallback() {
  return (
    <main className="flex min-h-screen items-center justify-center">
      <p className="text-sm text-muted-foreground">Laddar din arbetsyta…</p>
    </main>
  );
}
