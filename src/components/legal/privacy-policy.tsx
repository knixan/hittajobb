import Link from "next/link";

import { LegalDocument, LegalSection } from "@/components/legal/legal-document";
import { CONTACT_EMAIL } from "@/lib/site";

export function PrivacyPolicy() {
  return (
    <LegalDocument
      title="Integritetspolicy"
      updated="8 december 2026"
      intro={
        <p>
          Här står vilka personuppgifter Jobbsamlaren behandlar, varför, hur
          länge och vilka rättigheter du har enligt dataskyddsförordningen
          (GDPR).
        </p>
      }
    >
      <LegalSection title="Personuppgiftsansvarig">
        <p>
          Josefine Eriksson är personuppgiftsansvarig för Jobbsamlaren. Frågor
          om dina uppgifter skickar du till{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </LegalSection>

      <LegalSection title="Vilka uppgifter vi behandlar och varför">
        <ul>
          <li>
            <strong>Konto:</strong> namn, e-postadress och lösenord i hashad
            form, som vi aldrig kan läsa. För att ge dig tjänsten (avtal).
          </li>
          <li>
            <strong>Det du själv fyller i:</strong> sökprofiler, Om mig och
            sparade jobbsidor. För att ge dig tjänsten (avtal).
          </li>
          <li>
            <strong>Jobb och status:</strong> vilka annonser som matchat dina
            profiler, din status (till exempel Intressant eller Sökt) och
            AI-bedömningar. För att ge dig tjänsten (avtal).
          </li>
          <li>
            <strong>Sökta jobb:</strong> jobb du sökt, med din egen status och
            dina anteckningar. För att ge dig tjänsten (avtal).
          </li>
          <li>
            <strong>Gemini-nyckel:</strong> sparas krypterad. Efter att du
            sparat den visas bara de fyra sista tecknen. För att köra
            AI-funktionerna du själv startar (avtal).
          </li>
          <li>
            <strong>Inloggning och säkerhet:</strong> sessioner med IP-adress
            och webbläsarens namn, räknare för inloggningsförsök per IP-adress
            och tidpunkten för dina AI-anrop. För att hålla dig inloggad, stoppa
            lösenordsgissning och begränsa antalet anrop (berättigat intresse).
          </li>
          <li>
            <strong>E-post om ditt konto:</strong> till exempel länkar för att
            återställa lösenordet eller bekräfta att kontot ska raderas (avtal).
            Vi skickar inga nyhetsbrev eller reklam.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Ditt CV">
        <p>
          CV-filen sparas aldrig. Texten läses ut på servern, skickas till
          Google Gemini med din egen API-nyckel för att ta fram förslag på
          sökprofiler, och kastas sedan. Undvik känsliga uppgifter som
          personnummer eller hälsouppgifter i CV:t och i Om mig.
        </p>
      </LegalSection>

      <LegalSection title="Vilka som får del av uppgifterna">
        <p>
          Vi säljer aldrig dina uppgifter. Tjänsten drivs med hjälp av de här
          leverantörerna (personuppgiftsbiträden):
        </p>
        <ul>
          <li>
            <strong>Neon</strong>: databasen, lagrad i Frankfurt (EU).
          </li>
          <li>
            <strong>Vercel</strong>: drift av webbplatsen, med servrarna i
            Frankfurt (EU).
          </li>
          <li>
            <strong>Resend</strong>: e-post om ditt konto.
          </li>
          <li>
            <strong>Google (Gemini)</strong>: när du använder AI-funktionerna
            (ranka jobb, personligt brev, förslag från CV) skickas annonstexten,
            dina sökprofiler, Om mig eller CV-texten till Google med din egen
            nyckel. Googles villkor för din nyckel gäller. På Googles gratisnivå
            får Google använda det som skickas för att förbättra sina tjänster.
          </li>
        </ul>
        <p>
          Vissa leverantörer finns i USA. Överföringen sker med stöd av EU–US
          Data Privacy Framework eller EU-kommissionens standardavtalsklausuler.
        </p>
        <p>
          Tjänstens administratör ser ditt namn, din e-postadress, när du
          registrerade dig och senast var aktiv, och hur många sökprofiler och
          AI-anrop du har. Administratören kan spärra eller radera konton vid
          missbruk, men ser aldrig innehållet i dina sökprofiler, Om mig, ditt
          CV eller din nyckel.
        </p>
        <p>
          Gåvor via PayPal sker helt hos PayPal, och då gäller PayPals
          integritetspolicy. Gåvan kopplas inte till ditt konto.
        </p>
      </LegalSection>

      <LegalSection title="Hur länge vi sparar uppgifterna">
        <ul>
          <li>
            Kontot och det du fyllt i sparas tills du raderar kontot. Då tas
            allt som hör till dig bort direkt.
          </li>
          <li>
            En inloggning gäller i högst 7 dagar utan att du använder den.
          </li>
          <li>
            Räknare för inloggningsförsök (med IP-adress) raderas efter ett
            dygn.
          </li>
          <li>
            Sökta jobb sparas tills du tar bort dem eller raderar kontot, även
            om annonsen eller sökprofilen tas bort.
          </li>
          <li>
            AI-anrop sparas i 30 dagar, bara vem och när, inte vilket jobb.
          </li>
          <li>
            Nya jobb som du inte öppnat försvinner när annonsen gått ut. Jobb du
            markerat som läst, intressant, sökt eller inte aktuellt sparas tills
            du tar bort dem eller raderar kontot. Borttagna jobb raderas när
            annonsen gått ut eller inte funnits hos källan på 30 dagar.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Cookies">
        <p>
          Vi använder bara en nödvändig cookie som håller dig inloggad. Ditt val
          av ljust eller mörkt läge sparas i webbläsaren. Inget används för
          analys, spårning eller reklam.
        </p>
      </LegalSection>

      <LegalSection title="Dina rättigheter">
        <ul>
          <li>
            <strong>Tillgång och dataportabilitet:</strong> ladda ner alla dina
            uppgifter som en fil under{" "}
            <Link href="/settings">Inställningar</Link>.
          </li>
          <li>
            <strong>Rättelse:</strong> ändra sökprofiler och Om mig i appen.
            Kontakta oss för att ändra något annat.
          </li>
          <li>
            <strong>Radering:</strong> radera kontot och all din data under{" "}
            <Link href="/settings">Inställningar</Link>.
          </li>
          <li>
            <strong>Invändning och begränsning:</strong> kontakta oss.
          </li>
          <li>
            <strong>Klagomål:</strong> du kan klaga hos
            Integritetsskyddsmyndigheten,{" "}
            <a href="https://www.imy.se" target="_blank" rel="noreferrer">
              imy.se
              <span className="sr-only"> (öppnas i en ny flik)</span>
            </a>
            .
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Ändringar">
        <p>
          Datumet överst visar senaste ändringen. Större ändringar berättar vi
          om i appen.
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
