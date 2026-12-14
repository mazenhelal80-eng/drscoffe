import type { Metadata } from "next";
import Link from "next/link";
import HeroSection from "@/components/home/HeroSection";
import FeaturedProducts from "@/components/home/FeaturedProducts";
import CoffeeQuality from "@/components/home/CoffeeQuality";
import BrandStory from "@/components/home/BrandStory";
import WholesaleCta from "@/components/home/WholesaleCta";
import DeliveryCta from "@/components/home/DeliveryCta";
import DrinkCard from "@/components/drinks/DrinkCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { getPublicCatalog } from "@/lib/data/catalog.server";
import { BRAND_INFO } from "@/lib/constants/navigation";
import { buildLocalBusinessJsonLd } from "@/lib/constants/seo";
import { isDrinkProductType } from "@/types/commerce";

export const instant = false;

export const metadata: Metadata = {
  title: "بن وقهوة مختصة في مدينة السادات | Doctor's Coffee",
  description:
    "محمصة Doctor's Coffee (دكتورز كوفي) في تروفال مول، مدينة السادات — حبوب بن طازجة بأوزان تبدأ من 150g حتى 1kg وطحن مخصص ومشروبات قهوة مختصة.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "بن وقهوة مختصة في مدينة السادات | Doctor's Coffee",
    description:
      "محمصة Doctor's Coffee في تروفال مول، مدينة السادات — بن محمّص طازج ومشروبات قهوة مختصة.",
    url: "/",
    locale: "ar_EG",
    type: "website",
  },
};

