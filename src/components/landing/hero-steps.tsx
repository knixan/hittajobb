import {
  BriefcaseBusinessIcon,
  ListChecksIcon,
  SlidersHorizontalIcon,
} from "lucide-react";

const steps = [
  { label: "Skapa sökprofil", icon: SlidersHorizontalIcon },
  { label: "Hämta matchande jobb", icon: BriefcaseBusinessIcon },
  { label: "Håll koll på dina jobb", icon: ListChecksIcon },
];

export function HeroSteps() {
  return (
    <section
      aria-label="Så fungerar Jobbsamlaren"
      className="relative mt-3 w-full max-w-xl"
    >
      <span
        aria-hidden="true"
        className="absolute left-5 top-5 h-px w-2/3 bg-brand-purple/30"
      />
      <ol role="list" className="grid grid-cols-3 text-left">
        {steps.map(({ label, icon: Icon }) => (
          <li
            key={label}
            className="relative flex flex-col items-start gap-2 pr-2"
          >
            <span className="flex size-10 items-center justify-center rounded-full border border-brand-purple/30 bg-accent text-brand-purple shadow-sm">
              <Icon aria-hidden="true" className="size-5" />
            </span>
            <span className="max-w-28 text-xs font-medium leading-4 text-foreground sm:text-sm sm:leading-5">
              {label}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
