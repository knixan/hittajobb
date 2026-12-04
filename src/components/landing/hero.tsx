import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon, SearchIcon, SparklesIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

export function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-screen items-center overflow-hidden px-4 py-16 sm:px-6 lg:px-8"
    >
      <Image
        alt=""
        className="-z-20 object-cover object-center"
        fill
        preload
        sizes="100vw"
        src="/image/hero-hittajobb.png"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-r from-background/95 via-background/70 to-background/10 sm:from-background/90 sm:via-background/55 sm:to-transparent"
      />

      <div className="mx-auto w-full max-w-7xl">
        <div className="flex max-w-2xl flex-col gap-8 rounded-3xl bg-background/80 p-6 shadow-2xl ring-1 ring-foreground/10 backdrop-blur-md sm:p-10 lg:bg-background/70 lg:p-12">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <SearchIcon aria-hidden="true" className="size-4" />
            Hitta jobb
          </div>

          <div className="flex flex-col gap-5">
            <p className="flex items-center gap-2 text-sm font-medium">
              <SparklesIcon aria-hidden="true" className="size-4" />
              Smartare jobbsökning, utan brus
            </p>
            <h1
              className="text-4xl font-semibold tracking-tight text-balance sm:text-6xl"
              id="hero-title"
            >
              Rätt jobb ska hitta fram till dig.
            </h1>
            <p className="max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
              Samla annonser från flera källor, matcha dem mot dina sökprofiler
              och prioritera de möjligheter som faktiskt passar.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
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
        </div>
      </div>
    </section>
  );
}
