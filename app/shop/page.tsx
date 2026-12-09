import type { Metadata } from "next";
import { getPublicCatalog } from "@/lib/data/catalog.server";
import { isDrinkProductType } from "@/types/commerce";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildBreadcrumbJsonLd } from "@/lib/constants/seo";
import ShopCatalog from "@/components/shop/ShopCatalog";

export const instant = false;

export const metadata: Metadata = {
  title: "متجر البن — حبوب وتوليفات قهوة طازجة في مدينة السادات",
  description:
    "تصفح متجر بن Doctor's Coffee (دكتورز كوفي) في تروفال مول، مدينة السادات. حبوب أرابيكا نقية وتوليفات إسبريسو وتركي بأوزان من 150g حتى 1kg وطحن مخصص عند الطلب.",
  alternates: {
    canonical: "/shop",
  },
  openGraph: {
    title: "متجر البن — حبوب وتوليفات قهوة طازجة | Doctor's Coffee",
    description:
      "حبوب أرابيكا وتوليفات قهوة محمّصة طازجة بأوزان تبدأ من 150g من Doctor's Coffee في مدينة السادات.",
    url: "/shop",
    locale: "ar_EG",
    type: "website",
  },
};

export default async function ShopPage() {
  const catalog = await getPublicCatalog();
  const coffeeCategories = catalog.categories.filter((c) => !isDrinkProductType(c.type));
  const coffeeProducts = catalog.products.filter((p) => !isDrinkProductType(p.product_type));

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "الرئيسية", path: "/" },
    { name: "متجر البن", path: "/shop" },
  ]);

  return (
    <>
      <JsonLd data={breadcrumbJsonLd} />
      <ShopCatalog categories={coffeeCategories} products={coffeeProducts} />
    </>
  );
}