export default async function HomePage() {
  const catalog = await getPublicCatalog();
  const coffeeProducts = catalog.products.filter((p) => !isDrinkProductType(p.product_type));
  const featuredCoffee = coffeeProducts.filter((p) => p.is_featured);
  const displayFeaturedCoffee =
    featuredCoffee.length > 0 ? featuredCoffee : coffeeProducts.slice(0, 4);

  const coffeeCategories = catalog.categories
    .filter((c) => !isDrinkProductType(c.type))
    .map((cat) => ({
      ...cat,
      productCount: coffeeProducts.filter((p) => p.category_id === cat.id).length,
    }))
    .filter((cat) => cat.productCount > 0);

  const drinkCategories = catalog.categories
    .filter((c) => isDrinkProductType(c.type))
    .map((cat) => ({
      ...cat,
      productCount: catalog.products.filter((p) => p.category_id === cat.id).length,
    }))
    .filter((cat) => cat.productCount > 0);

  const drinks = catalog.products.filter((p) => isDrinkProductType(p.product_type));
  const featuredDrinks =
    drinks.filter((d) => d.is_featured).length > 0
      ? drinks.filter((d) => d.is_featured)
      : drinks;

  const discountedProducts = catalog.products.filter((p) => p.active_discount_label);

  return (
    <>
      <JsonLd data={buildLocalBusinessJsonLd()} />

      {/* 1. Hero Section — Always first visible experience */}
      <HeroSection />

      {/* 1b. Active Promotions Strip (shown only when real active discounts exist) */}
      {discountedProducts.length > 0 && (
        <section className="bg-[#2D1D13] text-[#FAF6F0] py-3.5 px-4 border-y border-[#B99A79]/30">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-center gap-3 text-xs sm:text-sm">
            <span className="px-2.5 py-0.5 rounded-full bg-[#A87545] text-white font-bold">
              عروض نشطة الآن
            </span>
            <span>
              استمتع بخصومات حصرية على {discountedProducts.length} من أصناف DR&apos;s Coffee
            </span>
            <Link
              href="/shop"
              className="underline font-bold text-[#D8C1A7] hover:text-white transition-colors"
            >
              تسوق العروض ←
            </Link>
          </div>
        </section>
      )}

      {/* 2. Featured Coffee Products */}
      <div id="featured-products" className="scroll-mt-20">
        <FeaturedProducts
          products={displayFeaturedCoffee}
          totalCount={coffeeProducts.length}
        />
      </div>

      {/* 3. Dynamic Coffee Categories */}
      {coffeeCategories.length > 0 && (
        <section
          id="coffee-categories"
          aria-labelledby="coffee-categories-heading"
          className="scroll-mt-20 py-14 md:py-18 bg-[#FAF6F0] border-t border-border-subtle"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <span className="text-xs font-bold text-[#A87545] block mb-1">
                  تشكيلة المحمصة
                </span>
                <h2
                  id="coffee-categories-heading"
                  className="text-2xl sm:text-3xl font-bold text-[#2D1D13]"
                >
                  تصفح حسب تصنيفات البن
                </h2>
              </div>
              <Link
                href="/shop"
                className="text-sm font-bold text-[#765333] hover:text-[#A87545] transition-colors"
              >
                عرض متجر البن بالكامل ←
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {coffeeCategories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/shop?category=${encodeURIComponent(cat.slug)}`}
                  className="group p-6 rounded-2xl bg-white border border-[#D8C1A7] hover:border-[#A87545] shadow-warm-xs hover:shadow-warm-md hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-lg font-bold text-[#2D1D13] group-hover:text-[#765333] transition-colors">
                        {cat.name_ar}
                      </h3>
                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#F5E8DA] text-[#765333] shrink-0">
                        {cat.productCount} صنف
                      </span>
                    </div>
                    {cat.description_ar && (
                      <p className="text-sm text-[#594536] leading-relaxed line-clamp-2">
                        {cat.description_ar}
                      </p>
                    )}
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-[#A87545] group-hover:text-[#765333] inline-flex items-center gap-1.5">
                    <span>استكشف التصنيف</span>
                    <span aria-hidden="true">←</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. Drinks Preview (Synchronized with /drinks data source — never fabricated) */}
      <section
        id="drinks-preview"
        aria-labelledby="drinks-preview-heading"
        className="scroll-mt-20 py-14 md:py-20 bg-[#F5E8DA]/45 border-t border-border-subtle"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="font-editorial text-sm font-bold tracking-wider uppercase text-[#A87545] block mb-1">
                DR&apos;s Coffee Bar
              </span>
              <h2
                id="drinks-preview-heading"
                className="text-2xl sm:text-3xl font-bold text-[#2D1D13]"
              >
                قائمة المشروبات الساخنة والمثلجة
              </h2>
            </div>
            <Link
              href="/drinks"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#765333] hover:text-[#A87545] transition-colors"
            >
              <span>
                {drinks.length > 0 ? `عرض كل المشروبات (${drinks.length})` : "تصفح صفحة المشروبات"}
              </span>
              <span aria-hidden="true">←</span>
            </Link>
          </div>

          {drinkCategories.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-8">
              {drinkCategories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/drinks?category=${encodeURIComponent(cat.slug)}`}
                  className="px-3.5 py-1.5 rounded-full bg-white border border-[#D8C1A7] hover:border-[#A87545] hover:bg-[#FAF6F0] text-xs font-semibold text-[#2D1D13] transition-colors"
                >
                  {cat.name_ar}{" "}
                  <span className="text-[#A87545] font-bold">({cat.productCount})</span>
                </Link>
              ))}
            </div>
          )}

          {featuredDrinks.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredDrinks.slice(0, 3).map((drink) => (
                <DrinkCard key={drink.id} drink={drink} />
              ))}
            </div>
          ) : (
            <div className="p-8 sm:p-10 rounded-2xl bg-white border border-[#D8C1A7] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <h3 className="text-lg sm:text-xl font-bold text-[#2D1D13]">
                  مشروبات محضّرة طازجة من بار DR&apos;s Coffee
                </h3>
                <p className="text-sm text-[#594536] leading-relaxed">
                  يتم تحديث قائمة المشروبات الساخنة والمثلجة وإضافاتها مباشرة من إدارة المتجر. تصفح صفحة المشروبات لمتابعة أحدث الأصناف المتاحة للطلب.
                </p>
              </div>
              <Link
                href="/drinks"
                className="w-full md:w-auto text-center px-6 py-3 rounded-xl bg-[#765333] hover:bg-[#A87545] text-[#FAF6F0] text-sm font-bold transition-colors shrink-0"
              >
                اذهب إلى المشروبات
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 5. About Doctor's Coffee (Quality Standards + Heritage Story) */}
      <div id="about" className="scroll-mt-20">
        <CoffeeQuality />
        <BrandStory />
      </div>

      {/* 6. Wholesale & B2B Solutions */}
      <div id="wholesale" className="scroll-mt-20">
        <WholesaleCta />
      </div>

      {/* 7. Local Home Delivery Information */}
      <div id="delivery" className="scroll-mt-20">
        <DeliveryCta />
      </div>

      {/* 8. Contact & Location Information */}
      <section
        id="contact"
        aria-labelledby="home-contact-heading"
        className="scroll-mt-20 py-14 md:py-20 bg-[#FAF6F0] border-t border-border-subtle"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-[#2D1D13] text-[#FAF6F0] p-7 sm:p-10 lg:p-12 border border-[#B99A79]/30 shadow-warm-lg grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-8 items-center">
            <div className="space-y-4">
              <span className="text-xs font-bold tracking-wider uppercase text-[#D8C1A7] block">
                تواصل معنا وزورنا في الفرع
              </span>
              <h2
                id="home-contact-heading"
                className="text-2xl sm:text-3xl font-bold text-[#FAF6F0]"
              >
                في قلب مدينة السادات — تروفال مول (Troval Mall)
              </h2>
              <p className="text-sm sm:text-base text-[#D8C1A7] leading-relaxed max-w-xl">
                نستقبل طلباتك واستفساراتك يومياً عبر واتساب أو الهاتف، كما يسعدنا تشريفك في فرعنا لاختيار حبوبك المفضلة وتذوق قهوتنا المحمّصة طازجة.
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href={BRAND_INFO.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 py-3 rounded-xl bg-[#A87545] hover:bg-[#765333] text-[#FAF6F0] text-sm font-bold transition-colors"
                >
                  تواصل عبر واتساب ({BRAND_INFO.phoneFormatted})
                </a>
                <Link
                  href="/contact"
                  className="px-6 py-3 rounded-xl border border-[#B99A79]/50 text-[#FAF6F0] hover:bg-white/10 text-sm font-semibold transition-colors"
                >
                  صفحة التواصل والموقع
                </Link>
              </div>
            </div>

            <div className="rounded-2xl bg-white/5 border border-[#B99A79]/25 p-5 sm:p-6 space-y-4 text-sm">
              <div>
                <div className="text-xs text-[#B99A79] font-semibold mb-1">العنوان</div>
                <a
                  href={BRAND_INFO.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-[#FAF6F0] hover:text-[#D8C1A7] underline-offset-4 hover:underline"
                >
                  {BRAND_INFO.location}
                </a>
              </div>
              <div>
                <div className="text-xs text-[#B99A79] font-semibold mb-1">رقم الطلبات والاستفسارات</div>
                <a
                  href={`tel:${BRAND_INFO.phone}`}
                  dir="ltr"
                  className="font-bold text-[#FAF6F0] hover:text-[#D8C1A7] inline-block"
                >
                  {BRAND_INFO.phoneFormatted}
                </a>
              </div>
              <div>
                <div className="text-xs text-[#B99A79] font-semibold mb-1">التوصيل</div>
                <div className="text-[#D8C1A7]">{BRAND_INFO.deliveryNote}</div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
