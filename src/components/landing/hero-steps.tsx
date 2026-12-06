import {
  BriefcaseBusinessIcon,
  SendIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
} from "lucide-react";

const steps = [
  { label: "Skapa sökprofil", icon: SlidersHorizontalIcon },
  { label: "Samla jobb", icon: BriefcaseBusinessIcon },
  { label: "Se matchningar", icon: SparklesIcon },
  { label: "Sök jobbet", icon: SendIcon },
];

export function HeroSteps() {
  return (
    <section
      aria-label="Så fungerar Jobbsamlaren"
      className="mt-3 w-full max-w-xl"
    >
      <div className="relative">
        <span
          aria-hidden="true"
          className="absolute inset-x-[12.5%] top-5 h-px bg-brand-purple/30"
        />
        <ol className="grid grid-cols-4 gap-1 text-center">
          {steps.map(({ label, icon: Icon }) => (
            <li
              key={label}
              className="relative flex flex-col items-center gap-2"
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
      </div>
    </section>
  );
}
