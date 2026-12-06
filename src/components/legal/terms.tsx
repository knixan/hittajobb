import Link from "next/link";

import { LegalDocument, LegalSection } from "@/components/legal/legal-document";
import { CONTACT_EMAIL } from "@/lib/site";

export function Terms() {
  return (
    <LegalDocument
      title="Villkor"
      updated="6 december 2026"
      intro={
        <p>
          Jobbsamlaren är ett ideellt arbete för alla som kämpar med att få ett
          jobb. Genom att skapa ett konto godkänner du villkoren nedan.
        </p>
      }
    >
      <LegalSection title="Tjänsten">
        <p>
          Jobbsamlaren hämtar jobbannonser från öppna källor, som Platsbanken
          och utvalda rekryteringssidor, och matchar dem mot dina sökprofiler.
          Tjänsten är gratis och drivs ideellt, utan garantier om att den alltid
          är tillgänglig eller felfri.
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
        <ul>
          <li>
            AI-bedömningar, CV-förslag och personliga brev är förslag. Läs
            igenom och anpassa dem innan du använder dem.
          </li>
          <li>
            Du använder din egen Gemini API-nyckel. Eventuella kostnader och
            kvoter hos Google står du för, och Googles villkor gäller för din
            nyckel.
          </li>
          <li>
            Du kan när som helst ta bort nyckeln under{" "}
            <Link href="/settings">Inställningar</Link>.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Ditt konto">
        <ul>
          <li>Du ansvarar för att hålla ditt lösenord hemligt.</li>
          <li>
            Ladda bara upp sådant du har rätt att dela, och undvik känsliga
            personuppgifter i CV och texter.
          </li>
          <li>
            Du kan när som helst radera ditt konto och all din data under{" "}
            <Link href="/settings">Inställningar</Link>.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Tillåten användning">
        <p>
          Du får inte missbruka tjänsten, till exempel genom att försöka komma
          åt andras konton, belasta tjänsten med automatiserade anrop eller
          skrapa innehåll från den. Vid missbruk kan vi stänga av kontot.
        </p>
      </LegalSection>

      <LegalSection title="Personuppgifter">
        <p>
          Hur vi hanterar dina uppgifter står i vår{" "}
          <Link href="/privacy">integritetspolicy</Link>.
        </p>
      </LegalSection>

      <LegalSection title="Ändringar och tillämplig lag">
        <p>
          Vi kan uppdatera villkoren. Datumet överst visar senaste ändringen,
          och större ändringar berättar vi om i appen. Svensk lag gäller för
          villkoren.
        </p>
      </LegalSection>

      <LegalSection title="Kontakt">
        <p>
          Frågor om tjänsten eller villkoren? Skriv till{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
