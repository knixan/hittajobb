"use client";

import type { MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";

/**
 * Kom vi hit med en länk inne i appen? Laddades sidan direkt (ny flik, länk
 * från en annan sajt, omladdning) är dokumentets första adress den här sidan,
 * och då finns ingen sida i appen att gå tillbaka till.
 * `document.referrer` och `history.length` duger inte: referrer uppdateras
 * inte vid Nexts klientnavigering, och en ny flik har redan en post i historiken.
 */
function arrivedByInAppNavigation() {
  const [entry] = performance.getEntriesByType("navigation");
  if (!entry) return false;
  return new URL(entry.name).pathname !== window.location.pathname;
}

/**
 * Tillbaka till sidan man kom ifrån (t.ex. registreringen eller Inställningar).
 * Laddades sidan direkt går den till startsidan i stället.
 */
export function BackLink() {
  const router = useRouter();

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    // Ny flik eller Ctrl-klick: låt webbläsaren öppna startsidan som vanligt.
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.button !== 0
    ) {
      return;
    }

    if (arrivedByInAppNavigation()) {
      event.preventDefault();
      router.back();
    }
  }

  return (
    <Link
      href="/"
      onClick={handleClick}
      className="inline-flex items-center gap-1.5 rounded-full px-1 py-1 text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
    >
      <ArrowLeftIcon aria-hidden="true" className="size-4" />
      Tillbaka
    </Link>
  );
}
