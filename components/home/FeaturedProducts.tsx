import Link from "next/link";
import { FEATURED_PRODUCTS } from "@/lib/data/products";
import ProductCard from "@/components/shop/ProductCard";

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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-10">
        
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

        {/* Products Grid with Interactive Ordering */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-6 sm:gap-7 lg:gap-8">
          {SHOWCASE_PRODUCTS.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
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
