"use client";

import { useTransition } from "react";
import { ArrowUpRightIcon } from "lucide-react";

import { markJobOpenedAction } from "@/app/(app)/dashboard/actions";
import { buttonVariants } from "@/components/ui/button";

type OpenJobLinkProps = {
  jobId: string;
  searchProfileId: string;
  url: string;
  /** Bara nya jobb markeras som lästa. */
  unread: boolean;
};

/** Öppnar annonsen i en ny flik och markerar ett nytt jobb som läst. */
export function OpenJobLink({
  jobId,
  searchProfileId,
  url,
  unread,
}: OpenJobLinkProps) {
  const [, startTransition] = useTransition();

  function markRead() {
    if (!unread) return;
    const formData = new FormData();
    formData.set("jobId", jobId);
    formData.set("searchProfileId", searchProfileId);
    startTransition(() => markJobOpenedAction(formData));
  }

  return (
    <a
      className={buttonVariants({ size: "sm" })}
      href={url}
      target="_blank"
      rel="noreferrer"
      onClick={markRead}
      onAuxClick={markRead}
    >
      Öppna annons
      <ArrowUpRightIcon data-icon="inline-end" aria-hidden="true" />
    </a>
  );
}
