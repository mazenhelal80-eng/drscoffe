// ==============================================================================
// DR's Coffee — Robots.txt Configuration
// File: app/robots.ts
// Uses centralized SITE_URL. Note: robots.txt is NOT a security boundary;
// sensitive routes also enforce server-side auth and explicit noindex metadata.
// ==============================================================================

import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/constants/seo";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin/", "/api/", "/cart", "/checkout", "/design-system"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
