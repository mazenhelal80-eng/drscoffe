// ==============================================================================
// DR's Coffee — Dynamic XML Sitemap (Live Published Supabase Products)
// File: app/sitemap.ts
// Includes ONLY public canonical pages and published products.
// Excludes /cart, /checkout, /admin, /api, and /design-system.
// ==============================================================================

import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/constants/seo";
import { getPublicCatalog } from "@/lib/data/catalog.server";
import { isDrinkProductType } from "@/types/commerce";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();
  const lastModified = new Date();

  const staticPublicRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/shop`,
      lastModified,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/drinks`,
      lastModified,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/about`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/wholesale`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/delivery`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];

  let productRoutes: MetadataRoute.Sitemap = [];
  try {
    const catalog = await getPublicCatalog();
    productRoutes = catalog.products
      .filter((p) => !isDrinkProductType(p.product_type) && p.is_published && p.is_active)
      .map((product) => ({
        url: `${baseUrl}/shop/${encodeURIComponent(product.slug)}`,
        lastModified,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      }));
  } catch {
    // Gracefully return static public routes if DB is temporarily unavailable
    productRoutes = [];
  }

  return [...staticPublicRoutes, ...productRoutes];
}
