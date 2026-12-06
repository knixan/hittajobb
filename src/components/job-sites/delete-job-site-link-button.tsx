"use client";

import { useFormStatus } from "react-dom";
import { Trash2Icon } from "lucide-react";

import { deleteJobSiteLinkAction } from "@/app/(app)/job-sites/actions";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

export function DeleteJobSiteLinkButton({
  id,
  name,
}: {
  id: string;
  name: string;
}) {
  return (
    <form action={deleteJobSiteLinkAction}>
      <input type="hidden" name="id" value={id} />
      <SubmitButton name={name} />
    </form>
  );
}

function SubmitButton({ name }: { name: string }) {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      variant="ghost"
      size="icon-sm"
      disabled={pending}
      aria-label={`Ta bort ${name}`}
      title="Ta bort"
    >
      {pending ? <Spinner /> : <Trash2Icon aria-hidden="true" />}
    </Button>
  );
}
