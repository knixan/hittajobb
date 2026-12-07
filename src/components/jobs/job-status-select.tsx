"use client";

import { useOptimistic, useTransition } from "react";

import { setJobProgressAction } from "@/app/(app)/dashboard/actions";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import {
  JOB_STATUS_OPTIONS,
  statusSelectValue,
  type JobProgressValue,
} from "@/lib/job-status";

type JobStatusSelectProps = {
  jobId: string;
  searchProfileId: string;
  progress: JobProgressValue;
};

/** Ny → Intressant → Sökt, eller Inte aktuellt. Går alltid att ändra tillbaka. */
export function JobStatusSelect({
  jobId,
  searchProfileId,
  progress,
}: JobStatusSelectProps) {
  const [pending, startTransition] = useTransition();
  const [value, setOptimisticValue] = useOptimistic<string>(
    statusSelectValue(progress),
  );

  function change(next: string | null) {
    if (!next || next === value) return;
    const formData = new FormData();
    formData.set("jobId", jobId);
    formData.set("searchProfileId", searchProfileId);
    formData.set("progress", next);
    startTransition(async () => {
      setOptimisticValue(next);
      await setJobProgressAction(formData);
    });
  }

  return (
    <div className="flex items-center gap-2">
      <Select
        items={JOB_STATUS_OPTIONS}
        value={value}
        onValueChange={change}
        disabled={pending}
      >
        <SelectTrigger
          size="sm"
          aria-label="Status för jobbet"
          className="min-h-11 min-w-36 sm:min-h-0"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {JOB_STATUS_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {pending ? <Spinner aria-label="Sparar status" /> : null}
    </div>
  );
}
