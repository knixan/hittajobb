"use client";

import { useOptimistic, useTransition } from "react";

import { setJobApplicationStatusAction } from "@/app/(app)/applications/actions";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { APPLICATION_STATUS_SUGGESTIONS } from "@/lib/validation/job-application";

/** Värdet för "Ingen status" i listan. Sparas som tom status. */
const NO_STATUS = "";

type JobApplicationStatusSelectProps = {
  id: string;
  title: string;
  status: string | null;
};

/**
 * Snabbväljaren på kortet. En egen status som skrivits i Redigera finns med
 * i listan, så att den inte försvinner.
 */
export function JobApplicationStatusSelect({
  id,
  title,
  status,
}: JobApplicationStatusSelectProps) {
  const [pending, startTransition] = useTransition();
  const [value, setOptimisticValue] = useOptimistic<string | null>(status);

  const options: string[] = [...APPLICATION_STATUS_SUGGESTIONS];
  if (status && !options.includes(status)) options.unshift(status);
  const items = [
    ...options.map((option) => ({ value: option, label: option })),
    { value: NO_STATUS, label: "Ingen status" },
  ];

  function change(next: string | null) {
    const nextStatus = next || null;
    if (nextStatus === value) return;
    const formData = new FormData();
    formData.set("id", id);
    formData.set("status", nextStatus ?? "");
    startTransition(async () => {
      setOptimisticValue(nextStatus);
      await setJobApplicationStatusAction(formData);
    });
  }

  return (
    <div className="flex items-center gap-2">
      {pending ? <Spinner aria-label="Sparar status" /> : null}
      <Select
        items={items}
        value={value}
        onValueChange={change}
        disabled={pending}
      >
        <SelectTrigger
          size="sm"
          aria-label={`Status för ${title}`}
          className="min-h-11 min-w-36 sm:min-h-0"
        >
          <SelectValue placeholder="Välj status" />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
