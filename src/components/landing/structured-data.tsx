import { CONTACT_EMAIL, SITE_NAME, SITE_URL } from "@/lib/site";

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: SITE_NAME,
      url: SITE_URL,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Webbläsare",
      inLanguage: "sv-SE",
      description:
        "Samla jobb från Platsbanken, ITjobb.se, företag och kommuner på ett ställe, ranka dem med AI och följ upp dina ansökningar.",
      offers: { "@type": "Offer", price: "0", priceCurrency: "SEK" },
    },
    {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/image/jobbsamlaren-symbol.png`,
      email: CONTACT_EMAIL,
    },
  ],
};

/** Strukturerad data för sökmotorer (schema.org). Bara statiska uppgifter. */
export function StructuredData() {
  return (
    <script
      type="application/ld+json"
      // "<" escapas så att texten aldrig kan avsluta script-taggen.
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(structuredData).replace(/</g, "\u003c"),
      }}
    />
  );
}
