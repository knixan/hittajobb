import { DatabaseIcon } from "lucide-react";

import { SyncNowButton } from "@/components/admin/sync-now-button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { AdminOverview } from "@/data/admin";
import { formatDateTime } from "@/lib/utils";

const number = new Intl.NumberFormat("sv-SE");

/** Jobb per källa och när källan senast gav ett jobb, plus manuell synk. */
export function JobSourceTable({
  sources,
}: {
  sources: AdminOverview["sources"];
}) {
  return (
    <Card>
      <CardHeader>
        <DatabaseIcon
          aria-hidden="true"
          className="size-5 text-muted-foreground"
        />
        <CardTitle>Jobbkällor</CardTitle>
        <CardDescription>
          Antal jobb i databasen och när källan senast gav ett jobb. Står en
          källa still medan de andra rör sig kan den ha ändrat format.
        </CardDescription>
        <CardAction>
          <SyncNowButton />
        </CardAction>
      </CardHeader>
      <CardContent>
        {sources.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Inga källor ännu. De skapas när en sökprofil sparas.
          </p>
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b border-border">
                  <th scope="col" className="py-2 pr-4 font-medium">
                    Källa
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Jobb
                  </th>
                  <th scope="col" className="py-2 font-medium">
                    Senast sett jobb
                  </th>
                </tr>
              </thead>
              <tbody>
                {sources.map((source) => (
                  <tr
                    key={source.slug}
                    className="border-b border-border last:border-0"
                  >
                    <td className="py-2 pr-4">
                      <span className="flex items-center gap-2">
                        {source.name}
                        {source.enabled ? null : (
                          <Badge variant="outline">Avstängd</Badge>
                        )}
                      </span>
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums">
                      {number.format(source.jobs)}
                    </td>
                    <td className="py-2 text-muted-foreground">
                      {source.lastSeenAt
                        ? formatDateTime(source.lastSeenAt)
                        : "–"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
