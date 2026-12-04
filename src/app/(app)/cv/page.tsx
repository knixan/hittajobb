import type { Metadata } from "next";

import { CvUploadForm } from "@/components/cv/cv-upload-form";

export const metadata: Metadata = {
  title: "CV-analys",
};

export default function CvPage() {
  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-muted-foreground">Verktyg</p>
        <h1 className="text-3xl font-semibold tracking-tight">CV-analys</h1>
        <p className="text-muted-foreground">
          Ladda upp ditt CV för att få förslag på sökprofiler. Ditt CV
          analyseras med Gemini och raderas sedan. Inga profiler aktiveras utan
          ditt godkännande.
        </p>
      </div>
      <CvUploadForm />
    </div>
  );
}
