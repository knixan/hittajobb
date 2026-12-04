import type { Metadata } from "next";
import { FileTextIcon } from "lucide-react";

import { PageHeading } from "@/components/app/page-heading";
import { CvUploadForm } from "@/components/cv/cv-upload-form";

export const metadata: Metadata = {
  title: "CV-analys",
};

export default function CvPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        eyebrow="Verktyg"
        title="CV-analys"
        description="Ladda upp ditt CV för att få förslag på sökprofiler. Ditt CV analyseras med Gemini och raderas sedan. Inga profiler aktiveras utan ditt godkännande."
        aside={<FileTextIcon aria-hidden="true" className="size-8" />}
      />
      <div className="max-w-2xl">
        <CvUploadForm />
      </div>
    </div>
  );
}
