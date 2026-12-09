import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedProductBySlug } from "@/lib/data/catalog.server";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  buildBreadcrumbJsonLd,
  toAbsoluteUrl,
  VERIFIED_BUSINESS,
} from "@/lib/constants/seo";
import ProductDetailsView from "@/components/product/ProductDetailsView";

export const instant = false;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { product } = await getPublishedProductBySlug(slug);

  if (!product) {
    return {
      title: "صنف غير موجود",
      description: "عذراً، لم يتم العثور على الصنف المطلوب في متجر Doctor's Coffee.",
      robots: { index: false, follow: false },
    };
  }

  const canonicalPath = `/shop/${encodeURIComponent(product.slug)}`;

  return {
    title: `${product.name_ar} (${product.name_en})`,
    description: product.description_ar,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title: `${product.name_ar} | Doctor's Coffee`,
      description: product.description_ar,
      url: canonicalPath,
      images: [{ url: product.image_url, alt: `${product.name_ar} — Doctor's Coffee` }],
      locale: "ar_EG",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.name_ar} | Doctor's Coffee`,
      description: product.description_ar,
      images: [product.image_url],
    },
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const { product, related } = await getPublishedProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const canonicalPath = `/shop/${encodeURIComponent(product.slug)}`;
  const productUrl = toAbsoluteUrl(canonicalPath);
  const absoluteImage = product.image_url.startsWith("http")
    ? product.image_url
    : toAbsoluteUrl(product.image_url);

  const availablePrices = product.variants
    .filter((v) => v.is_available && v.pricing.finalPrice > 0)
    .map((v) => v.pricing.finalPrice);

  const hasAvailableOffers = availablePrices.length > 0 && product.is_published && product.is_active;

  const productJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name_ar,
    alternateName: product.name_en !== product.name_ar ? product.name_en : undefined,
    description: product.description_ar,
    image: [absoluteImage],
    url: productUrl,
    category: product.category_name_ar || undefined,
    sku: product.sku || undefined,
    brand: {
      "@type": "Brand",
      name: VERIFIED_BUSINESS.name,
    },
  };

  if (hasAvailableOffers) {
    const lowPrice = Math.min(...availablePrices);
    const highPrice = Math.max(...availablePrices);
    productJsonLd.offers =
      availablePrices.length === 1
        ? {
            "@type": "Offer",
            priceCurrency: "EGP",
            price: lowPrice,
            availability: "https://schema.org/InStock",
            url: productUrl,
          }
        : {
            "@type": "AggregateOffer",
            priceCurrency: "EGP",
            lowPrice,
            highPrice,
            offerCount: availablePrices.length,
            availability: "https://schema.org/InStock",
            url: productUrl,
          };
  }

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "الرئيسية", path: "/" },
    { name: "متجر البن", path: "/shop" },
    { name: product.name_ar, path: canonicalPath },
  ]);

  return (
    <>
      <JsonLd data={productJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      <ProductDetailsView product={product} relatedProducts={related} />
    </>
  );
}
