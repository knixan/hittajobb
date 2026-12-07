"use client";

import { useEffect } from "react";

type GlobalErrorViewProps = {
  retry: () => void;
};

/**
 * Felsidan när root-layouten själv har gått sönder. Den renderar ett eget
 * dokument utan root-layoutens temaskript, så mörkt läge sätts här.
 */
export function GlobalErrorView({ retry }: GlobalErrorViewProps) {
  useEffect(() => {
    try {
      const theme = localStorage.getItem("theme");
      const dark =
        theme === "dark" ||
        (!theme && matchMedia("(prefers-color-scheme: dark)").matches);
      document.documentElement.classList.toggle("dark", dark);
    } catch {
      // Utan localStorage visas ljust läge.
    }
  }, []);

  return (
    <html lang="sv" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center font-sans text-foreground antialiased">
        <title>Något gick fel | Jobbsamlaren</title>
        <p className="text-sm font-semibold text-brand-purple">Fel</p>
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          Något gick fel
        </h1>
        <p className="max-w-md text-muted-foreground">
          Sidan kunde inte visas. Försök igen, eller kom tillbaka om en stund.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Försök igen
          </button>
          {/* Vanlig länk: root-layouten kan inte användas här. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/"
            className="inline-flex h-9 items-center rounded-md border border-border px-4 text-sm font-medium hover:bg-muted"
          >
            Till startsidan
          </a>
        </div>
      </body>
    </html>
  );
}
