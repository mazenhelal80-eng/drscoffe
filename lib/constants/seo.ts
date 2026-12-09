// ==============================================================================
// DR's Coffee — Centralized SEO Configuration & Verified Business Facts
// File: lib/constants/seo.ts
// Single source of truth for SITE_URL, canonical helpers, and verified NAP data.
// ==============================================================================

import type { Metadata } from "next";

/**
 * Local-development fallback ONLY.
 * Set NEXT_PUBLIC_SITE_URL in Vercel Production Environment Variables once
 * the final production URL / custom domain is live.
 */
const LOCAL_DEV_SITE_URL_PLACEHOLDER = "http://localhost:3000";

export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!configured) {
    return LOCAL_DEV_SITE_URL_PLACEHOLDER;
  }
  return configured.replace(/\/+$/, "");
}

export function getMetadataBase(): URL {
  try {
    return new URL(getSiteUrl());
  } catch {
    return new URL(LOCAL_DEV_SITE_URL_PLACEHOLDER);
  }
}

export function toAbsoluteUrl(pathname: string): string {
  const base = getSiteUrl();
  if (!pathname || pathname === "/") return base;
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${base}${normalized}`;
}

/**
 * Strictly owner-confirmed business facts only.
 * Do NOT add unverified opening hours, GPS coordinates, ratings, or reviews.
 */
export const VERIFIED_BUSINESS = {
  name: "Doctor's Coffee",
  alternateName: ["DR's Coffee", "دكتورز كوفي"],
  telephone: "+201038314642",
  telephoneDisplay: "01038314642",
  streetAddressAr: "تروفال مول",
  streetAddressEn: "Troval Mall",
  cityAr: "مدينة السادات",
  cityEn: "Sadat City",
  regionEn: "Monufia",
  countryCode: "EG",
  mapsUrl: "https://maps.app.goo.gl/tNcJErwqYWqJ8wgA6",
  ogImagePath: "/images/og-image.jpg",
  logoPath: "/icons/icon-512x512.png",
} as const;

export const NOINDEX_ROBOTS: Metadata["robots"] = {
  index: false,
  follow: false,
  googleBot: {
    index: false,
    follow: false,
  },
};

export function buildLocalBusinessJsonLd() {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "CafeOrCoffeeShop",
    name: VERIFIED_BUSINESS.name,
    alternateName: VERIFIED_BUSINESS.alternateName,
    url: siteUrl,
    image: toAbsoluteUrl(VERIFIED_BUSINESS.ogImagePath),
    logo: toAbsoluteUrl(VERIFIED_BUSINESS.logoPath),
    telephone: VERIFIED_BUSINESS.telephone,
    hasMap: VERIFIED_BUSINESS.mapsUrl,
    servesCuisine: ["Coffee", "Specialty Coffee", "Espresso"],
    address: {
      "@type": "PostalAddress",
      streetAddress: `${VERIFIED_BUSINESS.streetAddressEn} (${VERIFIED_BUSINESS.streetAddressAr})`,
      addressLocality: VERIFIED_BUSINESS.cityEn,
      addressRegion: VERIFIED_BUSINESS.regionEn,
      addressCountry: VERIFIED_BUSINESS.countryCode,
    },
    areaServed: {
      "@type": "City",
      name: `${VERIFIED_BUSINESS.cityEn} (${VERIFIED_BUSINESS.cityAr})`,
    },
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: toAbsoluteUrl(item.path),
    })),
  };
}
