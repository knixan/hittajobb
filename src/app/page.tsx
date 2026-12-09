import type { Metadata } from "next";

import { Hero } from "@/components/landing/hero";
import { StructuredData } from "@/components/landing/structured-data";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <>
      <StructuredData />
      <Hero />
    </>
  );
}
