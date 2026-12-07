import { Suspense } from "react";
import type { Metadata } from "next";
import { ShieldIcon } from "lucide-react";

import { AdminOverview } from "@/components/admin/admin-overview";
import { AdminUsersTable } from "@/components/admin/admin-users-table";
import { JobSourceTable } from "@/components/admin/job-source-table";
import { PageHeading } from "@/components/app/page-heading";
import { getAdminOverview, listUsersForAdmin } from "@/data/admin";
import { isEmailConfigured } from "@/lib/env";
import { requireAdmin } from "@/lib/session";
import { adminUsersSearchSchema } from "@/lib/validation/admin";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

/** "Starta synk nu" kör samma synk som cron, upp till ca 3 minuter. */
export const maxDuration = 300;

type AdminSearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function AdminPage({
  searchParams,
}: {
  searchParams: AdminSearchParams;
}) {
  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        eyebrow="Drift"
        title="Admin"
        description="Användare och hur jobbsynken mår. Du ser bara konton och antal, aldrig innehållet i någons sökprofiler, CV eller nyckel."
        aside={<ShieldIcon aria-hidden="true" className="size-8" />}
      />
      <Suspense
        fallback={
          <p className="text-sm text-muted-foreground">Laddar översikten…</p>
        }
      >
        <Overview />
      </Suspense>
      <Suspense
        fallback={
          <p className="text-sm text-muted-foreground">Laddar användare…</p>
        }
      >
        <Users searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Overview() {
  const overview = await getAdminOverview();

  return (
    <>
      <AdminOverview overview={overview} />
      <JobSourceTable sources={overview.sources} />
    </>
  );
}

async function Users({ searchParams }: { searchParams: AdminSearchParams }) {
  const [admin, rawSearch] = await Promise.all([requireAdmin(), searchParams]);
  const search = adminUsersSearchSchema.parse(rawSearch);
  const result = await listUsersForAdmin(search);

  return (
    <AdminUsersTable
      users={result.users}
      total={result.total}
      page={result.page}
      pageCount={result.pageCount}
      query={search.q}
      currentUserId={admin.id}
      showVerification={isEmailConfigured()}
    />
  );
}
