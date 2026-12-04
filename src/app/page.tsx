import Link from "next/link";
import { ArrowRightIcon, SearchIcon, SparklesIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <section className="flex w-full max-w-3xl flex-col gap-10">
        <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <SearchIcon aria-hidden="true" className="size-4" />
          Hitta jobb
        </div>

        <div className="flex flex-col gap-5">
          <p className="flex items-center gap-2 text-sm font-medium">
            <SparklesIcon aria-hidden="true" className="size-4" />
            Smartare jobbsökning, utan brus
          </p>
          <h1 className="max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
            Rätt jobb ska hitta fram till dig.
          </h1>
          <p className="max-w-xl text-lg leading-8 text-muted-foreground">
            Samla annonser från flera källor, matcha dem mot dina sökprofiler
            och prioritera de möjligheter som faktiskt passar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link className={buttonVariants({ size: "lg" })} href="/sign-up">
            Kom igång
            <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
          </Link>
          <Link
            className={buttonVariants({ size: "lg", variant: "outline" })}
            href="/sign-in"
          >
            Logga in
          </Link>
        </div>
      </section>
    </main>
  );
}
