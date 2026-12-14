import type { Metadata } from "next";
import { getPublicCatalog } from "@/lib/data/catalog.server";
import { isDrinkProductType } from "@/types/commerce";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildBreadcrumbJsonLd } from "@/lib/constants/seo";
import DrinksMenuView from "@/components/drinks/DrinksMenuView";

export const instant = false;

export const metadata: Metadata = {
  title: "قائمة المشروبات الساخنة والمثلجة في مدينة السادات",
  description:
    "تصفح قائمة المشروبات الساخنة والمثلجة في Doctor's Coffee (دكتورز كوفي) بتروفال مول، مدينة السادات مع تخصيص الإضافات والطلب المباشر.",
  alternates: {
    canonical: "/drinks",
  },
  openGraph: {
    title: "قائمة المشروبات الساخنة والمثلجة | Doctor's Coffee",
    description:
      "مشروبات قهوة مختصة ساخنة ومثلجة محضّرة طازجة من بار Doctor's Coffee في تروفال مول، مدينة السادات.",
    url: "/drinks",
    locale: "ar_EG",
    type: "website",
  },
};

export default async function DrinksPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const [catalog, resolvedParams] = await Promise.all([getPublicCatalog(), searchParams]);
  // Strictly Drinks section: 15 drink categories and 91 drinks (Blends live in /shop)
  const drinkCategories = catalog.categories.filter((c) => isDrinkProductType(c.type));
  const drinks = catalog.products.filter((p) => isDrinkProductType(p.product_type));
  const initialCategory =
    resolvedParams.category && drinkCategories.some((c) => c.slug === resolvedParams.category)
      ? resolvedParams.category
      : "all";

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "الرئيسية", path: "/" },
    { name: "المشروبات", path: "/drinks" },
  ]);

  return (
    <>
      <JsonLd data={breadcrumbJsonLd} />
      <DrinksMenuView
        categories={drinkCategories}
        drinks={drinks}
        initialCategory={initialCategory}
      />
    </>
  );
}
