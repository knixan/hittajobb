"use client";

import { useState } from "react";
import { XIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type TagInputProps = {
  id: string;
  name: string;
  defaultValue?: string[];
  placeholder?: string;
  disabled?: boolean;
};

export function TagInput({
  id,
  name,
  defaultValue = [],
  placeholder,
  disabled,
}: TagInputProps) {
  const [tags, setTags] = useState(defaultValue);
  const [draft, setDraft] = useState("");

  function addDraft() {
    const tag = draft.trim();
    if (
      tag &&
      !tags.some((current) => current.toLowerCase() === tag.toLowerCase())
    ) {
      setTags((current) => [...current, tag]);
    }
    setDraft("");
  }

  const serializedValue = [...tags, draft.trim()].filter(Boolean).join(",");

  return (
    <div
      className={cn(
        "flex min-h-9 flex-wrap items-center gap-1.5 rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm shadow-xs transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50",
        disabled && "cursor-not-allowed opacity-50",
      )}
    >
      <input type="hidden" name={name} value={serializedValue} />
      {tags.map((tag) => (
        <Badge key={tag} variant="secondary" className="gap-1">
          {tag}
          <button
            type="button"
            className="rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={`Ta bort ${tag}`}
            disabled={disabled}
            onClick={() =>
              setTags((current) => current.filter((item) => item !== tag))
            }
          >
            <XIcon aria-hidden="true" className="size-3" />
          </button>
        </Badge>
      ))}
      <input
        id={id}
        className="min-w-32 flex-1 bg-transparent py-0.5 outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
        value={draft}
        placeholder={tags.length === 0 ? placeholder : undefined}
        disabled={disabled}
        maxLength={80}
        onChange={(event) => setDraft(event.target.value.replace(/,/g, ""))}
        onBlur={addDraft}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === ",") {
            event.preventDefault();
            addDraft();
          } else if (event.key === "Backspace" && !draft && tags.length > 0) {
            setTags((current) => current.slice(0, -1));
          }
        }}
      />
    </div>
  );
}
