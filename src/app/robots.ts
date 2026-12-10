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
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
