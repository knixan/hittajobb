import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** Platshållare för sökprofilerna medan de hämtas: flikarna och två kort. */
export function ProfileListSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-8">
      <span className="sr-only">Laddar sökprofiler…</span>
      <div aria-hidden="true" className="flex flex-col gap-8">
        <div className="flex gap-2">
          <Skeleton className="h-7 w-28 rounded-lg" />
          <Skeleton className="h-7 w-28 rounded-lg" />
          <Skeleton className="h-7 w-32 rounded-lg" />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {[0, 1].map((index) => (
            <Card key={index}>
              <CardHeader className="gap-2">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-56" />
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="mt-1 h-4 w-24" />
              </CardContent>
              <CardFooter className="gap-2">
                <Skeleton className="h-8 w-28 rounded-lg" />
                <Skeleton className="h-8 w-24 rounded-lg" />
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
