"use client";

import { GlobalErrorView } from "@/components/app/global-error-view";

import "./globals.css";

// Ersätter root-layouten när den kastar fel. Egen fil i stället för Next
// standardsida, så att felsidan är på svenska och följer appens tema.
export default function GlobalError({ retry }: { retry: () => void }) {
  return <GlobalErrorView retry={retry} />;
}
