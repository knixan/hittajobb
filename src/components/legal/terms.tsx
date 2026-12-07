import Link from "next/link";

import { LegalDocument, LegalSection } from "@/components/legal/legal-document";
import { CONTACT_EMAIL } from "@/lib/site";

export function Terms() {
  return (
    <LegalDocument
      title="Villkor"
      updated="7 december 2026"
      intro={
        <p>
          Genom att skapa ett konto godkänner du villkoren nedan. Hur vi
          hanterar dina uppgifter står i{" "}
          <Link href="/privacy">integritetspolicyn</Link>. Frågor skickar du
          till <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      }
    >
      <LegalSection title="Tjänsten">
        <p>
          Jobbsamlaren hämtar jobbannonser från Platsbanken, ITjobb.se,
          arbetsgivares egna karriärsidor och kommuners och regioners jobbsidor,
          och matchar dem mot dina sökprofiler. Tjänsten är gratis och drivs
          ideellt, utan garantier om att den alltid fungerar eller är
          tillgänglig.
        </p>
      </LegalSection>

      <LegalSection title="Annonserna">
        <p>
          Annonserna kommer från tredje part. Vi ansvarar inte för att de är
          korrekta, aktuella eller fortfarande öppna. Kontrollera alltid
          annonsen hos arbetsgivaren innan du söker.
        </p>
      </LegalSection>

      <LegalSection title="AI-funktioner och din Gemini-nyckel">
        <p>
          AI-rankning, förslag från CV och personliga brev är förslag. Läs
          igenom och anpassa dem innan du använder dem. Du använder din egen
          Gemini-nyckel: kostnader och kvoter hos Google står du för, och
          Googles villkor gäller för nyckeln.
        </p>
      </LegalSection>

      <LegalSection title="Tillåten användning">
        <p>
          Ladda bara upp sådant du har rätt att dela. Du får inte missbruka
          tjänsten, till exempel genom att försöka komma åt andras konton,
          belasta den med automatiserade anrop eller skrapa innehåll från den.
          Vid missbruk kan vi stänga av kontot.
        </p>
      </LegalSection>

      <LegalSection title="Ändringar och tillämplig lag">
        <p>
          Datumet överst visar senaste ändringen. Större ändringar berättar vi
          om i appen. Svensk lag gäller.
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
