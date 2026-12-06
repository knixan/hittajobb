import { ArrowUpRightIcon } from "lucide-react";

import { DeleteJobSiteLinkButton } from "@/components/job-sites/delete-job-site-link-button";
import { displayHost } from "@/lib/job-sites";

type JobSiteListItem = {
  /** Finns bara på egna länkar, som då går att ta bort. */
  id?: string;
  name: string;
  url: string;
};

export function JobSiteList({ items }: { items: readonly JobSiteListItem[] }) {
  return (
    <ul className="flex flex-col divide-y divide-border">
      {items.map((item) => (
        <li
          key={item.id ?? item.url}
          className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
        >
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex min-w-0 flex-1 items-center gap-3 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-medium group-hover:underline group-hover:underline-offset-4">
                {item.name}
              </span>
              <span className="truncate text-xs text-muted-foreground">
                {displayHost(item.url)}
              </span>
            </span>
            <ArrowUpRightIcon
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground"
            />
            <span className="sr-only">(öppnas i en ny flik)</span>
          </a>
          {item.id ? (
            <DeleteJobSiteLinkButton id={item.id} name={item.name} />
          ) : null}
        </li>
      ))}
    </ul>
  );
}
