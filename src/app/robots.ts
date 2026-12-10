import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/site";

/** Inloggade sidor, API:t och engångssidor ska inte genomsökas. */
export const DISALLOWED_PATHS = [
  "/api/",
  "/dashboard",
  "/profiles",
  "/profile",
  "/applications",
  "/job-sites",
  "/settings",
  "/admin",
  "/cv",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/account-deleted",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: DISALLOWED_PATHS },
    // Ingen Host-rad: Google läser den inte. Rätt domän anges med canonical
    // och omdirigeringen från jobbsamlaren.se i next.config.ts.
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
