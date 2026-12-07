import type { ReactNode } from "react";
import {
  BotIcon,
  BriefcaseBusinessIcon,
  ListFilterIcon,
  UsersIcon,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { AdminOverview as AdminOverviewData } from "@/data/admin";
import { formatDateTime } from "@/lib/utils";

const number = new Intl.NumberFormat("sv-SE");

/** Tjänstens siffror: användare, sökprofiler, matchningar och AI-anrop. */
export function AdminOverview({ overview }: { overview: AdminOverviewData }) {
  const { users, profiles, matches, aiRequests } = overview;

  return (
    <section aria-labelledby="admin-overview-heading">
      <h2 id="admin-overview-heading" className="sr-only">
        Översikt
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<UsersIcon aria-hidden="true" />}
          title="Användare"
          value={users.total}
          details={[
            `${number.format(users.last7Days)} nya senaste 7 dagarna`,
            `${number.format(users.last30Days)} nya senaste 30 dagarna`,
            `${number.format(users.withGeminiKey)} med Gemini-nyckel`,
            users.banned > 0 ? `${number.format(users.banned)} spärrade` : null,
          ]}
        />
        <StatCard
          icon={<ListFilterIcon aria-hidden="true" />}
          title="Sökprofiler"
          value={profiles.total}
          details={[
            `${number.format(profiles.active)} aktiva`,
            profiles.neverSynced > 0
              ? `${number.format(profiles.neverSynced)} aktiva aldrig synkade`
              : null,
            profiles.oldestSyncAt
              ? `Äldsta synk: ${formatDateTime(profiles.oldestSyncAt)}`
              : null,
          ]}
        />
        <StatCard
          icon={<BriefcaseBusinessIcon aria-hidden="true" />}
          title="Jobbmatchningar"
          value={matches.total}
          details={[`${number.format(matches.classified)} AI-rankade`]}
        />
        <StatCard
          icon={<BotIcon aria-hidden="true" />}
          title="AI-anrop"
          value={aiRequests.last7Days}
          valueLabel="senaste 7 dagarna"
          details={[`${number.format(aiRequests.last24Hours)} senaste dygnet`]}
        />
      </div>
    </section>
  );
}

function StatCard({
  icon,
  title,
  value,
  valueLabel,
  details,
}: {
  icon: ReactNode;
  title: string;
  value: number;
  valueLabel?: string;
  details: Array<string | null>;
}) {
  return (
    <Card size="sm">
      <CardHeader>
        <span className="text-muted-foreground [&>svg]:size-5">{icon}</span>
        <CardTitle>{title}</CardTitle>
        <CardDescription>
          <span className="text-3xl font-semibold text-foreground tabular-nums">
            {number.format(value)}
          </span>
          {valueLabel ? <span className="ml-2">{valueLabel}</span> : null}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
          {details.filter(Boolean).map((detail) => (
            <li key={detail}>{detail}</li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
