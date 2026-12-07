import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** Platshållare för dashboarden medan jobben hämtas. Samma form som sidan. */
export function JobListSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-6">
      <span className="sr-only">Laddar jobb…</span>
      <div aria-hidden="true" className="flex flex-col gap-6">
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-7 w-28 rounded-lg" />
          <Skeleton className="h-7 w-24 rounded-lg" />
          <Skeleton className="h-7 w-32 rounded-lg" />
        </div>
        <Skeleton className="h-9 w-52 rounded-lg" />
        <div className="grid gap-3 rounded-2xl border border-border/70 bg-card p-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr_auto]">
          {[0, 1, 2, 3, 4].map((index) => (
            <div key={index} className="flex flex-col gap-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
          ))}
          <div className="flex items-end">
            <Skeleton className="h-10 w-20 rounded-lg" />
          </div>
        </div>
        <div className="flex gap-4 border-b border-border/70 pb-2">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-5 w-20" />
          ))}
        </div>
        <Skeleton className="h-5 w-16" />
        <div className="grid gap-3">
          {[0, 1, 2].map((index) => (
            <JobCardSkeleton key={index} />
          ))}
        </div>
      </div>
    </div>
  );
}

function JobCardSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start gap-3">
          <Skeleton className="size-11 shrink-0 rounded-xl" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-5 w-2/3 max-w-sm" />
            <Skeleton className="h-4 w-1/2 max-w-xs" />
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        <Skeleton className="h-5 w-16 rounded-full" />
        <Skeleton className="h-5 w-20 rounded-full" />
        <Skeleton className="h-5 w-14 rounded-full" />
      </CardContent>
      <CardFooter className="justify-between gap-3">
        <Skeleton className="h-8 w-32 rounded-lg" />
        <Skeleton className="h-8 w-24 rounded-lg" />
      </CardFooter>
    </Card>
  );
}
