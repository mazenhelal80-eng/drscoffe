import Link from "next/link";
import Image from "next/image";
import { FEATURED_PRODUCTS } from "@/lib/data/products";

// Select 4 primary signature products for the homepage showcase
const CURATED_IDS = ["drs-special-blend", "caffeine-blend", "colombian", "espresso-100"];
const SHOWCASE_PRODUCTS = FEATURED_PRODUCTS.filter((p) => CURATED_IDS.includes(p.id));

export default function FeaturedProducts() {
  return (
    <section
      id="featured-products"
      aria-labelledby="featured-products-title"
      className="py-16 md:py-24 bg-bg-secondary/40 border-t border-border-subtle"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-12 md:mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-primary/10 border border-brand-primary/20 text-brand-primary text-xs font-semibold tracking-wide mb-3">
            <span aria-hidden="true">☕</span>
            <span>القائمة الحصرية</span>
            <span className="opacity-40" aria-hidden="true">|</span>
            <span className="font-editorial text-xs">Featured Roasts</span>
          </div>
          
          <h2
            id="featured-products-title"
            className="text-2xl sm:text-3xl md:text-4xl font-bold text-palette-dark-espresso tracking-tight mb-3"
          >
            تذوق أصالة DR&apos;s Coffee في كل رشفة
          </h2>
          
          <p className="text-sm sm:text-base text-palette-roasted-brown leading-relaxed">
            نوفر تشكيلة منتقاة من حبوب القهوة الفاخرة المحضرة بعناية فائقة لتناسب كل ذوق وطريقة تحضير، من الإسبريسو حتى القهوة التركية.
          </p>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {SHOWCASE_PRODUCTS.map((product) => {
            const minPrice = product.prices["250g"];
            return (
              <div
                key={product.id}
                className="group flex flex-col justify-between bg-surface-raised rounded-2xl border border-border-subtle shadow-warm-xs hover:shadow-warm-md hover:border-brand-primary/30 transition-all duration-300 overflow-hidden"
              >
                {/* Image Container with Badge */}
                <Link
                  href={`/shop/${product.id}`}
                  className="block relative aspect-[4/3] bg-palette-warm-beige/30 overflow-hidden cursor-pointer"
                  title={`عرض تفاصيل ${product.name_ar}`}
                >
                  <Image
                    src={product.image}
                    alt={product.name_ar}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  
                  {/* Badge */}
                  {product.badgeLabel && (
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-palette-coffee-brown text-palette-soft-cream shadow-xs">
                      {product.badgeLabel}
                    </span>
                  )}
                  
                  {/* Category Pill */}
                  <span className="absolute bottom-3 right-3 px-2.5 py-0.5 rounded-md text-[10px] font-medium bg-black/60 backdrop-blur-xs text-white">
                    {product.categoryLabel}
                  </span>
                </Link>

                {/* Card Content */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    {/* Roast Tag */}
                    <span className="text-[11px] font-medium text-palette-latte block mb-1">
                      {product.roastLevel}
                    </span>
                    
                    {/* Names */}
                    <Link href={`/shop/${product.id}`} className="block group/title">
                      <h3 className="text-lg font-bold text-palette-dark-espresso group-hover/title:text-palette-coffee-brown transition-colors">
                        {product.name_ar}
                      </h3>
                    </Link>
                    <p className="font-editorial text-xs text-palette-latte tracking-wide mb-2" dir="ltr">
                      {product.name_en}
                    </p>
                    
                    {/* Description */}
                    <p className="text-xs text-palette-roasted-brown line-clamp-2 leading-relaxed">
                      {product.description_ar}
                    </p>
                  </div>

                  {/* Price & CTA */}
                  <div className="pt-4 mt-4 border-t border-border-subtle/60 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] text-palette-latte block">العبوة 250g</span>
                      <span className="text-base font-bold text-palette-coffee-brown">
                        {minPrice} <span className="text-xs font-normal">ج.م</span>
                      </span>
                    </div>

                    <Link
                      href={`/shop/${product.id}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-palette-warm-beige text-palette-coffee-brown hover:bg-palette-coffee-brown hover:text-white transition-colors"
                      aria-label={`عرض تفاصيل ${product.name_ar}`}
                    >
                      <span>عرض التفاصيل</span>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                        <path d="M19 12H5M12 19l-7-7 7-7" />
                      </svg>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Global Shop CTA */}
        <div className="mt-12 text-center">
          <Link
            href="/shop"
            prefetch={false}
            className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-xl bg-palette-coffee-brown text-palette-soft-cream font-semibold text-sm shadow-warm-xs hover:bg-palette-roasted-brown hover:shadow-warm-sm transition-all duration-200"
          >
            <span>استكشف جميع أصناف الكتالوج (10 أصناف)</span>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </Link>
        </div>

      </div>
    </section>
  );
}
