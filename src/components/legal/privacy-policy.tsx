import Link from "next/link";

import { LegalDocument, LegalSection } from "@/components/legal/legal-document";
import { CONTACT_EMAIL } from "@/lib/site";

export function PrivacyPolicy() {
  return (
    <LegalDocument
      title="Integritetspolicy"
      updated="7 december 2026"
      intro={
        <p>
          Jobbsamlaren är ett ideellt projekt som hjälper dig att samla och
          sortera jobbannonser. Här beskriver vi vilka personuppgifter vi
          behandlar, varför, och vilka rättigheter du har enligt
          dataskyddsförordningen (GDPR).
        </p>
      }
    >
      <LegalSection title="Personuppgiftsansvarig">
        <p>
          Josefine Eriksson, Östergötland, Sverige, är personuppgiftsansvarig
          för Jobbsamlaren. Kontakta oss på{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> om du har
          frågor om hur dina uppgifter behandlas.
        </p>
      </LegalSection>

      <LegalSection title="Vilka uppgifter vi sparar">
        <ul>
          <li>
            <strong>Konto:</strong> namn, e-postadress och ditt lösenord i
            hashad form (vi kan aldrig läsa lösenordet).
          </li>
          <li>
            <strong>Inloggningar:</strong> när du loggar in sparas en session
            med IP-adress och webbläsarens namn, för att hålla dig inloggad och
            skydda kontot.
          </li>
          <li>
            <strong>Sökprofiler:</strong> roller, nyckelord, orter, arbetsformer
            och andra filter du anger.
          </li>
          <li>
            <strong>Om mig:</strong> texterna om erfarenhet, utbildning, projekt
            och vad du söker, om du fyller i dem.
          </li>
          <li>
            <strong>Jobb och status:</strong> vilka annonser som matchat dina
            profiler, din status (till exempel Intressant eller Sökt) och
            AI-bedömningar av annonserna.
          </li>
          <li>
            <strong>Jobbsidor:</strong> länkar du sparar till andra jobbsajter.
          </li>
          <li>
            <strong>AI-anrop:</strong> tidpunkten för varje AI-anrop, så att vi
            kan begränsa antalet anrop per minut.
          </li>
          <li>
            <strong>Gemini-nyckel:</strong> om du lägger till en egen nyckel
            sparas den krypterad (AES-256-GCM). Efter att du sparat den visas
            bara de fyra sista tecknen.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Ditt CV">
        <p>
          När du laddar upp ett CV sparas aldrig filen. Texten läses ut på
          servern, skickas till Google Gemini med din egen API-nyckel för att ta
          fram förslag på sökprofiler, och kastas sedan. Undvik att ladda upp
          känsliga uppgifter som personnummer eller hälsouppgifter.
        </p>
      </LegalSection>

      <LegalSection title="Varför vi behandlar uppgifterna">
        <ul>
          <li>
            <strong>För att ge dig tjänsten</strong> (avtal): skapa kontot,
            hämta och matcha jobb, spara din status och köra AI-funktionerna du
            själv startar.
          </li>
          <li>
            <strong>För säkerhet</strong> (berättigat intresse): skydda konton,
            förhindra missbruk och begränsa antalet AI-anrop.
          </li>
          <li>
            <strong>För e-post om ditt konto</strong> (avtal): till exempel
            länkar för att återställa lösenordet eller bekräfta att kontot ska
            raderas. Vi skickar inga nyhetsbrev eller reklam.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Vilka som får del av uppgifterna">
        <p>
          Vi säljer aldrig dina uppgifter. Vi använder några leverantörer
          (personuppgiftsbiträden) för att driva tjänsten:
        </p>
        <ul>
          <li>
            <strong>Neon</strong> – databas, lagrad i London. Storbritannien har
            ett beslut från EU om adekvat skyddsnivå.
          </li>
          <li>
            <strong>Vercel</strong> – drift av webbplatsen.
          </li>
          <li>
            <strong>Resend</strong> – utskick av e-post om ditt konto.
          </li>
          <li>
            <strong>Google (Gemini)</strong> – när du använder AI-funktionerna
            skickas annonstexter, dina sökprofiler, Om mig-texterna eller
            CV-texten till Google med din egen API-nyckel. Då gäller även
            Googles villkor för ditt Google-projekt.
          </li>
        </ul>
        <p>
          Vissa leverantörer finns i USA. Överföringen sker med stöd av EU–US
          Data Privacy Framework eller EU-kommissionens standardavtalsklausuler.
        </p>
        <p>
          Tjänstens administratör ser ditt namn, din e-postadress, när du
          registrerade dig och senast var aktiv, samt hur många sökprofiler och
          AI-anrop du har. Administratören kan spärra eller radera konton vid
          missbruk, men ser aldrig innehållet i dina sökprofiler, Om mig, ditt
          CV eller din API-nyckel.
        </p>
      </LegalSection>

      <LegalSection title="Hur länge vi sparar uppgifterna">
        <p>
          Uppgifterna sparas så länge du har ett konto. När du raderar kontot
          tas allt som hör till dig bort direkt: konto, sessioner, sökprofiler,
          Om mig, jobbmatchningar, jobbsidor, AI-anrop och Gemini-nyckel. En
          inloggning gäller i högst 7 dagar om du inte använder tjänsten.
        </p>
      </LegalSection>

      <LegalSection title="Gåvor">
        <p>
          Du kan ge en frivillig gåva via PayPal. Betalningen sker helt hos
          PayPal, och då gäller PayPals integritetspolicy. Vi ser aldrig dina
          kort- eller kontouppgifter. Från PayPal får vi ditt namn och din
          e-postadress hos PayPal, beloppet och ett meddelande om du skriver
          ett. Uppgifterna finns bara kvar hos PayPal och kopplas inte till ditt
          konto hos Jobbsamlaren.
        </p>
      </LegalSection>

      <LegalSection title="Cookies">
        <p>
          Vi använder bara en nödvändig cookie som håller dig inloggad. Vi
          använder inga cookies för analys, spårning eller reklam, och därför
          behövs ingen cookie-banner.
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
            <strong>Rättelse:</strong> ändra dina sökprofiler och Om mig direkt
            i appen.
          </li>
          <li>
            <strong>Radering:</strong> radera kontot och all data under{" "}
            <Link href="/settings">Inställningar</Link>.
          </li>
          <li>
            <strong>Invändning och begränsning:</strong> kontakta oss om du vill
            invända mot en behandling eller begränsa den.
          </li>
          <li>
            <strong>Klagomål:</strong> du kan lämna klagomål till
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
          Om vi ändrar policyn uppdaterar vi datumet överst. Större ändringar
          berättar vi om i appen. Läs också våra{" "}
          <Link href="/terms">villkor</Link>.
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
