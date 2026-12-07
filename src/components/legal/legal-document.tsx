import type { ReactNode } from "react";

import { BackLink } from "@/components/legal/back-link";

type LegalDocumentProps = {
  title: string;
  updated: string;
  intro: ReactNode;
  children: ReactNode;
};

/** Gemensam layout för Integritetspolicy och Villkor. */
export function LegalDocument({
  title,
  updated,
  intro,
  children,
}: LegalDocumentProps) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <BackLink />
      </div>
      <article className="flex flex-col gap-8 rounded-[2rem] border border-border/70 bg-white/85 p-6 shadow-[0_25px_65px_-48px_rgba(70,36,125,0.45)] sm:p-10">
        <header className="flex flex-col gap-3">
          <h1 className="font-heading text-4xl font-bold tracking-tight">
            {title}
          </h1>
          <p className="text-sm text-muted-foreground">
            Senast uppdaterad {updated}
          </p>
          <div className="text-base leading-7 text-muted-foreground [&_a]:font-medium [&_a]:text-brand-purple [&_a]:underline [&_a]:underline-offset-4">
            {intro}
          </div>
        </header>
        <div className="flex flex-col gap-8">{children}</div>
      </article>
      <div>
        <BackLink />
      </div>
    </div>
  );
}

export function LegalSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-heading text-xl font-semibold">{title}</h2>
      <div className="flex flex-col gap-3 leading-7 text-foreground/90 [&_a]:font-medium [&_a]:text-brand-purple [&_a]:underline [&_a]:underline-offset-4 [&_li]:ml-5 [&_li]:list-disc [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5">
        {children}
      </div>
    </section>
  );
}
