import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

/**
 * Bara publika sidor. lastModified utelämnas: new Date() vid varje bygge
 * skulle säga till sökmotorerna att allt ändrats fast det inte har det.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/sign-up`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/sign-in`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/terms`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
