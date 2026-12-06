/**
 * Svarshuvuden som skickas på alla sidor (se headers() i next.config.ts).
 * CSP:n innehåller medvetet ingen script-src: en sådan kräver nonce via
 * proxy och påverkar cacheComponents. Den här skyddar mot inbäddning
 * (klickkapning), <base>-kapning och plugin-innehåll.
 */
export const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
  },
  // För äldre webbläsare som inte förstår frame-ancestors.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Bara funktioner som webbläsarna känner igen; okända (t.ex. browsing-topics)
  // ger en varning i konsolen på varje sida.
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  // Utan includeSubDomains och preload, som binder hela domänen till HTTPS.
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
] as const satisfies ReadonlyArray<{ key: string; value: string }>;
