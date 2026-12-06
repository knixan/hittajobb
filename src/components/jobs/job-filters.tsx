"use client";

import { useRef, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SearchIcon, XIcon } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import {
  dashboardHref,
  type DashboardFilters,
} from "@/lib/validation/dashboard-filters";

/** Base UI Select behöver ett värde även för "alla". Det skickas aldrig. */
const ALL = "alla";

type JobFiltersProps = {
  filters: DashboardFilters & { profile: string; status: string };
  sources: Array<{ slug: string; name: string }>;
};

export function JobFilters({ filters, sources }: JobFiltersProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();

  /** Filtren i formuläret, med ett ändrat värde. Visa fler börjar om. */
  function navigate(changes: Partial<Record<string, string>> = {}) {
    const form = formRef.current;
    if (!form) return;
    const data = Object.fromEntries(new FormData(form)) as Record<
      string,
      string
    >;
    const values = { ...data, ...changes };
    const href = dashboardHref({
      profile: filters.profile,
      status: filters.status,
      q: values.q?.trim(),
      location: values.location?.trim(),
      workplace: emptyIfAll(values.workplace) as DashboardFilters["workplace"],
      source: emptyIfAll(values.source),
      sort: values.sort as DashboardFilters["sort"],
    });
    startTransition(() => router.push(href, { scroll: false }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate();
  }

  const workplaceItems = [
    { value: ALL, label: "Alla arbetsformer" },
    { value: "REMOTE", label: "Distans" },
    { value: "HYBRID", label: "Hybrid" },
    { value: "ONSITE", label: "På plats" },
  ];
  const sourceItems = [
    { value: ALL, label: "Alla källor" },
    ...sources.map((source) => ({ value: source.slug, label: source.name })),
  ];
  const sortItems = [
    { value: "relevance", label: "Högst relevans" },
    { value: "date", label: "Nyast först" },
  ];
  const hasFilters = Boolean(
    filters.q || filters.location || filters.workplace || filters.source,
  );

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      role="search"
      aria-label="Filtrera jobb"
      className="grid gap-3 rounded-2xl border border-border/70 bg-card p-4 shadow-[0_12px_35px_-28px_rgba(47,37,75,0.5)] sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr_auto]"
    >
      <Field>
        <FieldLabel htmlFor="filter-q">Sök titel eller företag</FieldLabel>
        <Input
          id="filter-q"
          name="q"
          type="search"
          defaultValue={filters.q}
          placeholder="Till exempel React eller Klarna"
          maxLength={80}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="filter-location">Plats</FieldLabel>
        <Input
          id="filter-location"
          name="location"
          type="search"
          defaultValue={filters.location}
          placeholder="Alla platser"
          maxLength={80}
        />
      </Field>
      <FilterSelect
        id="filter-workplace"
        label="Arbetsform"
        name="workplace"
        items={workplaceItems}
        value={filters.workplace ?? ALL}
        onChange={(value) => navigate({ workplace: value })}
      />
      <FilterSelect
        id="filter-source"
        label="Källa"
        name="source"
        items={sourceItems}
        value={filters.source ?? ALL}
        onChange={(value) => navigate({ source: value })}
      />
      <FilterSelect
        id="filter-sort"
        label="Sortera"
        name="sort"
        items={sortItems}
        value={filters.sort}
        onChange={(value) => navigate({ sort: value })}
      />
      <div className="flex items-end gap-2">
        <Button type="submit" className="h-10" disabled={pending}>
          {pending ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <SearchIcon data-icon="inline-start" aria-hidden="true" />
          )}
          Sök
        </Button>
        {hasFilters ? (
          <Link
            href={dashboardHref({
              profile: filters.profile,
              status: filters.status,
              sort: filters.sort,
            })}
            className={buttonVariants({ variant: "ghost", size: "icon" })}
            aria-label="Rensa filtren"
            title="Rensa filtren"
          >
            <XIcon aria-hidden="true" />
          </Link>
        ) : null}
      </div>
    </form>
  );
}

function emptyIfAll(value: string | undefined) {
  return !value || value === ALL ? undefined : value;
}

type FilterSelectProps = {
  id: string;
  label: string;
  name: string;
  items: Array<{ value: string; label: string }>;
  value: string;
  onChange: (value: string) => void;
};

/** Filtrerar direkt när ett värde väljs. */
function FilterSelect({
  id,
  label,
  name,
  items,
  value,
  onChange,
}: FilterSelectProps) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        name={name}
        items={items}
        defaultValue={value}
        onValueChange={(next) => {
          if (typeof next === "string") onChange(next);
        }}
      >
        <SelectTrigger
          id={id}
          className="w-full rounded-xl data-[size=default]:h-10"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}
